import { companyHeader } from '../config/company.js'
import { Op } from 'sequelize'
import { Acceptance, Contract, Customer, Project, Task, User, sequelize } from '../models/index.js'
import { logActivity } from './activity.service.js'
import { renderPdf } from './pdf.service.js'
import { signatureBlock } from '../utils/pdf-signatures.js'
import { findTaskPhotos } from './portal.service.js'
import AppError from '../utils/app-error.js'
import { ACCEPTANCE_STATUS as STATUS, TASK_STATUS, USER_ROLE } from '../utils/constants.js'
import { assertCanManageProject, assertCanViewProject, assertCustomerOwnsProject } from '../utils/project-auth.js'

const listFields = ['id', 'title', 'isHandover', 'status', 'confirmedAt', 'round']
const detailFields = [...listFields, 'description', 'tasks', 'history']
const contractFields = ['id', 'projectId', 'status', 'code']

export const listAcceptances = async (projectId, { page = 1, limit = 20 }, user) => {
  const isCustomer = user.role === USER_ROLE.CUSTOMER
  if (isCustomer) await assertCustomerOwnsProject(projectId, user)
  else await assertCanViewProject(projectId, user)

  const contract = await Contract.findOne({ where: { projectId }, attributes: ['id', 'status'] })
  if (!contract) return { acceptances: [], total: 0, totalPages: 0, page, signed: false }

  const where = { contractId: contract.id }
  if (isCustomer) where.status = { [Op.ne]: STATUS.DRAFT }
  const attributes = isCustomer
    ? [...listFields.filter((field) => field !== 'title'), [
      sequelize.literal("CASE WHEN status = 'CHANGES_REQUESTED' THEN history->-2->>'title' ELSE title END"), 'title',
    ]]
    : listFields
  const { rows, count } = await Acceptance.findAndCountAll({
    where, attributes, limit: Number(limit), offset: (page - 1) * limit,
    order: [[sequelize.literal("CASE WHEN status = 'PENDING_CUSTOMER' THEN 0 ELSE 1 END"), 'ASC'], ['id', 'DESC']],
  })
  return { acceptances: rows, total: count, totalPages: Math.ceil(count / limit), page, signed: contract.status === 'SIGNED' }
}

const findAcceptance = async (projectId, id, user, transaction) => {
  const isCustomer = user.role === USER_ROLE.CUSTOMER
  if (isCustomer) await assertCustomerOwnsProject(projectId, user)
  else await assertCanViewProject(projectId, user)

  const contract = await Contract.findOne({
    where: { projectId }, attributes: contractFields, transaction, lock: transaction?.LOCK.UPDATE,
  })
  const acceptance = contract && await Acceptance.findOne({
    where: { id, contractId: contract.id }, attributes: detailFields,
    transaction, lock: transaction?.LOCK.UPDATE,
  })
  if (!acceptance || (isCustomer && acceptance.status === STATUS.DRAFT)) {
    throw new AppError(404, 'Không tìm thấy phiếu nghiệm thu', 'ACCEPTANCE_NOT_FOUND')
  }
  return { acceptance, contract }
}

// Tên công việc lấy từ bản chụp trong phiếu; ngày xong và ảnh lấy từ công việc hiện tại.
// Nội bộ và khách nhận cùng bộ ảnh, để quản lý thấy đúng những gì khách sẽ thấy trước khi gửi.
const withTaskResults = async (projectId, tasks) => {
  const taskIds = tasks.map(({ id }) => id)
  const [completed, photos] = await Promise.all([
    Task.findAll({ where: { projectId, id: taskIds, status: TASK_STATUS.DONE }, attributes: ['id', 'completedAt'] }),
    findTaskPhotos(projectId, taskIds),
  ])
  const completedAt = new Map(completed.map((task) => [task.id, task.completedAt]))
  return tasks.map(({ id, title }) => ({
    id, title,
    completedAt: completedAt.get(id) ?? null,
    photos: photos.filter(({ task }) => task.id === id),
  }))
}

export const getAcceptance = async (projectId, id, user) => {
  const { acceptance } = await findAcceptance(projectId, id, user)
  const record = acceptance.toJSON()
  if (user.role === USER_ROLE.CUSTOMER && acceptance.status === STATUS.CHANGES_REQUESTED) {
    const { title, description, tasks } = acceptance.history.at(-2)
    Object.assign(record, { title, description, tasks })
  }
  return { ...record, tasks: await withTaskResults(projectId, record.tasks) }
}

// Mỗi công việc chỉ nằm trong một phiếu nghiệm thu, tính cả phiếu nháp.
const acceptableTasks = (contract, acceptanceId = 0) => ({
  where: {
    projectId: contract.projectId, status: TASK_STATUS.DONE, warrantyRequestId: null,
    [Op.and]: sequelize.literal(`NOT EXISTS (
      SELECT 1 FROM acceptances a, jsonb_array_elements(a.tasks) item
      WHERE a.contract_id = :contractId AND a.id <> :acceptanceId AND a.deleted_at IS NULL
        AND (item->>'id')::int = "Task"."id")`),
  },
  replacements: { contractId: contract.id, acceptanceId },
  attributes: ['id', 'title'], order: [['id', 'ASC']],
})

export const listAcceptableTasks = async (projectId, { acceptanceId, page = 1, limit = 20 }, user) => {
  await assertCanManageProject(projectId, user)
  const contract = await Contract.findOne({ where: { projectId }, attributes: contractFields })
  if (!contract) return { tasks: [], total: 0, totalPages: 0 }
  const { rows, count } = await Task.findAndCountAll({
    ...acceptableTasks(contract, acceptanceId), limit: Number(limit), offset: (page - 1) * limit,
  })
  return { tasks: rows, total: count, totalPages: Math.ceil(count / limit) }
}

const stageTasks = async (contract, acceptanceId, taskIds, transaction) => {
  const query = acceptableTasks(contract, acceptanceId)
  const tasks = await Task.findAll({
    ...query, where: { ...query.where, id: taskIds }, transaction, lock: transaction.LOCK.SHARE,
  })
  if (taskIds.length === 0 || tasks.length !== taskIds.length) {
    throw new AppError(422, 'Chỉ chọn công việc đã hoàn thành và chưa thuộc phiếu nghiệm thu khác', 'INVALID_ACCEPTANCE_TASKS')
  }
  return tasks
}

// Bàn giao là nghiệm thu toàn công trình: mọi công việc đã xong và các phiếu giai đoạn đã được khách xác nhận.
const handoverTasks = async (contract, transaction) => {
  const tasks = await Task.findAll({
    where: { projectId: contract.projectId, warrantyRequestId: null, status: { [Op.ne]: TASK_STATUS.CANCELLED } },
    attributes: ['id', 'title', 'status'], order: [['id', 'ASC']], transaction, lock: transaction.LOCK.SHARE,
  })
  if (tasks.length === 0 || tasks.some(({ status }) => status !== TASK_STATUS.DONE)) {
    throw new AppError(422, 'Cần hoàn thành mọi công việc trước khi nghiệm thu bàn giao', 'HANDOVER_TASKS_OPEN')
  }
  const openStages = await Acceptance.count({
    where: { contractId: contract.id, isHandover: false, status: { [Op.ne]: STATUS.CONFIRMED } }, transaction,
  })
  if (openStages > 0) {
    throw new AppError(422, 'Cần khách xác nhận hết phiếu giai đoạn trước khi nghiệm thu bàn giao', 'HANDOVER_STAGES_OPEN')
  }
  return tasks
}

// Giữ tên lúc gửi để biên bản giữ đúng phạm vi khách đã xem.
const snapshotTasks = async (contract, { id, isHandover }, taskIds, transaction) => {
  const tasks = isHandover ? await handoverTasks(contract, transaction) : await stageTasks(contract, id, taskIds, transaction)
  return tasks.map((task) => ({ id: task.id, title: task.title }))
}

export const createAcceptance = async (projectId, { title, description, isHandover, taskIds }, user) => {
  await assertCanManageProject(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const contract = await Contract.findOne({
      where: { projectId, status: 'SIGNED' }, attributes: contractFields, transaction, lock: transaction.LOCK.UPDATE,
    })
    if (!contract) throw new AppError(409, 'Cần ký hợp đồng trước khi lập phiếu nghiệm thu', 'CONTRACT_NOT_SIGNED')
    if (isHandover && await Acceptance.count({ where: { contractId: contract.id, isHandover }, transaction })) {
      throw new AppError(409, 'Dự án đã có phiếu nghiệm thu bàn giao', 'HANDOVER_EXISTS')
    }
    const tasks = await snapshotTasks(contract, { isHandover }, taskIds, transaction)
    const record = await Acceptance.create({ contractId: contract.id, title, description, isHandover, tasks, createdBy: user.userId }, { transaction })
    await logActivity(user.userId, 'CREATE', 'ACCEPTANCE', record.id, { projectId }, transaction)
    return record
  })
}

export const updateAcceptance = async (projectId, id, { title, description, taskIds }, user) => {
  await assertCanManageProject(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const { acceptance, contract } = await findAcceptance(projectId, id, user, transaction)
    if (![STATUS.DRAFT, STATUS.CHANGES_REQUESTED].includes(acceptance.status)) {
      throw new AppError(409, 'Chỉ sửa được phiếu nháp hoặc phiếu đang cần xử lý lại', 'ACCEPTANCE_STATE')
    }
    const tasks = await snapshotTasks(contract, acceptance, taskIds, transaction)
    await acceptance.update({ title, description, tasks }, { transaction })
    await logActivity(user.userId, 'UPDATE', 'ACCEPTANCE', id, { projectId }, transaction)
    return acceptance
  })
}

export const deleteAcceptance = async (projectId, id, user) => {
  await assertCanManageProject(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const { acceptance } = await findAcceptance(projectId, id, user, transaction)
    if (acceptance.status !== STATUS.DRAFT) {
      throw new AppError(409, 'Chỉ xóa được phiếu nháp', 'ACCEPTANCE_STATE')
    }
    await acceptance.destroy({ transaction })
    await logActivity(user.userId, 'DELETE', 'ACCEPTANCE', id, { projectId, title: acceptance.title }, transaction)
    return { id }
  })
}

export const submitAcceptance = async (projectId, id, user) => {
  await assertCanManageProject(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const { acceptance, contract } = await findAcceptance(projectId, id, user, transaction)
    if (![STATUS.DRAFT, STATUS.CHANGES_REQUESTED].includes(acceptance.status)) {
      throw new AppError(409, 'Phiếu này đang chờ khách hoặc đã được xác nhận', 'ACCEPTANCE_STATE')
    }
    const project = await Project.findByPk(projectId, { attributes: ['customerId'], transaction })
    const account = project?.customerId && await User.findOne({
      where: { customerId: project.customerId, role: USER_ROLE.CUSTOMER, status: 'ACTIVE' },
      attributes: ['id'], transaction,
    })
    if (!account) throw new AppError(409, 'Dự án cần có tài khoản khách đang hoạt động để gửi phiếu', 'CUSTOMER_ACCOUNT_REQUIRED')

    const tasks = await snapshotTasks(contract, acceptance, acceptance.tasks.map((task) => task.id), transaction)
    const round = acceptance.round + 1
    const history = [...acceptance.history, {
      status: STATUS.PENDING_CUSTOMER, at: new Date(), round,
      title: acceptance.title, description: acceptance.description, tasks,
    }]
    await acceptance.update({ tasks, round, history, status: STATUS.PENDING_CUSTOMER }, { transaction })
    await logActivity(user.userId, 'SUBMIT', 'ACCEPTANCE', id, { projectId, round }, transaction)
    return acceptance
  })
}

export const decideAcceptance = async (projectId, id, confirmed, { round, note }, user) =>
  sequelize.transaction(async (transaction) => {
    const { acceptance } = await findAcceptance(projectId, id, user, transaction)
    if (acceptance.status !== STATUS.PENDING_CUSTOMER || acceptance.round !== round) {
      throw new AppError(409, 'Phiếu đã thay đổi. Hãy mở lại phiếu trước khi phản hồi', 'ACCEPTANCE_STATE')
    }
    const status = confirmed ? STATUS.CONFIRMED : STATUS.CHANGES_REQUESTED
    const now = new Date()
    const account = await User.findByPk(user.userId, { attributes: ['fullName'], transaction })
    const history = [...acceptance.history, { status, at: now, round, note, customer: account?.fullName }]
    await acceptance.update({ status, history, confirmedAt: confirmed ? now : null }, { transaction })
    await logActivity(user.userId, confirmed ? 'APPROVE' : 'REQUEST_CHANGES', 'ACCEPTANCE', id, { projectId, round, note }, transaction)
    return acceptance
  })

export const getAcceptancePdf = async (projectId, id, user) => {
  const { acceptance, contract } = await findAcceptance(projectId, id, user)
  if (acceptance.status !== STATUS.CONFIRMED) {
    throw new AppError(409, 'Biên bản chỉ có sau khi khách xác nhận nghiệm thu', 'ACCEPTANCE_STATE')
  }
  const [project, { createdBy }] = await Promise.all([
    Project.findByPk(projectId, {
      attributes: ['name'],
      include: [{ model: Customer, as: 'customer', attributes: ['name'] }],
    }),
    Acceptance.findByPk(id, { attributes: ['createdBy'] }),
  ])
  const creator = await User.findByPk(createdBy, { attributes: ['fullName'] })
  const confirmation = acceptance.history.at(-1)
  return renderPdf({
    defaultStyle: { font: 'Roboto', fontSize: 11 },
    content: [
      companyHeader(),
      { text: acceptance.isHandover ? 'Biên bản nghiệm thu bàn giao' : 'Biên bản nghiệm thu giai đoạn', fontSize: 19, bold: true, margin: [0, 0, 0, 14] },
      { text: 'Phiếu NT-' + id + ' · Hợp đồng ' + contract.code },
      { text: 'Dự án: ' + project.name },
      { text: 'Khách hàng: ' + (project.customer?.name ?? confirmation.customer ?? '') },
      { text: acceptance.title, bold: true, margin: [0, 14, 0, 6] },
      { text: acceptance.description, margin: [0, 0, 0, 10] },
      { text: 'Công việc được nghiệm thu', bold: true },
      { ul: acceptance.tasks.map(({ title }) => title), margin: [0, 4, 0, 12] },
      ...(confirmation.note ? [
        { text: 'Tồn tại cần khắc phục', bold: true },
        { text: confirmation.note, margin: [0, 4, 0, 12] },
      ] : []),
      { text: 'Xác nhận trên HouseF: ' + (confirmation.customer ?? '') + ' · ' + new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
      }).format(acceptance.confirmedAt) },
      { text: 'Lần gửi: ' + acceptance.round },
      signatureBlock(project.customer?.name ?? confirmation.customer, creator?.fullName),
    ],
  })
}

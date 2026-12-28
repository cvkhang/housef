
import { Op, QueryTypes } from 'sequelize'
import { ActivityLog, BoqItem, Contract, MaterialRequest, Notification, User, sequelize } from '../models/index.js'
import { logActivity } from './activity.service.js'
import { removeFile, uploadFile, withSignedUrls } from './storage.service.js'
import AppError from '../utils/app-error.js'
import { MATERIAL_REQUEST_STATUS as STATUS } from '../utils/constants.js'
import { getMaterialPermissions, getProjectManagerIds } from '../utils/project-auth.js'

const ENTITY = 'MATERIAL_REQUEST'
const listFields = ['id', 'name', 'quantity', 'receivedQuantity', 'unit', 'neededOn', 'status']
const detailFields = [...listFields, 'specification', 'note', 'filePath', 'revision', 'createdAt']
const itemFields = ['id', 'name', 'groupName']
const itemInclude = { model: BoqItem, as: 'item', attributes: itemFields }
const requesterInclude = { model: User, as: 'requester', attributes: ['fullName'] }
const visibleRequests = (projectId, permissions, user) =>
  permissions.canViewFinance ? { projectId } : { projectId, requestedBy: user.userId }

// Điều chỉnh chi phí không báo cho người đề xuất vì thợ và giám sát không được biết số tiền.
const NOTICES = {
  CREATE: 'Đề xuất vật tư chờ duyệt',
  APPROVE: 'Đề xuất vật tư đã duyệt',
  REJECT: 'Đề xuất vật tư bị từ chối',
  CANCEL: 'Đề xuất vật tư đã hủy',
  RECEIVE: 'Vật tư đã nhận',
  UPDATE_RECEIPT: 'Số lượng vật tư đã nhận được sửa',
  CLOSE: 'Vật tư đã chốt nhận',
}

const notify = async (action, record, managerIds, user, transaction) => {
  const recipients = record.requestedBy === user.userId ? managerIds : [record.requestedBy]
  await Notification.bulkCreate(recipients.filter((userId) => userId !== user.userId).map((userId) => ({
    userId,
    type: ENTITY,
    title: NOTICES[action],
    message: `${NOTICES[action]}: ${record.name}`,
    referenceType: 'PROJECT',
    referenceId: record.projectId,
  })), { transaction })
}

const findSignedContract = (projectId) => Contract.findOne({ where: { projectId, status: 'SIGNED' }, attributes: ['id'] })

export const listRequests = async (projectId, { page = 1, limit = 20, status }, user) => {
  const permissions = await getMaterialPermissions(projectId, user)
  const where = visibleRequests(projectId, permissions, user)
  if (status) where.status = status
  const [contract, { rows, count }] = await Promise.all([
    findSignedContract(projectId),
    MaterialRequest.findAndCountAll({
      where,
      attributes: permissions.canViewFinance ? [...listFields, 'amount'] : listFields,
      include: [itemInclude],
      order: [[sequelize.literal("CASE WHEN \"MaterialRequest\".\"status\" = 'PENDING' THEN 0 ELSE 1 END"), 'ASC'], ['id', 'DESC']],
      offset: (page - 1) * limit, limit: Number(limit),
    }),
  ])
  return { requests: rows, permissions, signed: Boolean(contract), total: count, totalPages: Math.ceil(count / limit) }
}

const getItemCosts = async (projectId, itemIds) => {
  const totals = await sequelize.query(
    `SELECT boq_item_id AS "itemId", SUM(amount)::text AS "actualCost"
     FROM material_requests
     WHERE project_id = :projectId AND boq_item_id IN (:itemIds) AND status IN ('APPROVED', 'RECEIVED') AND deleted_at IS NULL
     GROUP BY boq_item_id`,
    { type: QueryTypes.SELECT, replacements: { projectId, itemIds } },
  )
  return new Map(totals.map(({ itemId, actualCost }) => [itemId, actualCost]))
}

export const listItems = async (projectId, { page = 1, limit = 20 }, user) => {
  const permissions = await getMaterialPermissions(projectId, user)
  const contract = await findSignedContract(projectId)
  if (!contract) return { items: [], total: 0, totalPages: 0 }

  const base = ['id', 'name', 'groupName', 'quantity', 'unit']
  const { rows, count } = await BoqItem.findAndCountAll({
    where: { contractId: contract.id, quantity: { [Op.gt]: 0 } },
    attributes: permissions.canViewFinance ? [...base, 'amount'] : base,
    order: [['sortOrder', 'ASC'], ['id', 'ASC']], offset: (page - 1) * limit, limit: Number(limit),
  })
  if (!permissions.canViewFinance || !rows.length) return { items: rows, total: count, totalPages: Math.ceil(count / limit) }

  const costs = await getItemCosts(projectId, rows.map(({ id }) => id))
  return {
    items: rows.map((row) => ({ ...row.toJSON(), actualCost: costs.get(row.id) ?? '0' })),
    total: count, totalPages: Math.ceil(count / limit),
  }
}

const notFound = () => new AppError(404, 'Không tìm thấy đề xuất vật tư', 'MATERIAL_NOT_FOUND')

export const getRequest = async (projectId, id, { page = 1, limit = 20 }, user) => {
  const permissions = await getMaterialPermissions(projectId, user)
  const request = await MaterialRequest.findOne({
    where: { id, ...visibleRequests(projectId, permissions, user) },
    attributes: permissions.canViewFinance ? [...detailFields, 'amount'] : detailFields,
    include: [permissions.canViewFinance ? { ...itemInclude, attributes: [...itemFields, 'amount'] } : itemInclude, requesterInclude],
  })
  if (!request) throw notFound()

  const [[record], { rows, count }, itemCosts] = await Promise.all([
    withSignedUrls([request.toJSON()]),
    ActivityLog.findAndCountAll({
      where: { entityType: ENTITY, entityId: id },
      attributes: ['id', 'action', 'createdAt', 'details'],
      include: [{ model: User, as: 'user', attributes: ['fullName'] }],
      order: [['createdAt', 'DESC'], ['id', 'DESC']], offset: (page - 1) * limit, limit: Number(limit),
    }),
    permissions.canViewFinance ? getItemCosts(projectId, [request.item.id]) : null,
  ])
  if (itemCosts) record.item.actualCost = itemCosts.get(record.item.id) ?? '0'
  const history = rows.map(({ id: eventId, action, createdAt, details, user: actor }) => ({
    id: eventId, action, at: createdAt, actor: actor?.fullName,
    quantity: details.quantity, previousQuantity: details.previousQuantity,
    receivedQuantity: details.receivedQuantity, previousReceivedQuantity: details.previousReceivedQuantity,
    // Ghi chú duyệt và điều chỉnh chi phí có thể nhắc tới giá.
    ...(permissions.canViewFinance || !['APPROVE', 'UPDATE_COST'].includes(action) ? { note: details.note } : {}),
    ...(permissions.canViewFinance ? { amount: details.amount, previousAmount: details.previousAmount } : {}),
  }))
  return { request: record, permissions, history, historyTotal: count, historyPages: Math.ceil(count / limit) }
}

export const createRequest = async (projectId, fields, photo, user) => {
  const permissions = await getMaterialPermissions(projectId, user)
  if (!permissions.canRequest) throw new AppError(403, 'Bạn không có quyền gửi đề xuất vật tư của dự án này', 'FORBIDDEN')

  const [contract, managerIds] = await Promise.all([findSignedContract(projectId), getProjectManagerIds(projectId)])
  const item = contract && await BoqItem.findOne({
    where: { id: fields.boqItemId, contractId: contract.id, quantity: { [Op.gt]: 0 } }, attributes: ['id'],
  })
  if (!item) throw new AppError(422, 'Chọn hạng mục thi công thuộc hợp đồng đã ký của dự án', 'INVALID_MATERIAL_ITEM')

  const filePath = photo ? await uploadFile('projects/' + projectId + '/materials', photo) : null
  try {
    return await sequelize.transaction(async (transaction) => {
      const request = await MaterialRequest.create({ ...fields, projectId, requestedBy: user.userId, filePath }, { transaction })
      await logActivity(user.userId, 'CREATE', ENTITY, request.id, { projectId, name: request.name }, transaction)
      await notify('CREATE', request, managerIds, user, transaction)
      return { id: request.id }
    })
  } catch (error) {
    if (filePath) await removeFile(filePath).catch(() => {})
    throw error
  }
}

// Thao tác gửi lên khi phiếu không còn ở trạng thái này nghĩa là người khác vừa xử lý phiếu.
const ALLOWED_STATUS = {
  APPROVE: [STATUS.PENDING],
  REJECT: [STATUS.PENDING],
  CANCEL: [STATUS.PENDING, STATUS.APPROVED],
  RECEIVE: [STATUS.APPROVED],
  CLOSE: [STATUS.APPROVED],
  UPDATE_RECEIPT: [STATUS.APPROVED, STATUS.RECEIVED],
  UPDATE_COST: [STATUS.APPROVED, STATUS.RECEIVED],
}
const REQUESTER_ACTIONS = ['CANCEL', 'RECEIVE']

const receiptChanges = (record, hundredths) => {
  const ordered = Math.round(Number(record.quantity) * 100)
  if (hundredths > ordered) {
    throw new AppError(422, 'Số lượng nhận vượt số lượng đã duyệt', 'MATERIAL_OVER_RECEIPT')
  }
  return {
    receivedQuantity: (hundredths / 100).toFixed(2),
    status: hundredths === ordered ? STATUS.RECEIVED : STATUS.APPROVED,
  }
}

const changesFor = (action, record, { amount, quantity }) => {
  const received = Math.round(Number(record.receivedQuantity) * 100)
  const entered = Math.round(Number(quantity) * 100)
  switch (action) {
    case 'APPROVE':
      return { status: STATUS.APPROVED, amount: String(amount), quantity: Number(quantity ?? record.quantity).toFixed(2) }
    case 'REJECT':
      return { status: STATUS.REJECTED }
    case 'UPDATE_COST':
      if (record.amount === String(amount)) {
        throw new AppError(422, 'Nhập số tiền khác với chi phí hiện tại', 'MATERIAL_COST_UNCHANGED')
      }
      return { amount: String(amount) }
    case 'RECEIVE':
      return receiptChanges(record, received + entered)
    case 'UPDATE_RECEIPT':
      if (entered === received) {
        throw new AppError(422, 'Nhập số lượng khác với số đã nhận', 'MATERIAL_RECEIPT_UNCHANGED')
      }
      return receiptChanges(record, entered)
    case 'CLOSE':
      if (!received) throw new AppError(422, 'Phiếu chưa nhận hàng thì hủy phiếu', 'MATERIAL_NOT_RECEIVED')
      return { status: STATUS.RECEIVED }
    case 'CANCEL':
      if (received) throw new AppError(422, 'Phiếu đã nhận hàng không hủy được', 'MATERIAL_ALREADY_RECEIVED')
      return { status: STATUS.CANCELLED, amount: null }
  }
}

export const changeRequest = async (projectId, id, action, { note, revision, ...fields }, user) => {
  const permissions = await getMaterialPermissions(projectId, user)
  if (!permissions.canReview && !(permissions.canRequest && REQUESTER_ACTIONS.includes(action))) {
    throw new AppError(403, 'Chỉ Trưởng/Phó dự án được xử lý đề xuất', 'FORBIDDEN')
  }
  const managerIds = await getProjectManagerIds(projectId)

  return sequelize.transaction(async (transaction) => {
    const record = await MaterialRequest.findOne({
      where: { id, ...visibleRequests(projectId, permissions, user) }, transaction, lock: transaction.LOCK.UPDATE,
    })
    if (!record) throw notFound()
    if (!ALLOWED_STATUS[action].includes(record.status) || record.revision !== revision) {
      throw new AppError(409, 'Phiếu đã thay đổi. Tải lại phiếu trước khi tiếp tục', 'MATERIAL_CONFLICT')
    }
    if (action === 'CANCEL' && record.status === STATUS.APPROVED && !permissions.canReview) {
      throw new AppError(403, 'Phiếu đã duyệt chỉ Trưởng/Phó dự án được hủy', 'FORBIDDEN')
    }

    const changes = changesFor(action, record, fields)
    const details = { projectId, name: record.name, note }
    for (const field of ['amount', 'quantity', 'receivedQuantity']) {
      if (changes[field] != null && changes[field] !== record[field]) {
        details[field] = changes[field]
        details['previous' + field[0].toUpperCase() + field.slice(1)] = record[field]
      }
    }
    await record.update({ ...changes, revision: revision + 1 }, { transaction })
    await logActivity(user.userId, action, ENTITY, id, details, transaction)
    if (NOTICES[action]) await notify(action, record, managerIds, user, transaction)
    return { id: record.id, revision: record.revision }
  })
}

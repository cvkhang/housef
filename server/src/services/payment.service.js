
import { Op, QueryTypes } from 'sequelize'
import { Acceptance, Contract, Payment, PaymentMilestone, PaymentPlanRevision, User, sequelize } from '../models/index.js'
import { logActivity } from './activity.service.js'
import { assertCanManageFinance, assertCanViewProject, assertCustomerOwnsProject, canViewFinance } from '../utils/project-auth.js'
import { ACCEPTANCE_STATUS, PAYMENT_DUE_TYPE, PAYMENT_REVISION_STATUS as REVISION, USER_ROLE } from '../utils/constants.js'
import AppError from '../utils/app-error.js'

const contractFields = ['id', 'originalValue', 'currentValue', 'status', 'signedDate']

const assertCanRead = async (projectId, user) => {
  if (user.role === USER_ROLE.CUSTOMER) return assertCustomerOwnsProject(projectId, user)
  await assertCanViewProject(projectId, user)
  if (!(await canViewFinance(projectId, user))) throw new AppError(403, 'Bạn không có quyền xem tài chính', 'FORBIDDEN')
}

const findContract = (projectId, transaction) => Contract.findOne({
  where: { projectId }, attributes: contractFields,
  transaction, lock: transaction?.LOCK.UPDATE,
})

const signedContract = async (projectId, transaction) => {
  const contract = await findContract(projectId, transaction)
  if (contract?.status !== 'SIGNED') throw new AppError(409, 'Cần ký hợp đồng trước khi lập lịch thanh toán', 'CONTRACT_NOT_SIGNED')
  return contract
}

// Phiếu bàn giao xác nhận cả công trình nên làm đến hạn đợt quyết toán và mọi đợt theo nghiệm thu còn lại.
// Phần lẻ khi làm tròn và chênh lệch do phát sinh đều nằm ở đợt quyết toán.
const getMilestones = (contractId, transaction) => sequelize.query(
  `WITH scheduled AS (
    SELECT m.id, m.title, m.position, m.percentage, m.due_type, m.due_date, a.id AS acceptance_id, m.is_settlement,
           c.current_value, CASE WHEN a.status = 'DRAFT' THEN NULL
                WHEN a.status = 'CHANGES_REQUESTED' THEN a.history->-2->>'title'
                ELSE a.title END AS acceptance_title,
           CASE WHEN m.due_type = 'ACCEPTANCE'
             THEN (COALESCE(a.confirmed_at, h.confirmed_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date ELSE m.due_date END AS effective_due_date,
           ROUND(c.original_value * m.percentage / 100) AS original_amount
    FROM payment_milestones m
    JOIN contracts c ON c.id = m.contract_id
    LEFT JOIN acceptances h ON h.contract_id = m.contract_id AND h.is_handover AND h.deleted_at IS NULL
    LEFT JOIN acceptances a ON a.id = CASE WHEN m.is_settlement THEN h.id ELSE m.acceptance_id END AND a.deleted_at IS NULL
    WHERE m.contract_id = :contractId AND m.deleted_at IS NULL
  ), amounts AS (
    SELECT s.*, CASE WHEN is_settlement THEN current_value - COALESCE(
      SUM(original_amount) FILTER (WHERE NOT is_settlement) OVER (), 0
    ) ELSE original_amount END AS amount
    FROM scheduled s
  ), paid AS (
    SELECT p.milestone_id, SUM(p.amount) AS amount FROM payments p
    JOIN scheduled s ON s.id = p.milestone_id
    WHERE p.deleted_at IS NULL GROUP BY p.milestone_id
  )
  SELECT a.id, title, percentage::text, due_type AS "dueType", due_date AS "dueDate",
         acceptance_id AS "acceptanceId", acceptance_title AS "acceptanceTitle",
         is_settlement AS "isSettlement", effective_due_date AS "effectiveDueDate",
         current_value::text AS "currentValue", a.amount::text,
         COALESCE(p.amount, 0)::text AS "paidAmount",
         GREATEST(a.amount - COALESCE(p.amount, 0), 0)::text AS "remainingAmount",
         CASE
           WHEN a.amount <= COALESCE(p.amount, 0) AND (p.amount IS NOT NULL OR effective_due_date <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) THEN 'PAID'
           WHEN p.amount > 0 THEN 'PARTIAL'
           WHEN effective_due_date <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date THEN 'DUE'
           ELSE 'NOT_DUE'
         END AS status,
         COALESCE(effective_due_date <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, FALSE) AS "isDue"
  FROM amounts a LEFT JOIN paid p ON p.milestone_id = a.id ORDER BY position`,
  { replacements: { contractId }, type: QueryTypes.SELECT, transaction },
)

export const getPaymentSummary = async (projectId, user) => {
  await assertCanRead(projectId, user)
  const contract = await findContract(projectId)
  if (contract?.status !== 'SIGNED') return { summary: null, milestones: [], signed: false, canEditPlan: false }

  const [rows, revision] = await Promise.all([
    getMilestones(contract.id),
    PaymentPlanRevision.findOne({
      where: { contractId: contract.id }, attributes: ['id', 'status', 'reason', 'decisionNote', 'milestones', 'createdAt'],
      order: [['id', 'DESC']],
    }),
  ])
  const currentValue = rows[0]?.currentValue ?? contract.currentValue
  const totalPaid = rows.reduce((total, { paidAmount }) => total + BigInt(paidAmount), 0n)
  const dueUnpaid = rows.reduce((total, row) => total + (row.isDue ? BigInt(row.remainingAmount) : 0n), 0n)
  return {
    signed: true,
    summary: { signedDate: contract.signedDate, originalValue: contract.originalValue, currentValue, totalPaid: String(totalPaid), remaining: String(BigInt(currentValue) - totalPaid), dueUnpaid: String(dueUnpaid) },
    milestones: rows.map(({ id, title, percentage, dueType, dueDate, acceptanceId, acceptanceTitle, isSettlement,
      effectiveDueDate, amount, paidAmount, remainingAmount, status }) => ({
      id, title, percentage, dueType, dueDate, acceptanceId, acceptanceTitle, isSettlement,
      effectiveDueDate, amount, paidAmount, remainingAmount, status,
    })),
    revision: revision && [REVISION.PENDING_CUSTOMER, REVISION.REJECTED].includes(revision.status) ? {
      ...revision.toJSON(), milestones: withAmounts(contract, revision.milestones),
    } : null,
    canEditPlan: user.role !== USER_ROLE.CUSTOMER && revision?.status !== REVISION.PENDING_CUSTOMER && (rows.length === 0 || rows.some(({ paidAmount }) => paidAmount === '0')),
  }
}

const percentageUnits = (percentage) => {
  const [whole, fraction = ''] = String(percentage).split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

// Cùng cách tính với getMilestones, dùng cho lịch chưa lưu vào bảng đợt thanh toán.
const withAmounts = (contract, milestones) => {
  const baseOf = ({ percentage }) => (BigInt(contract.originalValue) * BigInt(percentageUnits(percentage)) + 5000n) / 10000n
  const others = milestones.reduce((total, row) => (row.isSettlement ? total : total + baseOf(row)), 0n)
  return milestones.map((row) => ({
    ...row, amount: String(row.isSettlement ? BigInt(contract.currentValue) - others : baseOf(row)),
  }))
}

const isSameMilestone = (saved, submitted) =>
  saved.title === submitted.title && saved.dueType === submitted.dueType && saved.isSettlement === submitted.isSettlement
  && saved.dueDate === (submitted.dueDate ?? null) && saved.acceptanceId === (submitted.acceptanceId ?? null)
  && percentageUnits(saved.percentage) === percentageUnits(submitted.percentage)

const settlementNotEnough = () =>
  new AppError(409, 'Đợt quyết toán không đủ để trừ phần giảm, cần tăng tỷ lệ đợt quyết toán trước', 'SETTLEMENT_NOT_ENOUGH')

// Mọi phát sinh dồn vào đợt quyết toán, nên phần giảm không được lớn hơn số còn lại của đợt này.
export const assertSettlementCovers = async (contract, change, transaction) => {
  const settlement = (await getMilestones(contract.id, transaction)).find(({ isSettlement }) => isSettlement)
  const available = settlement ? BigInt(settlement.amount) - BigInt(settlement.paidAmount) : BigInt(contract.currentValue)
  if (available + BigInt(change) < 0n) throw settlementNotEnough()
}

const assertPlanShape = (rows) => {
  const settlementIndex = rows.findIndex(({ isSettlement }) => isSettlement)
  const settlement = rows[settlementIndex]
  if (rows.filter(({ isSettlement }) => isSettlement).length !== 1
    || settlement.dueType !== PAYMENT_DUE_TYPE.ACCEPTANCE || settlement.acceptanceId) {
    throw new AppError(422, 'Lịch cần đúng một đợt quyết toán đến hạn sau nghiệm thu bàn giao', 'INVALID_SETTLEMENT')
  }
  // Quyết toán chốt phần tiền còn lại nên là đợt cuối, sau nó chỉ còn khoản giữ lại đến hết bảo hành.
  const retention = rows.slice(settlementIndex + 1)
  const isRetention = ({ dueType }) => dueType === PAYMENT_DUE_TYPE.WARRANTY_END
  if (retention.length > 1 || !retention.every(isRetention) || rows.slice(0, settlementIndex).some(isRetention)) {
    throw new AppError(422, 'Đợt quyết toán phải là đợt cuối, sau đó chỉ có một khoản giữ lại bảo hành', 'INVALID_SETTLEMENT_ORDER')
  }
  if (rows.reduce((total, { percentage }) => total + percentageUnits(percentage), 0) !== 10000) {
    throw new AppError(422, 'Tổng tỷ lệ các đợt phải bằng 100%', 'INVALID_PAYMENT_PERCENTAGE')
  }
}

const assertDueDates = (contract, unpaidRows) => {
  const dueDates = unpaidRows.map(({ dueDate }) => dueDate).filter(Boolean)
  if (dueDates.some((dueDate) => dueDate < contract.signedDate)) {
    throw new AppError(422, 'Ngày đến hạn không được trước ngày ký hợp đồng', 'INVALID_PAYMENT_DATE')
  }
  if (dueDates.some((dueDate, index) => index > 0 && dueDate < dueDates[index - 1])) {
    throw new AppError(422, 'Ngày đến hạn của đợt sau không được sớm hơn đợt trước', 'INVALID_PAYMENT_DATE_ORDER')
  }
}

const assertStageAcceptances = async (contract, rows, previous, transaction) => {
  const ids = rows.map(({ acceptanceId }) => acceptanceId).filter(Boolean)
  if (new Set(ids).size !== ids.length) {
    throw new AppError(422, 'Mỗi phiếu nghiệm thu chỉ gắn với một đợt', 'PAYMENT_ACCEPTANCE_USED')
  }
  if (await Acceptance.count({ where: { id: ids, contractId: contract.id, isHandover: false }, transaction }) !== ids.length) {
    throw new AppError(422, 'Chọn phiếu nghiệm thu giai đoạn của hợp đồng này', 'INVALID_PAYMENT_ACCEPTANCE')
  }
  const confirmed = previous.filter(({ acceptance }) => acceptance?.status === ACCEPTANCE_STATUS.CONFIRMED)
  if (!confirmed.every(({ acceptanceId }) => ids.includes(acceptanceId))) {
    throw new AppError(409, 'Khách đã xác nhận phiếu nghiệm thu nên phải giữ đợt gắn với phiếu đó', 'PAYMENT_ACCEPTANCE_CONFIRMED')
  }
}

// Khoản thu gắn với đợt, nên đợt đã có khoản thu phải còn nguyên trong lịch mới.
const assertPaidKept = (rows, previous, paid) => {
  const kept = rows.filter(({ id }) => paid.some((saved) => saved.id === id))
  if (kept.length !== paid.length || !paid.every((saved) => kept.some((row) => row.id === saved.id && isSameMilestone(saved, row)))) {
    throw new AppError(409, 'Đợt đã có khoản thu phải giữ nguyên, chỉ sửa được đợt chưa thu', 'PAYMENT_PLAN_LOCKED')
  }
  // Các đợt đã thu là lịch sử, đợt mới chỉ nằm sau đợt đã thu cuối cùng.
  const lastPaidPosition = Math.max(0, ...kept.map(({ position }) => position))
  const previousIds = previous.map(({ id }) => id)
  if (rows.some(({ id, position }) => position < lastPaidPosition && !previousIds.includes(id))) {
    throw new AppError(422, 'Chỉ thêm được đợt mới sau đợt đã thu cuối cùng', 'PAYMENT_PLAN_ORDER')
  }
}

const checkPlan = async (contract, milestones, transaction) => {
  const rows = milestones.map((milestone, index) => ({ ...milestone, position: index + 1 }))
  const previous = await PaymentMilestone.findAll({
    where: { contractId: contract.id },
    attributes: ['id', 'title', 'percentage', 'dueType', 'dueDate', 'acceptanceId', 'isSettlement'],
    include: [
      { model: Payment, as: 'payments', attributes: ['amount'] },
      { model: Acceptance, as: 'acceptance', attributes: ['status'] },
    ],
    order: [['position', 'ASC']], transaction,
  })
  const paid = previous.filter(({ payments }) => payments.length > 0)
  const paidIds = paid.map(({ id }) => id)

  assertPlanShape(rows)
  assertPaidKept(rows, previous, paid)
  // Bỏ qua đợt đã thu: khách có thể trả sớm, đợt thêm sau vẫn đến hạn trước ngày cũ của nó.
  assertDueDates(contract, rows.filter(({ id }) => !paidIds.includes(id)))
  await assertStageAcceptances(contract, rows, previous, transaction)
  const settlement = withAmounts(contract, rows).find(({ isSettlement }) => isSettlement)
  const collected = paid.find(({ isSettlement }) => isSettlement)?.payments ?? []
  if (BigInt(settlement.amount) < collected.reduce((total, { amount }) => total + BigInt(amount), 0n)) throw settlementNotEnough()
  return { rows, previous, paidIds }
}

const writePlan = async (contract, { rows, previous, paidIds }, details, user, transaction) => {
  await PaymentMilestone.destroy({ where: { contractId: contract.id, id: { [Op.notIn]: paidIds } }, transaction })
  // Dời tạm ra ngoài khoảng 1–20 để không trùng vị trí duy nhất khi các đợt đã thu đổi chỗ.
  await PaymentMilestone.increment({ position: 100 }, { where: { id: paidIds }, transaction })
  for (const { id, position } of rows.filter((row) => paidIds.includes(row.id))) {
    await PaymentMilestone.update({ position }, { where: { id }, transaction })
  }
  await PaymentMilestone.bulkCreate(rows.filter(({ id }) => !paidIds.includes(id)).map((row) => ({
    ...row, id: undefined, contractId: contract.id,
  })), { transaction })
  await logActivity(user.userId, 'UPDATE', 'PAYMENT_PLAN', contract.id, {
    ...details, milestones: rows,
    previous: previous.map((milestone) => ({ ...milestone.toJSON(), payments: undefined, acceptance: undefined })),
  }, transaction)
}

const assertNoPendingRevision = async (contractId, transaction) => {
  if (await PaymentPlanRevision.count({ where: { contractId, status: REVISION.PENDING_CUSTOMER }, transaction })) {
    throw new AppError(409, 'Lịch thanh toán đang chờ khách duyệt điều chỉnh', 'PAYMENT_REVISION_PENDING')
  }
}

// Chưa thu tiền thì lưu thẳng. Đã thu thì lịch là thỏa thuận đang thực hiện, đổi phải được khách đồng ý như phụ lục hợp đồng.
export const savePaymentPlan = async (projectId, milestones, reason, user) => {
  await assertCanManageFinance(projectId, user)
  await sequelize.transaction(async (transaction) => {
    const contract = await signedContract(projectId, transaction)
    await assertNoPendingRevision(contract.id, transaction)
    const plan = await checkPlan(contract, milestones, transaction)
    if (plan.paidIds.length === 0) return writePlan(contract, plan, { projectId }, user, transaction)
    if (!reason) throw new AppError(422, 'Ghi lý do điều chỉnh lịch thanh toán', 'PAYMENT_PLAN_REASON_REQUIRED')
    await PaymentPlanRevision.create({ contractId: contract.id, milestones, reason, createdBy: user.userId }, { transaction })
    await logActivity(user.userId, 'SUBMIT', 'PAYMENT_PLAN', contract.id, { projectId, reason }, transaction)
  })
  return getPaymentSummary(projectId, user)
}

// Khách duyệt hoặc từ chối trên cổng; quản lý ghi nhận khách đồng ý (kèm cách đồng ý) hoặc rút đề nghị.
export const decideRevision = async (projectId, id, status, { note = '' }, user) => {
  if (user.role === USER_ROLE.CUSTOMER) await assertCustomerOwnsProject(projectId, user)
  else await assertCanManageFinance(projectId, user)

  await sequelize.transaction(async (transaction) => {
    const contract = await signedContract(projectId, transaction)
    const revision = await PaymentPlanRevision.findOne({ where: { id, contractId: contract.id }, transaction })
    if (!revision) throw new AppError(404, 'Không tìm thấy đề nghị điều chỉnh', 'PAYMENT_REVISION_NOT_FOUND')
    if (revision.status !== REVISION.PENDING_CUSTOMER) {
      throw new AppError(409, 'Đề nghị này đã được xử lý', 'PAYMENT_REVISION_STATE')
    }
    await revision.update({ status, decidedBy: user.userId, decidedAt: new Date(), decisionNote: note }, { transaction })
    if (status === REVISION.APPROVED) {
      const plan = await checkPlan(contract, revision.milestones, transaction)
      await writePlan(contract, plan, { projectId, reason: revision.reason, note }, user, transaction)
    } else {
      const action = status === REVISION.REJECTED ? 'REJECT' : 'CANCEL'
      await logActivity(user.userId, action, 'PAYMENT_PLAN', contract.id, { projectId, note }, transaction)
    }
  })
  return getPaymentSummary(projectId, user)
}

const findMilestone = async (contractId, id, transaction) => {
  const milestone = await PaymentMilestone.findOne({ where: { contractId, id }, attributes: ['id', 'dueType', 'acceptanceId', 'isSettlement'], transaction })
  if (!milestone) throw new AppError(404, 'Không tìm thấy đợt thanh toán', 'MILESTONE_NOT_FOUND')
  return milestone
}

// Gắn được cả vào đợt đã có khoản thu: thao tác này không đổi tỷ lệ hay số tiền của đợt.
export const linkAcceptance = async (projectId, id, acceptanceId, user) => {
  await assertCanManageFinance(projectId, user)
  await sequelize.transaction(async (transaction) => {
    const contract = await signedContract(projectId, transaction)
    await assertNoPendingRevision(contract.id, transaction)
    const milestone = await findMilestone(contract.id, id, transaction)
    if (milestone.dueType !== PAYMENT_DUE_TYPE.ACCEPTANCE || milestone.isSettlement) {
      throw new AppError(422, 'Chỉ gắn phiếu vào đợt đến hạn sau nghiệm thu giai đoạn', 'INVALID_PAYMENT_ACCEPTANCE')
    }
    const acceptances = await Acceptance.findAll({
      where: { id: [acceptanceId, milestone.acceptanceId].filter(Boolean), contractId: contract.id, isHandover: false },
      attributes: ['id', 'status'], transaction, lock: transaction.LOCK.UPDATE,
    })
    if (!acceptances.some((item) => item.id === acceptanceId)) {
      throw new AppError(422, 'Chọn phiếu nghiệm thu giai đoạn của hợp đồng này', 'INVALID_PAYMENT_ACCEPTANCE')
    }
    const current = acceptances.find((item) => item.id === milestone.acceptanceId)
    if (current?.status === ACCEPTANCE_STATUS.CONFIRMED) {
      throw new AppError(409, 'Khách đã xác nhận phiếu của đợt này nên không thể đổi phiếu', 'PAYMENT_ACCEPTANCE_CONFIRMED')
    }
    if (await PaymentMilestone.count({ where: { contractId: contract.id, acceptanceId, id: { [Op.ne]: id } }, transaction })) {
      throw new AppError(422, 'Mỗi phiếu nghiệm thu chỉ gắn với một đợt', 'PAYMENT_ACCEPTANCE_USED')
    }
    await milestone.update({ acceptanceId }, { transaction })
    await logActivity(user.userId, 'UPDATE', 'PAYMENT_PLAN', contract.id, { projectId, milestoneId: id, acceptanceId }, transaction)
  })
  return getPaymentSummary(projectId, user)
}

export const listPayments = async (projectId, id, { page = 1, limit = 20 }, user) => {
  await assertCanRead(projectId, user)
  const contract = await findContract(projectId)
  await findMilestone(contract?.id ?? 0, id)
  const isCustomer = user.role === USER_ROLE.CUSTOMER
  const { rows, count } = await Payment.findAndCountAll({
    where: { milestoneId: id },
    attributes: isCustomer ? ['id', 'amount', 'receivedOn'] : ['id', 'amount', 'receivedOn', 'note', 'createdAt'],
    include: isCustomer ? [] : [{ model: User, as: 'receiver', attributes: ['fullName'] }],
    limit: Number(limit), offset: (page - 1) * limit, order: [['receivedOn', 'DESC'], ['id', 'DESC']],
  })
  return { payments: rows, total: count, totalPages: Math.ceil(count / limit) }
}

export const recordPayment = async (projectId, id, { amount, receivedOn, note = '', requestId }, user) => {
  await assertCanManageFinance(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const contract = await signedContract(projectId, transaction)
    await findMilestone(contract.id, id, transaction)
    const existing = await Payment.findOne({ where: { requestId }, transaction })
    if (existing) {
      if (existing.milestoneId === id && BigInt(existing.amount) === BigInt(amount) &&
        existing.receivedOn === receivedOn && existing.note === note && existing.receivedBy === user.userId) return existing
      throw new AppError(409, 'Mã ghi thu đã được dùng cho khoản thu khác', 'PAYMENT_REQUEST_CONFLICT')
    }

    const today = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format()
    if (receivedOn > today) throw new AppError(422, 'Ngày thu không được ở tương lai', 'INVALID_PAYMENT_DATE')

    const milestones = await getMilestones(contract.id, transaction)
    const milestone = milestones.find((item) => item.id === id)
    // Tiền khách trả được trừ vào đợt sớm nhất còn nợ, không để đợt trước dở dang.
    const unpaid = milestones.find(({ remainingAmount }) => remainingAmount !== '0')
    if (milestone.remainingAmount !== '0' && unpaid.id !== id) {
      throw new AppError(409, `Cần thu đủ đợt “${unpaid.title}” trước`, 'PAYMENT_ORDER')
    }
    const totalPaid = milestones.reduce((total, item) => total + BigInt(item.paidAmount), 0n)
    if (BigInt(amount) > BigInt(milestone.remainingAmount) || totalPaid + BigInt(amount) > BigInt(contract.currentValue)) {
      throw new AppError(422, 'Số tiền thu vượt số tiền còn lại của đợt hoặc hợp đồng', 'PAYMENT_EXCEEDS_BALANCE')
    }
    const [payment, created] = await Payment.findOrCreate({
      where: { requestId }, defaults: { milestoneId: id, amount, receivedOn, note, receivedBy: user.userId }, transaction,
    })
    if (!created) throw new AppError(409, 'Mã ghi thu đã được dùng cho khoản thu khác', 'PAYMENT_REQUEST_CONFLICT')
    await logActivity(user.userId, 'CREATE', 'PAYMENT', payment.id, { projectId, milestoneId: id, amount, receivedOn }, transaction)
    return payment
  })
}

// Khoản thu ghi nhầm được xóa mềm rồi ghi lại, không sửa số tiền tại chỗ để còn lưu vết.
export const cancelPayment = async (projectId, id, receiptId, { reason }, user) => {
  await assertCanManageFinance(projectId, user)
  return sequelize.transaction(async (transaction) => {
    const contract = await signedContract(projectId, transaction)
    await findMilestone(contract.id, id, transaction)
    const payment = await Payment.findOne({ where: { id: receiptId, milestoneId: id }, transaction })
    if (!payment) throw new AppError(404, 'Không tìm thấy khoản thu', 'PAYMENT_NOT_FOUND')
    const milestones = await getMilestones(contract.id, transaction)
    const later = milestones.slice(milestones.findIndex((item) => item.id === id) + 1)
    if (later.some(({ paidAmount }) => paidAmount !== '0')) {
      throw new AppError(409, 'Cần hủy khoản thu của đợt sau trước', 'PAYMENT_ORDER')
    }
    await payment.destroy({ transaction })
    await logActivity(user.userId, 'CANCEL', 'PAYMENT', payment.id, {
      projectId, milestoneId: id, amount: payment.amount, receivedOn: payment.receivedOn, reason,
    }, transaction)
    return { id: payment.id }
  })
}

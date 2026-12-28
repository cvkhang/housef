
import { validatedBody } from '../middleware/validate.js'
import * as service from '../services/payment.service.js'

export const get = async (req, res) => {
  const data = await service.getPaymentSummary(req.params.projectId, req.user)
  res.json({ success: true, data })
}

export const savePlan = async (req, res) => {
  const { milestones, reason } = validatedBody(req)
  const fields = milestones.map(({ id, title, percentage, dueType, dueDate, acceptanceId, isSettlement }) =>
    ({ id, title, percentage, dueType, dueDate, acceptanceId, isSettlement }))
  const data = await service.savePaymentPlan(req.params.projectId, fields, reason, req.user)
  res.json({ success: true, data })
}

export const decideRevision = (status) => async (req, res) => {
  const data = await service.decideRevision(req.params.projectId, req.params.id, status, validatedBody(req), req.user)
  res.json({ success: true, data })
}

export const linkAcceptance = async (req, res) => {
  const { acceptanceId } = validatedBody(req)
  const data = await service.linkAcceptance(req.params.projectId, req.params.id, acceptanceId, req.user)
  res.json({ success: true, data })
}

export const listPayments = async (req, res) => {
  const data = await service.listPayments(req.params.projectId, req.params.id, req.query, req.user)
  res.json({ success: true, data })
}

export const cancel = async (req, res) => {
  const data = await service.cancelPayment(req.params.projectId, req.params.id, req.params.receiptId, validatedBody(req), req.user)
  res.json({ success: true, data })
}

export const record = async (req, res) => {
  const data = await service.recordPayment(req.params.projectId, req.params.id, validatedBody(req), req.user)
  res.status(201).json({ success: true, data })
}

// Công cụ dựng dữ liệu demo: đồng hồ giả, tệp mẫu và vài thao tác lặp lại nhiều lần.
// Mọi thao tác gọi thẳng service của server nên dữ liệu đi qua đúng kiểm tra quyền và nghiệp vụ.
import fs from 'fs'
import path from 'path'
import { mock } from 'node:test'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'url'
import { createProject, addMember } from '../src/services/project.service.js'
import { createContract, addItem, signContract, getProjectContract } from '../src/services/contract.service.js'
import { savePaymentPlan, decideRevision, getPaymentSummary, recordPayment } from '../src/services/payment.service.js'
import { createTask, updateTaskStatus } from '../src/services/task.service.js'
import { uploadMultipleEvidences } from '../src/services/evidence.service.js'
import { createReview } from '../src/services/review.service.js'
import { createDesign, uploadVersion, decideAsCustomer as decideDesignAsCustomer } from '../src/services/design.service.js'
import { createChangeOrder, submitChangeOrder } from '../src/services/change-order.service.js'
import { createAcceptance, submitAcceptance, decideAcceptance } from '../src/services/acceptance.service.js'
import { createRequest as createMaterial, changeRequest as changeMaterial } from '../src/services/material-request.service.js'

const DEMO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'database', 'demo')
const DAY_MS = 24 * 60 * 60 * 1000

let demoDay

export const startClock = (isoDay) => {
  demoDay = isoDay
  mock.timers.enable({ apis: ['Date'], now: new Date(`${isoDay}T08:00:00+07:00`) })
}
export const stopClock = () => mock.timers.reset()

// Ngày cách ngày demo `offset` ngày, dạng YYYY-MM-DD. Việc đã qua rơi vào Chủ nhật thì lùi về thứ Bảy.
export const day = (offset) => {
  const date = new Date(Date.parse(`${demoDay}T00:00:00Z`) + offset * DAY_MS)
  if (offset < 0 && date.getUTCDay() === 0) date.setTime(date.getTime() - DAY_MS)
  return date.toISOString().slice(0, 10)
}

// Chỉnh đồng hồ của tiến trình, nhờ đó ngày tạo, ngày duyệt và nhật ký đều đúng với câu chuyện.
export const at = (offset, time = '09:00') => mock.timers.setTime(Date.parse(`${day(offset)}T${time}:00+07:00`))

export const file = (name) => {
  const isPhoto = name.endsWith('.jpg')
  const buffer = fs.readFileSync(path.join(DEMO_DIR, isPhoto ? 'anh' : 'ban-ve', name))
  return { originalname: name, mimetype: isPhoto ? 'image/jpeg' : 'image/png', buffer, size: buffer.length }
}

export const openProject = async (lead, fields, members) => {
  const project = await createProject(lead, { branch: 'NORTH', ...fields })
  for (const [user, role] of members) await addMember(project.id, user.userId, role, lead)
  return project.id
}

// items: [nhóm, tên, đơn vị, khối lượng, đơn giá, ghi chú]
export const draftContract = async (projectId, { code, notes }, items, lead) => {
  const contract = await createContract(projectId, { code, notes }, lead)
  for (const [groupName, name, unit, quantity, unitPrice, itemNotes] of items) {
    await addItem(contract.id, { groupName, name, unit, quantity, unitPrice, notes: itemNotes }, lead)
  }
  return contract.id
}

export const sign = (contractId, offset, lead) => signContract(contractId, { signedDate: day(offset) }, lead)

export const itemIdOf = async (projectId, name, lead) => {
  const { contract } = await getProjectContract(projectId, lead)
  return contract.items.find((item) => item.name.startsWith(name)).id
}

// rows: [tên đợt, tỷ lệ, ngày đến hạn, loại]; loại là SETTLEMENT (quyết toán) hoặc WARRANTY (giữ lại bảo hành).
export const agreePlan = async (projectId, rows, note, lead, customer) => {
  const milestones = rows.map(([title, percentage, offset, kind]) => ({
    title, percentage: String(percentage), dueDate: day(offset),
    dueType: kind === 'WARRANTY' ? 'WARRANTY_END' : 'DATE', isSettlement: kind === 'SETTLEMENT',
  }))
  const { revision } = await savePaymentPlan(projectId, milestones, note, lead)
  if (customer) await decideRevision(projectId, revision.id, 'APPROVED', {}, customer)
  else await decideRevision(projectId, revision.id, 'APPROVED', { note: 'Khách ký phụ lục lịch thanh toán tại văn phòng' }, lead)
}

export const collect = async (projectId, position, amount, offset, note, lead) => {
  const { milestones } = await getPaymentSummary(projectId, lead)
  const { id, remainingAmount } = milestones[position - 1]
  return recordPayment(projectId, id, {
    amount: amount ?? remainingAmount, receivedOn: day(offset), note, requestId: randomUUID(),
  }, lead)
}

export const assign = async (projectId, lead, { title, description, to, department = 'CONSTRUCTION', due, priority = 'MEDIUM' }) =>
  (await createTask(projectId, {
    title, description, assigneeId: to.userId, department, dueDate: day(due), priority,
  }, lead)).id

export const begin = (taskId, worker) => updateTaskStatus(taskId, 'IN_PROGRESS', worker)

export const submitWork = async (taskId, photos, worker) => {
  await uploadMultipleEvidences(taskId, photos.map(file), worker)
  await updateTaskStatus(taskId, 'PENDING_REVIEW', worker)
}

export const approveWork = (taskId, scores, comment, manager) =>
  createReview(taskId, { verdict: 'APPROVED', qualityScore: scores[0], evidenceScore: scores[1], comment }, manager)

export const rejectWork = (taskId, comment, manager) => createReview(taskId, { verdict: 'REJECTED', comment }, manager)

// Việc làm xong trọn vẹn: giao, bắt đầu, nộp ảnh, duyệt. `from`, `done` là số ngày so với ngày demo.
export const finishTask = async (projectId, lead, { from, done, photos, scores = [5, 5], comment, ...task }) => {
  at(from, '08:00')
  const id = await assign(projectId, lead, task)
  at(from, '10:30')
  await begin(id, task.to)
  at(done, '16:20')
  await submitWork(id, photos, task.to)
  at(done, '17:45')
  await approveWork(id, scores, comment, lead)
  return id
}

export const shareDesign = (projectId, title, description, fileName, note, designer) =>
  createDesign(projectId, { title, description, note }, file(fileName), designer)

export const shareVersion = (designId, fileName, note, designer) => uploadVersion(designId, { note }, file(fileName), designer)

export const answerDesign = (design, approved, note, customer) =>
  decideDesignAsCustomer(design.versions[0].id, approved, { note }, customer)

// lines: [nhóm, tên, đơn vị, khối lượng, đơn giá]
export const sendChangeOrder = async (contractId, { title, reason }, lines, lead) => {
  const items = lines.map(([groupName, name, unit, quantity, unitPrice, boqItemId]) => ({ groupName, name, unit, quantity, unitPrice, boqItemId }))
  const order = await createChangeOrder(contractId, { title, reason, items }, lead)
  await submitChangeOrder(order.id, lead)
  return order.id
}

export const sendAcceptance = async (projectId, { title, description, taskIds = [], isHandover = false }, lead) => {
  const { id } = await createAcceptance(projectId, { title, description, isHandover, taskIds }, lead)
  await submitAcceptance(projectId, id, lead)
  return id
}

export const answerAcceptance = (projectId, id, confirmed, round, note, customer) =>
  decideAcceptance(projectId, id, confirmed, { round, note }, customer)

export const requestMaterial = async (projectId, item, { name, specification, quantity, unit, neededOn, note = '', photo }, requester, lead) =>
  (await createMaterial(projectId, {
    boqItemId: await itemIdOf(projectId, item, lead), name, specification, quantity, unit, neededOn: day(neededOn), note,
  }, photo ? file(photo) : null, requester)).id

// Vật tư đi trọn luồng: đề xuất, duyệt kèm chi phí, nhận hàng theo từng chuyến.
export const buyMaterial = async (projectId, item, { from, amount, deliveries, invoice, ...fields }, requester, lead) => {
  at(from, '09:10')
  const id = await requestMaterial(projectId, item, fields, requester, lead)
  at(from, '11:00')
  let { revision } = await changeMaterial(projectId, id, 'APPROVE', { revision: 0, amount, note: '' }, lead)
  for (const [offset, quantity, note] of deliveries) {
    at(offset, '08:40');
    ({ revision } = await changeMaterial(projectId, id, 'RECEIVE', { revision, quantity, note }, requester))
  }
  if (invoice) await changeMaterial(projectId, id, 'UPDATE_COST', { revision, amount: invoice.amount, note: invoice.note }, lead)
  return id
}

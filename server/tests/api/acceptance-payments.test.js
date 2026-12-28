
import { jest } from '@jest/globals'
import request from 'supertest'

jest.unstable_mockModule('../../src/services/pdf.service.js', () => ({
  renderPdf: async (definition) => Buffer.from('%PDF-1.4 ' + JSON.stringify(definition)),
}))

// Storage giả: ký URL không gọi Supabase thật.
jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  supabase: { storage: { from: () => ({
    createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: 'https://signed.test/' + path })), error: null }),
  }) } },
}))

const { default: app } = await import('../../src/app.js')
const { Acceptance, ActivityLog, Contract, Customer, Payment, TaskEvidence } = await import('../../src/models/index.js')
const { addMember, closeDb, createProject, createTask, createUser, tokenFor, truncateAll } = await import('../helpers/db.js')

const api = (method, url, user) => request(app)[method]('/api/v1' + url).set('Authorization', 'Bearer ' + tokenFor(user))

describe('Nghiệm thu và thanh toán', () => {
  let project, contract, task, lead, worker, customer, otherCustomer
  const base = (portal = false) => (portal ? '/portal' : '') + '/projects/' + project.id
  const create = () => api('post', base() + '/acceptances', lead).send({ title: 'Bàn giao', taskIds: [task.id] })
  const send = (id) => api('post', base() + '/acceptances/' + id + '/submit', lead)
  const decide = (id, action, data, user = customer) =>
    api('post', base(true) + '/acceptances/' + id + '/' + action, user).send(data)

  const plan = (acceptanceId) => [
    { title: 'Đặt cọc', percentage: '30', dueType: 'DATE', dueDate: '2026-01-01', isSettlement: false },
    { title: 'Quyết toán', percentage: '65', dueType: 'ACCEPTANCE', acceptanceId, isSettlement: true },
    { title: 'Giữ lại bảo hành', percentage: '5', dueType: 'WARRANTY_END', dueDate: '2030-01-01', isSettlement: false },
  ]

  beforeEach(async () => {
    await truncateAll()
    const record = await Customer.create({ name: 'Khách mẫu A' })
    const other = await Customer.create({ name: 'Khách mẫu B' })
    ;[lead, worker, customer, otherCustomer] = await Promise.all([
      createUser({ email: 'lead@housef.test', role: 'MANAGER' }),
      createUser({ email: 'worker@housef.test' }),
      createUser({ email: 'customer@housef.test', role: 'CUSTOMER', department: null, customerId: record.id }),
      createUser({ email: 'other@housef.test', role: 'CUSTOMER', department: null, customerId: other.id }),
    ])
    project = await createProject({ customerId: record.id })
    contract = await Contract.create({ projectId: project.id, code: 'HD-01', status: 'SIGNED', signedDate: '2026-01-01', originalValue: 1000000, currentValue: 1000000, createdBy: lead.id })
    task = await createTask(project, { status: 'DONE' })
    await Promise.all([addMember(project, lead, 'LEAD'), addMember(project, worker)])
  })

  afterAll(closeDb)

  const setupPlan = async () => {
    const { id } = (await create()).body.data
    const path = base() + '/payments'
    const schedule = { milestones: plan(id) }
    const saved = await api('put', path, lead).send(schedule)
    expect(saved.status).toBe(200)
    const receipts = path + '/' + saved.body.data.milestones[0].id + '/receipts'
    const receipt = { amount: '100000', receivedOn: '2026-01-01', requestId: '1668847d-a494-4c12-88e6-4d70382760e5' }
    return { id, path, schedule, receipts, receipt }
  }

  it('BOD chỉ xem, không lập lịch, ghi thu hoặc gửi nghiệm thu kể cả khi là phó dự án', async () => {
    const bod = await createUser({ email: 'bod@housef.test', role: 'BOD' })
    await addMember(project, bod, 'DEPUTY')
    const { id, path, schedule, receipts, receipt } = await setupPlan()
    const acceptance = base() + '/acceptances/' + id
    expect((await api('get', path, bod)).status).toBe(200)
    expect((await api('get', acceptance, bod)).status).toBe(200)
    expect((await api('put', path, bod).send(schedule)).status).toBe(403)
    expect((await api('post', receipts, bod).send(receipt)).status).toBe(403)
    expect((await api('post', acceptance + '/submit', bod)).status).toBe(403)
  })

  it.each(['SUPERVISOR', 'DESIGNER'])('%s xem nghiệm thu nhưng không thấy tiền', async role => {
    const member = await createUser({ email: 'member@housef.test' })
    await addMember(project, member, role)
    const { id, path, receipts } = await setupPlan()
    await send(id)
    const detail = await api('get', base() + '/acceptances/' + id, member)
    expect(detail.status).toBe(200)
    expect(JSON.stringify(detail.body.data)).not.toMatch(/"(?:amount|currentValue|originalValue|unitPrice|totalAmount)"|1000000/)
    expect((await api('get', path, member)).status).toBe(403)
    expect((await api('get', receipts, member)).status).toBe(403)
  })

  it('khóa đợt đã thu ngay sau lần ghi thu đầu tiên', async () => {
    const { path, schedule, receipts, receipt } = await setupPlan()
    expect((await api('post', receipts, lead).send(receipt)).status).toBe(201)
    schedule.milestones[0].title = 'Thay đợt đặt cọc'
    expect((await api('put', path, lead).send(schedule)).status).toBe(409)
    const saved = await api('get', path, lead)
    expect(saved.body.data.milestones[0].title).toBe('Đặt cọc')
    expect(saved.body.data.summary.totalPaid).toBe('100000')
  })

  it('lập lịch và thu cọc khi chưa có phiếu, gắn phiếu vào đợt quyết toán sau', async () => {
    const path = base() + '/payments'
    const saved = await api('put', path, lead).send({ milestones: plan(null) })
    expect(saved.status).toBe(200)
    const [deposit, settlement] = saved.body.data.milestones
    expect(settlement).toMatchObject({ acceptanceId: null, status: 'NOT_DUE' })
    const receipt = { amount: '100000', receivedOn: '2026-01-01', requestId: '1668847d-a494-4c12-88e6-4d70382760e5' }
    expect((await api('post', path + '/' + deposit.id + '/receipts', lead).send(receipt)).status).toBe(201)

    const { id } = (await create()).body.data
    const link = (milestoneId, acceptanceId, user = lead) =>
      api('put', path + '/' + milestoneId + '/acceptance', user).send({ acceptanceId })
    expect((await link(settlement.id, id, worker)).status).toBe(403)
    expect((await link(settlement.id, id, customer)).status).toBe(403)
    expect((await link(settlement.id, null)).status).toBe(400)
    expect((await link(deposit.id, id)).status).toBe(422)
    const foreignProject = await createProject()
    const foreignContract = await Contract.create({ projectId: foreignProject.id, code: 'HD-02', status: 'SIGNED', signedDate: '2026-01-01', originalValue: 1, currentValue: 1, createdBy: lead.id })
    const foreign = await Acceptance.create({ contractId: foreignContract.id, title: 'Phiếu dự án khác', tasks: [], createdBy: lead.id })
    expect((await link(settlement.id, foreign.id)).status).toBe(422)

    const linked = await link(settlement.id, id)
    expect(linked.status).toBe(200)
    expect(linked.body.data.milestones[1]).toMatchObject({ acceptanceId: id, status: 'NOT_DUE', amount: settlement.amount })
    await send(id)
    await decide(id, 'confirm', { round: 1 })
    expect((await api('get', path, lead)).body.data.milestones[1].status).toBe('DUE')
    const other = (await create()).body.data
    expect((await link(settlement.id, other.id)).status).toBe(409)
  })

  it('sau khi thu cọc vẫn chèn, bỏ được đợt sau đợt đã thu, đợt đã thu giữ nguyên', async () => {
    const { id, path, receipts, receipt } = await setupPlan()
    expect((await api('post', receipts, lead).send(receipt)).status).toBe(201)
    const current = (await api('get', path, lead)).body.data
    expect(current.canEditPlan).toBe(true)
    const [deposit, settlement] = current.milestones.map(({ id: milestoneId, title, percentage, dueType, dueDate, acceptanceId, isSettlement }) =>
      ({ id: milestoneId, title, percentage, dueType, dueDate, acceptanceId, isSettlement }))
    const added = { title: 'Xong phần thô', percentage: '30', dueType: 'DATE', dueDate: '2026-03-01', acceptanceId: null, isSettlement: false }
    const save = (milestones, reason = 'Khách đồng ý qua Zalo', user = lead) => api('put', path, user).send({ milestones, reason })
    const revised = [deposit, added, { ...settlement, percentage: '40' }]

    expect((await save(revised, '')).status).toBe(422)
    expect((await save(revised, 'Tự sửa', worker)).status).toBe(403)
    for (const change of [{ percentage: '25' }, { title: 'Cọc' }, { dueDate: '2026-02-01' }]) {
      const rows = [{ ...deposit, ...change }, added, { ...settlement, percentage: change.percentage ? '45' : '40' }]
      expect((await save(rows)).status).toBe(409)
    }
    expect((await save([added, { ...settlement, percentage: '70' }])).status).toBe(409)
    expect((await save([deposit, deposit, { ...settlement, percentage: '40' }])).status).toBe(409)

    expect((await save([added, deposit, revised[2]])).status).toBe(422)

    const saved = await save(revised)
    expect(saved.status).toBe(200)
    expect(saved.body.data.milestones.map(({ title, amount, paidAmount }) => [title, amount, paidAmount])).toEqual([
      ['Đặt cọc', '300000', '100000'], ['Xong phần thô', '300000', '0'], ['Quyết toán', '400000', '0'],
    ])
    expect(saved.body.data.milestones[0].id).toBe(deposit.id)
    expect(saved.body.data.milestones[2].acceptanceId).toBe(id)
    expect(saved.body.data.summary.totalPaid).toBe('100000')
    const log = await ActivityLog.findOne({ where: { entityType: 'PAYMENT_PLAN' }, order: [['id', 'DESC']] })
    expect(log.details).toMatchObject({ reason: 'Khách đồng ý qua Zalo' })
    expect(log.details.previous).toHaveLength(3)
  })

  it('đợt quyết toán là đợt cuối, sau nó chỉ có một khoản giữ lại; ngày đến hạn đúng thứ tự', async () => {
    const path = base() + '/payments'
    const [deposit, settlement, retention] = plan(null)
    const save = async (milestones) => (await api('put', path, lead).send({ milestones })).body
    const extra = { ...deposit, title: 'Xong phần thô', percentage: '10' }
    const small = { ...settlement, percentage: '55' }
    const afterSettlement = { ...settlement, title: 'Nghiệm thu thô', percentage: '10', isSettlement: false }
    for (const rows of [
      [deposit, small, extra, retention], [deposit, small, afterSettlement, retention],
      [deposit, retention, settlement], [deposit, small, { ...retention, percentage: '10' }, retention],
    ]) expect((await save(rows)).error.code).toBe('INVALID_SETTLEMENT_ORDER')

    expect((await save([{ ...deposit, dueDate: '2025-12-31' }, settlement, retention])).error.code).toBe('INVALID_PAYMENT_DATE')
    expect((await save([{ ...deposit, dueDate: '2026-03-01' }, { ...extra, dueDate: '2026-02-01' }, small, retention])).error.code).toBe('INVALID_PAYMENT_DATE_ORDER')
    expect((await save([deposit, extra, small, retention])).success).toBe(true)
  })

  it('mỗi phiếu nghiệm thu chỉ gắn một đợt và phiếu đã xác nhận không bị gỡ khỏi lịch', async () => {
    const { id } = (await create()).body.data
    const path = base() + '/payments'
    const [deposit, settlement, retention] = plan(null)
    const stage = { ...settlement, title: 'Xong phần thô', percentage: '20', acceptanceId: id, isSettlement: false }
    const last = { ...settlement, percentage: '45' }
    const save = (milestones) => api('put', path, lead).send({ milestones })
    expect((await save([deposit, stage, { ...last, acceptanceId: id }, retention])).body.error.code).toBe('PAYMENT_ACCEPTANCE_USED')
    const saved = await save([deposit, stage, last, retention])
    expect(saved.status).toBe(200)
    const link = await api('put', path + '/' + saved.body.data.milestones[2].id + '/acceptance', lead).send({ acceptanceId: id })
    expect(link.body.error.code).toBe('PAYMENT_ACCEPTANCE_USED')

    await send(id)
    await decide(id, 'confirm', { round: 1 })
    expect((await save([deposit, { ...stage, acceptanceId: null }, last, retention])).body.error.code).toBe('PAYMENT_ACCEPTANCE_CONFIRMED')
    expect((await save([deposit, settlement, retention])).body.error.code).toBe('PAYMENT_ACCEPTANCE_CONFIRMED')
    expect((await save([deposit, { ...stage, title: 'Nghiệm thu thô' }, last, retention])).status).toBe(200)
  })

  it('thu tiền lần lượt từng đợt, hủy khoản thu ghi nhầm từ đợt sau về trước', async () => {
    const { path, receipts, receipt } = await setupPlan()
    const next = path + '/' + (await api('get', path, lead)).body.data.milestones[1].id + '/receipts'
    const second = { ...receipt, requestId: 'd0a08c1a-a21e-4d87-8228-a56a8840f282' }
    expect((await api('post', next, lead).send(second)).body.error.code).toBe('PAYMENT_ORDER')
    const first = await api('post', receipts, lead).send({ ...receipt, amount: '300000' })
    const later = await api('post', next, lead).send(second)
    expect(later.status).toBe(201)

    const cancel = (url, id, user = lead, reason = 'Ghi nhầm số tiền') => api('post', url + '/' + id + '/cancel', user).send({ reason })
    const [firstId, laterId] = [first.body.data.id, later.body.data.id]
    expect((await cancel(next, laterId, worker)).status).toBe(403)
    expect((await cancel(next, laterId, customer)).status).toBe(403)
    expect((await cancel(next, laterId, lead, ' ')).status).toBe(400)
    expect((await cancel(next, firstId)).status).toBe(404)
    expect((await cancel(receipts, firstId)).body.error.code).toBe('PAYMENT_ORDER')
    expect((await cancel(next, laterId)).status).toBe(200)
    expect((await cancel(next, laterId)).status).toBe(404)
    expect((await cancel(receipts, firstId)).status).toBe(200)
    expect((await api('get', path, lead)).body.data.summary.totalPaid).toBe('0')
    const log = await ActivityLog.findOne({ where: { entityType: 'PAYMENT', action: 'CANCEL' }, order: [['id', 'ASC']] })
    expect(log.details).toMatchObject({ amount: '100000', reason: 'Ghi nhầm số tiền' })
  })

  it('phát sinh giảm không vượt số còn lại của đợt quyết toán', async () => {
    const { path, schedule } = await setupPlan()
    const order = async (unitPrice) => (await api('post', '/contracts/' + contract.id + '/change-orders', lead).send({
      title: 'Bỏ tủ', reason: 'Khách đổi ý', items: [{ name: 'Bỏ tủ', unit: 'bộ', quantity: '-1', unitPrice }],
    })).body.data.id
    const act = (id, action) => api('post', '/change-orders/' + id + '/' + action, lead).send({ note: 'Khách đồng ý qua Zalo' })
    expect((await act(await order(650001), 'submit')).body.error.code).toBe('SETTLEMENT_NOT_ENOUGH')
    const [first, second] = [await order(400000), await order(400000)]
    for (const id of [first, second]) expect((await act(id, 'submit')).status).toBe(200)
    expect((await act(first, 'approve')).status).toBe(200)
    expect((await act(second, 'approve')).body.error.code).toBe('SETTLEMENT_NOT_ENOUGH')
    expect((await api('get', path, lead)).body.data.milestones.map(({ amount }) => amount)).toEqual(['300000', '250000', '50000'])

    const [deposit, settlement, retention] = schedule.milestones
    const smaller = [{ ...deposit, percentage: '75' }, { ...settlement, percentage: '20' }, retention]
    expect((await api('put', path, lead).send({ milestones: smaller })).body.error.code).toBe('SETTLEMENT_NOT_ENOUGH')
  })

  it('giữ lịch sử khi gửi lại và chỉ phiên bản hiện tại được xác nhận', async () => {
    const created = await create()
    expect(created.status).toBe(201)
    const { id } = created.body.data
    const path = base(true) + '/acceptances/' + id
    expect((await api('get', path, customer)).status).toBe(404)
    expect((await send(id)).status).toBe(200)
    expect((await api('get', path + '/pdf', customer)).status).toBe(409)
    expect((await decide(id, 'request-changes', { round: 1, note: '' })).status).toBe(400)
    expect((await decide(id, 'request-changes', { round: 1, note: 'Kiểm tra lại trần' })).status).toBe(200)
    expect((await api('put', base() + '/acceptances/' + id, lead).send({ title: 'Bàn giao sau xử lý', taskIds: [task.id] })).status).toBe(200)
    expect((await api('get', path, customer)).body.data.title).toBe('Bàn giao')
    expect((await send(id)).status).toBe(200)
    expect((await decide(id, 'confirm', { round: 1 })).status).toBe(409)
    const confirmed = await decide(id, 'confirm', { round: 2 })
    expect(confirmed.status).toBe(200)
    expect(confirmed.body.data.history.map(({ status, round }) => [status, round])).toEqual([
      ['PENDING_CUSTOMER', 1], ['CHANGES_REQUESTED', 1], ['PENDING_CUSTOMER', 2], ['CONFIRMED', 2],
    ])
    expect((await decide(id, 'confirm', { round: 2 })).status).toBe(409)
    const pdf = await api('get', path + '/pdf', customer)
    expect(pdf.status).toBe(200)
    expect(pdf.body.toString()).toContain('HouseF (giả định)')
    expect(pdf.headers['content-type']).toMatch(/application\/pdf/)
  })

  it('phiếu trên cổng khách có ngày hoàn thành và chỉ có ảnh khách được xem', async () => {
    await task.update({ rejectionCount: 1, completedAt: '2026-02-01T03:00:00Z' })
    const noPhoto = await createTask(project, { title: 'Lắp đèn tủ', status: 'DONE' })
    const notInRecord = await createTask(project, { title: 'Việc ngoài phiếu', status: 'DONE' })
    const evidence = (target, fileName, attrs = {}) => TaskEvidence.create({
      taskId: target.id, filePath: 'tasks/' + fileName, fileName, fileType: 'image/jpeg', fileSize: 1000,
      uploadedBy: worker.id, submissionRound: 2, ...attrs,
    })
    await Promise.all([
      evidence(task, 'duoc-duyet.jpg'),
      evidence(task, 'bi-tra-lai.jpg', { submissionRound: 1 }),
      evidence(task, 'bi-an.jpg', { hiddenFromCustomer: true }),
      evidence(task, 'ho-so.pdf', { fileType: 'application/pdf' }),
      evidence(notInRecord, 'ngoai-phieu.jpg', { submissionRound: 1 }),
    ])
    const { id } = (await api('post', base() + '/acceptances', lead).send({ title: 'Bàn giao', taskIds: [task.id, noPhoto.id] })).body.data
    await send(id)

    const portal = await api('get', base(true) + '/acceptances/' + id, customer)
    expect(portal.status).toBe(200)
    const [first, second] = portal.body.data.tasks
    expect(first.completedAt).toBe('2026-02-01T03:00:00.000Z')
    expect(first.photos.map(({ fileUrl }) => fileUrl)).toEqual(['https://signed.test/tasks/duoc-duyet.jpg'])
    expect(second).toMatchObject({ title: 'Lắp đèn tủ', photos: [] })
    expect(JSON.stringify(portal.body.data)).not.toMatch(/filePath|uploadedBy|rejectionCount/)

    await decide(id, 'request-changes', { round: 1, note: 'Kiểm tra lại đèn' })
    const returned = await api('get', base(true) + '/acceptances/' + id, customer)
    expect(returned.body.data.tasks[0].photos).toHaveLength(1)
    expect((await api('get', base() + '/acceptances/' + id, lead)).body.data.tasks[0].photos).toHaveLength(1)
  })

  it('chặn khách khác truy cập phiếu, chặn thợ lập phiếu và chặn công việc ngoài dự án', async () => {
    const { id } = (await create()).body.data
    await send(id)
    expect((await api('get', base(true) + '/acceptances/' + id, otherCustomer)).status).toBe(404)
    expect((await api('get', base(true) + '/acceptances/' + id + '/pdf', otherCustomer)).status).toBe(404)
    expect((await decide(id, 'confirm', { round: 1 }, otherCustomer)).status).toBe(404)
    expect((await api('get', base(true) + '/payments', otherCustomer)).status).toBe(404)
    expect((await api('get', base() + '/payments', worker)).status).toBe(403)
    expect((await api('post', base() + '/acceptances', worker).send({ title: 'Bàn giao', taskIds: [task.id] })).status).toBe(403)

    const foreignTask = await createTask(await createProject(), { status: 'DONE' })
    const incomplete = await createTask(project)
    for (const invalidId of [foreignTask.id, incomplete.id]) {
      expect((await api('post', base() + '/acceptances', lead).send({ title: 'Bàn giao', taskIds: [invalidId] })).status).toBe(422)
    }
  })

  it('tính công nợ theo từng điều kiện, cộng phát sinh vào đợt quyết toán và thu nhiều lần', async () => {
    const { id } = (await create()).body.data
    const paymentPath = base() + '/payments'
    const badPlan = plan(id)
    badPlan[0].percentage = '31'
    expect((await api('put', paymentPath, lead).send({ milestones: badPlan })).status).toBe(422)

    const saved = await api('put', paymentPath, lead).send({ milestones: plan(id) })
    expect(saved.status).toBe(200)
    const [deposit] = saved.body.data.milestones
    expect(saved.body.data.milestones.map(({ status }) => status)).toEqual(['DUE', 'NOT_DUE', 'NOT_DUE'])
    expect(saved.body.data.summary).toMatchObject({ remaining: '1000000', dueUnpaid: '300000' })
    await contract.update({ currentValue: '1200000' })
    await send(id)
    await decide(id, 'confirm', { round: 1 })
    const portal = await api('get', base(true) + '/payments', customer)
    expect(portal.body.data.milestones.map(({ amount }) => amount)).toEqual(['300000', '850000', '50000'])
    expect(portal.body.data.summary).toMatchObject({ originalValue: '1000000', currentValue: '1200000', dueUnpaid: '1150000' })

    const receiptPath = paymentPath + '/' + deposit.id + '/receipts'
    const receipt = { amount: '100000', note: 'Ghi chú nội bộ', receivedOn: '2026-01-01', requestId: '1668847d-a494-4c12-88e6-4d70382760e5' }
    expect((await api('post', receiptPath, lead).send({ ...receipt, amount: ['100000'] })).status).toBe(400)
    expect((await api('post', receiptPath, lead).send(receipt)).status).toBe(201)
    expect((await api('post', receiptPath, lead).send(receipt)).status).toBe(201)
    expect(await Payment.count()).toBe(1)
    expect((await api('get', paymentPath, lead)).body.data.milestones[0].status).toBe('PARTIAL')

    const concurrent = await Promise.all([
      api('post', receiptPath, lead).send({ ...receipt, amount: '200000', requestId: 'd0a08c1a-a21e-4d87-8228-a56a8840f282' }),
      api('post', receiptPath, lead).send({ ...receipt, amount: '200000', requestId: 'e7933ecb-8f1f-4886-bed4-015fbad6e1ec' }),
    ])
    expect(concurrent.map(({ status }) => status).sort()).toEqual([201, 422])
    expect((await api('put', paymentPath, lead).send({ milestones: plan(id) })).status).toBe(409)
    const paid = await api('get', paymentPath, lead)
    expect(paid.body.data.summary).toMatchObject({ totalPaid: '300000', remaining: '900000', dueUnpaid: '850000' })
    expect(paid.body.data.milestones[0].status).toBe('PAID')

    const receipts = await api('get', base(true) + '/payments/' + deposit.id + '/receipts', customer)
    expect(receipts.body.data.payments).toHaveLength(2)
    expect(JSON.stringify(receipts.body.data)).not.toContain('Ghi chú nội bộ')
    expect((await api('get', base(true) + '/payments/' + deposit.id + '/receipts', otherCustomer)).status).toBe(404)

    const outsider = await createUser({ email: 'other-lead@housef.test', role: 'MANAGER' })
    await addMember(project, outsider, 'SUPERVISOR')
    const audit = '/activity-logs?entityType=PAYMENT'
    expect((await api('get', audit, lead)).body.data.total).toBe(2)
    expect((await api('get', audit, outsider)).body.data.total).toBe(0)
  })
})


import { jest } from '@jest/globals'
import request from 'supertest'
import { QueryTypes } from 'sequelize'

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  supabase: { storage: { from: () => ({
    upload: async () => ({ error: null }),
    remove: async () => ({ error: null }),
    createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: 'https://signed.test/' + path })), error: null }),
  }) } },
}))

const { default: app } = await import('../../src/app.js')
const { BoqItem, Contract, Customer, Notification, sequelize } = await import('../../src/models/index.js')
const { addMember, closeDb, createProject, createUser, tokenFor, truncateAll } = await import('../helpers/db.js')
const api = (method, path, user) => request(app)[method]('/api/v1' + path).set('Authorization', 'Bearer ' + tokenFor(user))

describe('Đề xuất vật tư và chi phí dự án', () => {
  let project, item, lead, worker, supervisor, outsider, customer, observer
  const path = () => '/projects/' + project.id + '/materials'
  const itemFields = { name: 'Tủ bếp', unit: 'm', quantity: '2', unitPrice: '600000' }
  const fields = (boqItemId) => ({ boqItemId, name: 'Tấm acrylic', specification: '18 mm', quantity: '2.50', unit: 'tấm', neededOn: '2026-12-20' })
  const send = (user = worker, boqItemId = item.id) => api('post', path(), user).send(fields(boqItemId))
  const approve = (id, amount = 450000, user = lead) => api('post', path() + '/' + id + '/approve', user).send({ amount, revision: 0 })
  const act = (method, id, action, user, body) => api(method, path() + '/' + id + '/' + action, user).send(body)
  const detailOf = async (id, user = lead) => (await api('get', path() + '/' + id, user)).body.data
  const signed = (projectId, code) => Contract.create({
    projectId, code, status: 'SIGNED', signedDate: '2026-12-10', originalValue: '1200000',
    currentValue: '1200000', createdBy: lead.id,
  })

  beforeEach(async () => {
    await truncateAll()
    const record = await Customer.create({ name: 'Khách mẫu' })
    const users = await Promise.all([
      createUser({ email: 'lead@housef.test', role: 'MANAGER' }),
      createUser({ email: 'worker@housef.test' }),
      createUser({ email: 'supervisor@housef.test', role: 'MANAGER' }),
      createUser({ email: 'outsider@housef.test', role: 'MANAGER' }),
      createUser({ email: 'customer@housef.test', role: 'CUSTOMER', customerId: record.id, department: null }),
      createUser({ email: 'bod@housef.test', role: 'BOD' }),
    ])
    ;[lead, worker, supervisor, outsider, customer, observer] = users
    project = await createProject({ customerId: record.id, budget: 1000000 })
    await sequelize.query('UPDATE projects SET actual_cost = 999999 WHERE id = :id', {
      type: QueryTypes.UPDATE, replacements: { id: project.id },
    })
    const contract = await signed(project.id, 'HD-01')
    item = await BoqItem.create({ ...itemFields, contractId: contract.id })
    await Promise.all([
      addMember(project, lead, 'LEAD'), addMember(project, supervisor, 'SUPERVISOR'), addMember(project, worker),
    ])
  })

  afterAll(closeDb)

  it('cho thợ đề xuất có ảnh riêng tư, loại giá khỏi phản hồi kể cả lịch sử', async () => {
    let create = api('post', path(), worker)
    Object.entries(fields(item.id)).forEach(([key, value]) => { create = create.field(key, String(value)) })
    const result = await create.field('amount', '1').attach('photo', Buffer.from([255, 216, 255]), {
      filename: 'tam-acrylic.jpg', contentType: 'image/jpeg',
    })
    expect(result.status).toBe(201)
    const { id } = result.body.data
    expect((await approve(id, 450000, supervisor)).status).toBe(403)
    expect((await approve(id, 450000, observer)).status).toBe(403)
    expect((await approve(id)).status).toBe(200)
    const detail = (await api('get', path() + '/' + id, worker)).body.data
    expect(detail.request).toMatchObject({ status: 'APPROVED', quantity: '2.50' })
    expect(detail.request.fileUrl).toMatch(/^https:\/\/signed\.test\/projects\//)
    expect(detail.request).not.toHaveProperty('filePath')
    expect(detail.request).not.toHaveProperty('amount')
    expect(detail.history.find(({ action }) => action === 'APPROVE')).not.toHaveProperty('amount')
    expect((await api('get', path() + '/items', worker)).body.data.items[0]).not.toHaveProperty('amount')
    expect((await api('get', path(), supervisor)).body.data.requests).toEqual([])
    expect((await api('get', path() + '/' + id, supervisor)).status).toBe(404)
  })

  it('chặn khách, người ngoài và hạng mục ngoài hợp đồng, đồng thời kiểm tra từ chối', async () => {
    const other = await createProject()
    const contract = await signed(other.id, 'HD-02')
    const foreignItem = await BoqItem.create({ ...itemFields, contractId: contract.id })
    expect((await send(worker, foreignItem.id)).status).toBe(422)
    expect((await send(observer)).status).toBe(403)
    expect((await send(outsider)).status).toBe(403)
    expect((await api('get', path(), customer)).status).toBe(403)
    const created = await send(supervisor)
    expect(created.status).toBe(201)
    const { id } = created.body.data
    expect((await api('get', path() + '/' + id, outsider)).status).toBe(403)
    expect((await api('post', path() + '/' + id + '/reject', lead).send({ revision: 0, note: '' })).status).toBe(400)
    expect((await api('post', path() + '/' + id + '/reject', lead).send({ revision: 0, note: 'Đã có sẵn tại công trường' })).status).toBe(200)
    expect((await approve(id)).status).toBe(409)
    const detail = (await api('get', path() + '/' + id, supervisor)).body.data
    expect(detail.request.status).toBe('REJECTED')
    expect(detail.history[0].note).toBe('Đã có sẵn tại công trường')
    expect((await api('get', path() + '/items', lead)).body.data.items[0].actualCost).toBe('0')
  })

  it('duyệt và điều chỉnh an toàn khi gửi đồng thời, báo cáo lấy chi phí từ phiếu duyệt', async () => {
    const { id } = (await send()).body.data
    expect((await api('get', '/projects/' + project.id, lead)).body.data.actualCost).toBe('0')
    const approvals = await Promise.all([approve(id), approve(id)])
    expect(approvals.map(({ status }) => status).sort()).toEqual([200, 409])
    const second = (await send(supervisor)).body.data.id
    expect((await approve(second, 100000)).status).toBe(200)
    const cost = path() + '/' + id + '/cost'
    expect((await api('patch', cost, lead).send({ revision: 1, amount: 400000, note: '' })).status).toBe(400)
    const updates = await Promise.all([
      api('patch', cost, lead).send({ revision: 1, amount: 400000, note: 'Điều chỉnh theo hóa đơn' }),
      api('patch', cost, lead).send({ revision: 1, amount: 400000, note: 'Điều chỉnh theo hóa đơn' }),
    ])
    expect(updates.map(({ status }) => status).sort()).toEqual([200, 409])
    const history = (await api('get', path() + '/' + id, lead)).body.data.history
    expect(history[0]).toMatchObject({ action: 'UPDATE_COST', amount: '400000', previousAmount: '450000' })
    const workerHistory = (await api('get', path() + '/' + id, worker)).body.data.history
    expect(workerHistory[0]).not.toHaveProperty('note')
    expect(workerHistory[0]).not.toHaveProperty('previousAmount')
    const edited = await api('patch', '/projects/' + project.id, lead).send({ actualCost: 123 })
    expect(edited.status).toBe(200)
    const itemCosts = await api('get', path() + '/items', lead)
    expect(itemCosts.body.data.items[0]).toMatchObject({ amount: '1200000', actualCost: '500000' })
    expect((await api('get', '/projects/' + project.id, lead)).body.data.actualCost).toBe('500000')
    expect((await api('get', '/projects', lead)).body.data.projects[0].actualCost).toBe('500000')

    const report = (await api('get', '/reports/projects', observer)).body.data.projectMetrics[0]
    expect(report).toMatchObject({ budget: '1000000', actualCost: '500000', variance: '500000' })
    const restrictedReport = (await api('get', '/reports/projects', supervisor)).body.data.projectMetrics[0]
    expect(restrictedReport).not.toHaveProperty('actualCost')
    const activity = '/activity-logs?entityType=MATERIAL_REQUEST'
    expect((await api('get', activity, lead)).body.data.total).toBe(5)
    expect((await api('get', activity, supervisor)).body.data.total).toBe(0)
  })

  it('Trưởng dự án và Admin tự đề xuất, số lượng duyệt khác số đề xuất được lưu vết', async () => {
    const admin = await createUser({ email: 'admin@housef.test', role: 'ADMIN' })
    expect((await send(admin)).status).toBe(201)
    const { id } = (await send(lead)).body.data
    expect((await act('post', id, 'approve', lead, { amount: 300000, quantity: '2', revision: 0 })).status).toBe(200)
    const { request, history } = await detailOf(id)
    expect(request).toMatchObject({ quantity: '2.00', status: 'APPROVED', item: { amount: '1200000', actualCost: '300000' } })
    expect(history[0]).toMatchObject({ quantity: '2.00', previousQuantity: '2.50' })
  })

  it('nhận hàng nhiều lần tới khi đủ, chặn nhận vượt và nhận trùng', async () => {
    const { id } = (await send()).body.data
    expect((await act('post', id, 'receive', worker, { quantity: '1', revision: 0 })).status).toBe(409)
    await approve(id)
    expect((await act('post', id, 'receive', supervisor, { quantity: '1', revision: 1 })).status).toBe(404)
    expect((await act('post', id, 'receive', observer, { quantity: '1', revision: 1 })).status).toBe(403)
    expect((await act('post', id, 'receive', worker, { quantity: '0', revision: 1 })).status).toBe(400)
    expect((await act('post', id, 'receive', worker, { quantity: '2.51', revision: 1 })).status).toBe(422)
    const receipts = await Promise.all([1, 2].map(() => act('post', id, 'receive', worker, { quantity: '1.10', revision: 1 })))
    expect(receipts.map(({ status }) => status).sort()).toEqual([200, 409])
    expect((await detailOf(id, worker)).request).toMatchObject({ status: 'APPROVED', receivedQuantity: '1.10' })
    expect((await act('post', id, 'receive', lead, { quantity: '1.40', revision: 2 })).status).toBe(200)
    const { request, history } = await detailOf(id, worker)
    expect(request).toMatchObject({ status: 'RECEIVED', receivedQuantity: '2.50' })
    expect(history[0]).toMatchObject({ action: 'RECEIVE', receivedQuantity: '2.50', previousReceivedQuantity: '1.10' })
    expect((await act('patch', id, 'cost', lead, { amount: 460000, note: 'Theo hóa đơn', revision: 3 })).status).toBe(200)
    expect((await api('get', '/projects/' + project.id, lead)).body.data.actualCost).toBe('460000')
  })

  it('quản lý sửa số đã nhận và chốt phiếu khi hàng giao thiếu', async () => {
    const { id } = (await send()).body.data
    await approve(id)
    expect((await act('post', id, 'close', lead, { note: 'Hết hàng', revision: 1 })).status).toBe(422)
    await act('post', id, 'receive', worker, { quantity: '2.50', revision: 1 })
    expect((await act('patch', id, 'receipt', worker, { quantity: '2', note: 'Đếm lại', revision: 2 })).status).toBe(403)
    expect((await act('patch', id, 'receipt', lead, { quantity: '2', note: 'Đếm lại', revision: 2 })).status).toBe(200)
    expect((await detailOf(id)).request).toMatchObject({ status: 'APPROVED', receivedQuantity: '2.00' })
    expect((await act('post', id, 'cancel', lead, { note: 'Không cần nữa', revision: 3 })).status).toBe(422)
    expect((await act('post', id, 'close', worker, { note: 'Hết hàng', revision: 3 })).status).toBe(403)
    expect((await act('post', id, 'close', lead, { note: 'Hết hàng', revision: 3 })).status).toBe(200)
    expect((await detailOf(id, worker)).history[0]).toMatchObject({ action: 'CLOSE', note: 'Hết hàng' })
    expect((await detailOf(id)).request).toMatchObject({ status: 'RECEIVED', amount: '450000' })
  })

  it('người đề xuất rút phiếu chờ duyệt, quản lý hủy phiếu đã duyệt và trừ khỏi chi phí', async () => {
    const pending = (await send()).body.data.id
    expect((await act('post', pending, 'cancel', worker, { note: '', revision: 0 })).status).toBe(400)
    expect((await act('post', pending, 'cancel', supervisor, { note: 'Nhầm', revision: 0 })).status).toBe(404)
    expect((await act('post', pending, 'cancel', worker, { note: 'Nhập nhầm', revision: 0 })).status).toBe(200)
    expect((await approve(pending)).status).toBe(409)
    const approved = (await send()).body.data.id
    await approve(approved)
    expect((await act('post', approved, 'cancel', worker, { note: 'Nhầm', revision: 1 })).status).toBe(403)
    expect((await act('post', approved, 'cancel', lead, { note: 'Đã có sẵn', revision: 1 })).status).toBe(200)
    expect((await detailOf(approved)).request).toMatchObject({ status: 'CANCELLED', amount: null })
    expect((await api('get', '/projects/' + project.id, lead)).body.data.actualCost).toBe('0')
  })

  it('báo cho quản lý khi có đề xuất, báo người đề xuất khi có kết quả và không lộ giá', async () => {
    const { id } = (await send()).body.data
    await approve(id)
    await act('patch', id, 'cost', lead, { amount: 400000, note: 'Theo hóa đơn', revision: 1 })
    await act('post', id, 'receive', worker, { quantity: '1', revision: 2 })
    const messagesOf = async (user) => (await Notification.findAll({ where: { userId: user.id }, order: [['id', 'ASC']] }))
      .map(({ message }) => message)
    expect(await messagesOf(lead)).toEqual(['Đề xuất vật tư chờ duyệt: Tấm acrylic', 'Vật tư đã nhận: Tấm acrylic'])
    expect(await messagesOf(worker)).toEqual(['Đề xuất vật tư đã duyệt: Tấm acrylic'])
    expect(await messagesOf(supervisor)).toEqual([])
  })
})

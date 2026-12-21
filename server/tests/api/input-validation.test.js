import request from 'supertest'
import app from '../../src/app.js'
import { truncateAll, createUser, closeDb, tokenFor, createProject, addMember } from '../helpers/db.js'

const api = (method, url, user) =>
  request(app)[method](`/api/v1${url}`).set('Authorization', `Bearer ${tokenFor(user)}`)

// Id sai kiểu hoặc vượt cỡ INTEGER trước đây đi thẳng xuống PostgreSQL và trả 500.
const ID_ROUTES = [
  ['get', '/projects/:id'],
  ['patch', '/projects/:id'],
  ['delete', '/projects/:id'],
  ['patch', '/projects/:id/status'],
  ['post', '/projects/:id/members'],
  ['patch', '/projects/:id/members/:id/role'],
  ['delete', '/projects/:id/members/:id'],
  ['get', '/projects/:id/tasks'],
  ['post', '/projects/:id/tasks'],
  ['get', '/tasks/:id'],
  ['patch', '/tasks/:id'],
  ['patch', '/tasks/:id/status'],
  ['delete', '/tasks/:id'],
  ['get', '/tasks/:id/comments'],
  ['post', '/tasks/:id/comments'],
  ['post', '/tasks/:id/reviews'],
  ['post', '/tasks/:id/evidences'],
  ['post', '/tasks/:id/attachments'],
  ['delete', '/tasks/:id/attachments/:id'],
  ['delete', '/evidences/:id'],
  ['patch', '/users/:id'],
  ['delete', '/users/:id'],
  ['patch', '/notifications/:id/read'],
  ['get', '/reports/burndown/:id'],
]

describe('Dữ liệu đầu vào sai trả 4xx, không trả 500', () => {
  let admin, lead, project, contract

  beforeAll(async () => {
    await truncateAll()
    admin = await createUser({ email: 'admin@housef.vn', role: 'ADMIN' })
    lead = await createUser({ email: 'truong.da@housef.vn', role: 'MANAGER' })
    project = await createProject()
    await addMember(project, lead, 'LEAD')
    contract = (await api('post', `/projects/${project.id}/contract`, lead).send({ code: 'HĐ-2026/099' })).body.data
  })

  afterAll(closeDb)

  it.each(ID_ROUTES.flatMap(([method, path]) => ['abc', '1.5', '99999999999'].map((bad) => [method, path, bad])))(
    '%s %s với id %s trả 400',
    async (method, path, bad) => {
      const res = await api(method, path.replaceAll(':id', bad), admin).send({})
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    },
  )

  it('khối lượng × đơn giá vượt cỡ cột tiền báo 422 và không lưu hạng mục', async () => {
    const tooBig = await api('post', `/contracts/${contract.id}/items`, lead)
      .send({ name: 'Ốp gỗ', unit: 'm²', quantity: '99999', unitPrice: 999999999999 })
    expect(tooBig.status).toBe(422)
    expect(tooBig.body.error.code).toBe('VALUE_OUT_OF_RANGE')

    const view = await api('get', `/projects/${project.id}/contract`, lead)
    expect(view.body.data.contract.items).toEqual([])
  })

  it('ngân sách quá 15 chữ số, ngày không có thật, bình luận không phải chuỗi báo 400', async () => {
    expect((await api('patch', `/projects/${project.id}`, lead).send({ budget: '1000000000000000' })).status).toBe(400)
    expect((await api('patch', `/projects/${project.id}`, lead).send({ budget: 850000000 })).status).toBe(200)
    expect((await api('post', `/projects/${project.id}/tasks`, lead).send({ title: 'Sơn tường', dueDate: '2026-02-31' })).status).toBe(400)

    const task = (await api('post', `/projects/${project.id}/tasks`, lead).send({ title: 'Sơn tường' })).body.data
    expect((await api('post', `/tasks/${task.id}/comments`, lead).send({ content: { text: 'x' } })).status).toBe(400)
  })

  it('số tháng xu hướng KPI ngoài 1–24 báo 400; giá trị hợp lệ vẫn chạy', async () => {
    expect((await api('get', '/reports/kpi/trend?months=abc', admin)).status).toBe(400)
    expect((await api('get', '/reports/kpi/trend?months=6', admin)).status).toBe(200)
  })
})

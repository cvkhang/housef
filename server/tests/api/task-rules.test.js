import { jest } from '@jest/globals'

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  supabase: {
    storage: {
      from: () => ({
        upload: async () => ({ error: null }),
        remove: async () => ({ error: null }),
        createSignedUrls: async (paths) => ({
          data: paths.map((p) => ({ path: p, signedUrl: `https://signed.test/${p}`, error: null })),
          error: null,
        }),
      }),
    },
  },
}))

const { default: request } = await import('supertest')
const { default: app } = await import('../../src/app.js')
const { Customer, Task, TaskEvidence } = await import('../../src/models/index.js')
const { truncateAll, createUser, closeDb, tokenFor, createProject, addMember, createTask } = await import('../helpers/db.js')

const api = (method, url, user) =>
  request(app)[method](`/api/v1${url}`).set('Authorization', `Bearer ${tokenFor(user)}`)

const PNG = Buffer.from('89504e470d0a1a0a', 'hex')

describe('Quy tắc công việc: trạng thái, minh chứng, người được giao', () => {
  let lead, worker, outsider, account, project

  beforeEach(async () => {
    await truncateAll()
    lead = await createUser({ email: 'truong.da@housef.vn', role: 'MANAGER' })
    worker = await createUser({ email: 'tho@housef.vn' })
    outsider = await createUser({ email: 'tho.du.an.khac@housef.vn' })
    const customer = await Customer.create({ name: 'Anh Tuấn' })
    account = await createUser({ email: 'tuan@gmail.com', role: 'CUSTOMER', department: null, customerId: customer.id })
    project = await createProject({ customerId: customer.id })
    await addMember(project, lead, 'LEAD')
    await addMember(project, worker, 'WORKER')
  })

  afterAll(closeDb)

  it.each(['DONE', 'CANCELLED'])('thợ không tự mở lại việc %s; Trưởng dự án thì được', async (status) => {
    const task = await createTask(project, { status, assigneeId: worker.id })

    const byWorker = await api('patch', `/tasks/${task.id}/status`, worker).send({ status: 'IN_PROGRESS' })
    expect(byWorker.status).toBe(409)
    expect(byWorker.body.error.code).toBe('TASK_CLOSED')
    expect((await task.reload()).status).toBe(status)

    const byLead = await api('patch', `/tasks/${task.id}/status`, lead).send({ status: 'IN_PROGRESS' })
    expect(byLead.status).toBe(200)
  })

  it('thợ vẫn bắt đầu và rút lại việc đang chờ duyệt như cũ', async () => {
    const task = await createTask(project, { assigneeId: worker.id })
    expect((await api('patch', `/tasks/${task.id}/status`, worker).send({ status: 'IN_PROGRESS' })).status).toBe(200)
    await TaskEvidence.create({
      taskId: task.id, filePath: `tasks/${task.id}/a.png`, fileType: 'image/png', fileName: 'a.png', fileSize: 8, uploadedBy: worker.id,
    })
    expect((await api('patch', `/tasks/${task.id}/status`, worker).send({ status: 'PENDING_REVIEW' })).status).toBe(200)
    expect((await api('patch', `/tasks/${task.id}/status`, worker).send({ status: 'IN_PROGRESS' })).status).toBe(200)
  })

  it('không tải thêm minh chứng vào việc đã duyệt, nên ảnh chưa duyệt không lọt lên cổng khách', async () => {
    const task = await createTask(project, { status: 'DONE', assigneeId: worker.id, completedAt: new Date() })
    await TaskEvidence.create({
      taskId: task.id, filePath: `tasks/${task.id}/da-duyet.png`, fileType: 'image/png', fileName: 'da-duyet.png', fileSize: 8, uploadedBy: worker.id,
    })

    const upload = await api('post', `/tasks/${task.id}/evidences`, worker).attach('files', PNG, { filename: 'moi.png', contentType: 'image/png' })
    expect(upload.status).toBe(409)
    expect(upload.body.error.code).toBe('TASK_CLOSED')

    const photos = await api('get', `/portal/projects/${project.id}/photos`, account)
    expect(photos.body.data.photos.map((p) => p.fileName)).toEqual(['da-duyet.png'])
  })

  it('chỉ giao việc cho thành viên dự án; người ngoài không thấy việc trong danh sách của mình', async () => {
    const created = await api('post', `/projects/${project.id}/tasks`, lead).send({ title: 'Lắp tủ bếp', assigneeId: outsider.id })
    expect(created.status).toBe(422)
    expect(created.body.error.code).toBe('ASSIGNEE_NOT_IN_PROJECT')

    const missing = await api('post', `/projects/${project.id}/tasks`, lead).send({ title: 'Lắp tủ bếp', assigneeId: 999999 })
    expect(missing.status).toBe(422)

    const task = await createTask(project, { assigneeId: worker.id })
    const moved = await api('patch', `/tasks/${task.id}`, lead).send({ assigneeId: outsider.id })
    expect(moved.status).toBe(422)
    expect((await task.reload()).assigneeId).toBe(worker.id)

    expect((await api('patch', `/tasks/${task.id}`, lead).send({ assigneeId: null })).status).toBe(200)
    expect((await api('post', `/projects/${project.id}/tasks`, lead).send({ title: 'Sơn tường', assigneeId: worker.id })).status).toBe(201)

    const mine = await api('get', '/tasks', outsider)
    expect(mine.body.data.tasks).toEqual([])
    expect(await Task.count({ where: { assigneeId: outsider.id } })).toBe(0)
  })
})

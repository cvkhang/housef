// Dựng lại dữ liệu demo: bốn dự án nội thất ở bốn giai đoạn khác nhau.
//
//   yarn demo --yes                                   dựng vào CSDL cục bộ, ngày demo là hôm nay
//   yarn demo --yes --ngay 2027-01-20                 chọn ngày demo (hôm nay hoặc ngày mai)
//   yarn demo --yes --allow-protected --backup <dir>  dựng vào CSDL demo trên Supabase
//
// XÓA toàn bộ dữ liệu ứng dụng đang có, chỉ giữ tài khoản quản trị (ADMIN). Mọi mốc thời gian tính
// lùi hoặc tiến từ ngày demo, nên chạy lại sát giờ thì lịch, hạn và công nợ vẫn đúng với câu chuyện.
// Kịch bản nói và thao tác: docs/datn/kich-ban-demo.md.
import fs from 'fs'
import path from 'path'
import { randomBytes } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import { createClient } from './db.js'
import { DEMO_ACCOUNTS } from '../../client/src/features/auth/demo-accounts.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Trường `email` trùng với danh sách tài khoản dùng thử thì đăng nhập được; người còn lại chỉ để có tên trong dự án.
const PEOPLE = {
  director: { fullName: 'Trần Quốc Việt', position: 'Giám đốc', role: 'BOD', email: 'giam-doc@demo.housef.test' },
  long: { fullName: 'Phạm Đức Long', position: 'Trưởng dự án', role: 'MANAGER', department: 'CONSTRUCTION', email: 'truong-du-an@demo.housef.test' },
  hanh: { fullName: 'Vũ Thị Hạnh', position: 'Giám sát công trình', role: 'STAFF', department: 'CONSTRUCTION', email: 'pho-du-an@demo.housef.test' },
  binh: { fullName: 'Nguyễn Văn Bình', position: 'Thợ mộc', role: 'STAFF', department: 'CONSTRUCTION', email: 'tho@demo.housef.test' },
  chau: { fullName: 'Đỗ Minh Châu', position: 'Thiết kế nội thất', role: 'STAFF', department: 'DESIGN', email: 'thiet-ke@demo.housef.test' },
  tung: { fullName: 'Ngô Thanh Tùng', position: 'Trưởng dự án', role: 'MANAGER', department: 'CONSTRUCTION', email: 'tung.ngo@demo.housef.test' },
  kien: { fullName: 'Trần Văn Kiên', position: 'Thợ điện', role: 'STAFF', department: 'TECHNICAL', email: 'kien.tran@demo.housef.test' },
  hai: { fullName: 'Lê Quang Hải', position: 'Thợ trần, sơn', role: 'STAFF', department: 'CONSTRUCTION', email: 'hai.le@demo.housef.test' },
}

const CUSTOMERS = {
  maiAnh: { name: 'Nguyễn Thị Mai Anh', phone: '0900 000 101', email: 'khach@demo.housef.test', address: 'Căn 1508, chung cư Hồng Hà, Long Biên, Hà Nội' },
  phuc: { name: 'Trần Hữu Phúc', phone: '0900 000 102', email: 'khach-bao-hanh@demo.housef.test', address: 'Căn 0906, chung cư Mai Lâm, Đông Anh, Hà Nội' },
  lan: { name: 'Nguyễn Thị Lan', phone: '0900 000 103', address: 'Căn 2104, chung cư Hồng Hà, Long Biên, Hà Nội', notes: 'Khách lớn tuổi, không dùng cổng khách hàng, trao đổi qua điện thoại và gặp trực tiếp' },
  gocPho: { name: 'Công ty TNHH Góc Phố', phone: '0900 000 104', address: 'Quận Ba Đình, Hà Nội', notes: 'Người liên hệ: chị Hương, quản lý vận hành' },
}

const backup = async (client, dir) => {
  const target = path.join(dir, `housef-${new Date().toISOString().replace(/[:.]/g, '-')}`)
  fs.mkdirSync(target, { recursive: true })
  const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename")
  for (const { tablename } of rows) {
    const { rows: [{ data, n }] } = await client.query(
      `SELECT COALESCE(json_agg(t), '[]')::text AS data, COUNT(*)::int AS n FROM "${tablename}" t`)
    fs.writeFileSync(path.join(target, `${tablename}.json`), data)
    console.log(`  sao lưu ${tablename}: ${n} dòng`)
  }
  console.log(`Đã sao lưu vào ${target}`)
}

// Xóa dữ liệu, đưa id về 1 để đường dẫn trong kịch bản luôn đúng (/projects/1 là căn 1508).
const wipe = async (client) => {
  const { rows } = await client.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migrations'")
  await client.query('BEGIN')
  await client.query("CREATE TEMP TABLE kept_admins ON COMMIT DROP AS SELECT * FROM users WHERE role = 'ADMIN' AND deleted_at IS NULL")
  await client.query(`TRUNCATE ${rows.map(({ tablename }) => `"${tablename}"`).join(', ')} RESTART IDENTITY CASCADE`)
  await client.query('INSERT INTO users SELECT * FROM kept_admins')
  await client.query("SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT COALESCE(MAX(id), 0) + 1 FROM users), false)")
  await client.query('COMMIT')
}

const passwordFor = (email) =>
  DEMO_ACCOUNTS.find((account) => account.email === email)?.password ?? randomBytes(24).toString('base64url')

const createPeople = async ({ User, Customer }) => {
  const staff = {}
  for (const [key, person] of Object.entries(PEOPLE)) {
    const user = await User.create({ ...person, branch: 'NORTH', password: await bcrypt.hash(passwordFor(person.email), 10) })
    staff[key] = { userId: user.id, role: user.role, department: user.department, branch: user.branch }
  }
  const customers = {}
  for (const [key, fields] of Object.entries(CUSTOMERS)) {
    const customer = await Customer.create(fields)
    customers[key] = { id: customer.id }
    if (!fields.email) continue
    const account = await User.create({
      fullName: fields.name, email: fields.email, phone: fields.phone, role: 'CUSTOMER', customerId: customer.id,
      password: await bcrypt.hash(passwordFor(fields.email), 10),
    })
    customers[key].user = { userId: account.id, role: 'CUSTOMER', customerId: customer.id }
  }
  return { staff, customers }
}

const parseArgs = (args) => {
  const valueOf = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
  const today = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format()
  const tomorrow = new Date(Date.parse(today) + 86400000).toISOString().slice(0, 10)
  const demoDay = valueOf('--ngay') ?? today
  // Khoản thu không được ghi ở tương lai, nên không dựng trước nhiều ngày được.
  if (![today, tomorrow].includes(demoDay)) throw new Error(`Ngày demo phải là ${today} hoặc ${tomorrow}`)
  return { demoDay, yes: args.includes('--yes'), allowProtected: args.includes('--allow-protected'), backupDir: valueOf('--backup') }
}

const assertTarget = (url, { yes, allowProtected, backupDir }) => {
  if (!yes) throw new Error('Lệnh này xóa toàn bộ dữ liệu ứng dụng. Chạy lại với: yarn demo --yes')
  const refs = (process.env.PROTECTED_DB_REFS || '').split(',').map((s) => s.trim()).filter(Boolean)
  const shared = url.includes('supabase.') || refs.some((ref) => url.includes(ref))
  if (shared && !(allowProtected && backupDir)) {
    throw new Error('DATABASE_URL trỏ vào CSDL dùng chung. Cần cả --allow-protected và --backup <thư mục>')
  }
}

// Dựng dữ liệu phải tải vài chục ảnh lên Storage: một lần đứt mạng không được làm hỏng cả lượt.
// Lần thử lại cho phép ghi đè, vì lần trước có thể đã lưu xong tệp rồi mới mất kết nối.
const retryStorageRequests = () => {
  const send = globalThis.fetch
  globalThis.fetch = async (url, options = {}) => {
    for (let attempt = 1; ; attempt += 1) {
      const headers = new Headers(options.headers)
      if (attempt > 1) headers.set('x-upsert', 'true')
      try {
        return await send(url, { ...options, headers })
      } catch (err) {
        if (attempt === 6) throw err
        console.log(`  mất kết nối Storage, thử lại lần ${attempt}`)
        await setTimeout(attempt * 2000)
      }
    }
  }
}

const main = async () => {
  dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true })
  const options = parseArgs(process.argv.slice(2))
  assertTarget(process.env.DATABASE_URL || '', options)

  retryStorageRequests()
  // Nạp sau dotenv vì cấu hình CSDL và Storage đọc biến môi trường ngay khi import.
  const { sequelize, User, Customer } = await import('../src/models/index.js')
  sequelize.options.logging = false
  const stage = await import('./demo-stage.js')
  const { buildProjects } = await import('./demo-projects.js')

  const client = createClient()
  await client.connect()
  try {
    if (options.backupDir) await backup(client, options.backupDir)
    await wipe(client)
    stage.startClock(options.demoDay)
    stage.at(-200)
    const { staff, customers } = await createPeople({ User, Customer })
    await buildProjects(staff, customers)
    // Hai mốc này do CSDL tự điền giờ thật, không theo đồng hồ của câu chuyện.
    await client.query("UPDATE contracts SET signed_at = (signed_date + TIME '10:00') AT TIME ZONE 'Asia/Ho_Chi_Minh' WHERE signed_at IS NOT NULL")
    await client.query('UPDATE notifications SET is_read = TRUE WHERE created_at < $1', [`${stage.day(0)}T00:00:00+07:00`])
  } finally {
    stage.stopClock()
    await client.end()
    await sequelize.close()
  }
  console.log(`Đã dựng dữ liệu cho buổi demo ngày ${options.demoDay}. Căn 1508 là /projects/1, căn 0906 là /projects/2, căn 2104 là /projects/3, quán Góc Phố là /projects/4.`)
}

main().catch((err) => {
  console.error(`Lỗi: ${err.message}`)
  process.exit(1)
})

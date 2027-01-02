// Kho tệp giả cho máy cục bộ, thay Supabase Storage khi thử với CSDL cục bộ: yarn storage:local
// Trong server/.env đặt SUPABASE_URL=http://localhost:54321 và SUPABASE_SERVICE_ROLE_KEY=local.
// Chỉ có ba thao tác ứng dụng dùng (tải lên, ký URL, xóa); tệp nằm trong bộ nhớ, tắt là mất.
import http from 'http'

const PORT = 54321
const files = new Map()

const readBody = async (req) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks)
}

// Supabase gửi tệp dạng nhị phân thẳng khi nội dung là Buffer, nên không cần tách multipart.
const handle = async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const [, kind, rest] = url.pathname.match(/^\/storage\/v1\/object\/(?:(sign)\/)?(.+)$/) ?? []
  if (!rest) return res.writeHead(404).end()
  const key = decodeURIComponent(rest)
  const json = (body) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body))

  if (req.method === 'POST' && kind === 'sign') {
    const { paths } = JSON.parse(await readBody(req))
    return json(paths.map((path) => files.has(`${key}/${path}`)
      ? { path, signedURL: `/object/sign/${key}/${path}?token=local`, error: null }
      : { path, signedURL: null, error: 'Not found' }))
  }
  if (req.method === 'POST') {
    files.set(key, { type: req.headers['content-type'], body: await readBody(req) })
    return json({ Key: key, Id: key })
  }
  if (req.method === 'DELETE') {
    const { prefixes } = JSON.parse(await readBody(req))
    for (const prefix of prefixes) files.delete(`${key}/${prefix}`)
    return json([])
  }
  const stored = files.get(key)
  return stored ? res.writeHead(200, { 'content-type': stored.type }).end(stored.body) : res.writeHead(404).end()
}

http.createServer((req, res) => handle(req, res).catch((err) => {
  console.error(err.message)
  res.writeHead(500).end()
})).listen(PORT, '127.0.0.1', () => console.log(`Kho tệp cục bộ: http://localhost:${PORT}`))

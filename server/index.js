// ============================================================
// 自建 Node 后端服务
// - /api/cities：GET/POST/DELETE，JSON 文件持久化「我的城市」
// - /api/weather/*：代理和风天气接口，并做内存 TTL 缓存
// ============================================================
import express from 'express'
import cors from 'cors'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const PORT = process.env.PORT || 3001
const API_KEY = process.env.WEATHER_API_KEY || 'e10a1928afeb44519222e137466b2998'
const QWEATHER_HOST = process.env.QWEATHER_HOST || 'https://nb6heyw5ag.re.qweatherapi.com'
const DATA_FILE = path.join(__dirname, 'data', 'cities.json')

const app = express()
app.use(cors())
app.use(express.json())

// ------------------------------------------------------------
// 城市列表持久化：读 / 写 JSON 文件
// ------------------------------------------------------------
async function readCities() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8')
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list : []
  } catch (e) {
    if (e.code === 'ENOENT') return []
    console.error('读取城市文件失败:', e)
    return []
  }
}

async function writeCities(list) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })
  await fs.writeFile(DATA_FILE, JSON.stringify(list, null, 2), 'utf-8')
}

// ------------------------------------------------------------
// /api/cities
// ------------------------------------------------------------
app.get('/api/cities', async (_req, res) => {
  const list = await readCities()
  res.json({ code: 0, data: list })
})

app.post('/api/cities', async (req, res) => {
  const { id, name, adm, country } = req.body || {}
  if (!id || !name) {
    return res.status(400).json({ code: 400, message: 'id 和 name 必填' })
  }
  const list = await readCities()
  if (list.some((c) => c.id === id)) {
    return res.status(409).json({ code: 409, message: '城市已存在', data: list })
  }
  list.push({ id, name, adm: adm || '', country: country || '' })
  await writeCities(list)
  res.json({ code: 0, data: list })
})

app.delete('/api/cities/:id', async (req, res) => {
  const list = await readCities()
  const next = list.filter((c) => c.id !== req.params.id)
  await writeCities(next)
  res.json({ code: 0, data: next })
})

// 整表替换：用于前端拖拽排序后整体同步
app.put('/api/cities', async (req, res) => {
  const next = Array.isArray(req.body?.list) ? req.body.list : null
  if (!next) {
    return res.status(400).json({ code: 400, message: '需要 { list: [...] }' })
  }
  await writeCities(next)
  res.json({ code: 0, data: next })
})

// ------------------------------------------------------------
// /api/weather/*：和风天气代理 + 内存 TTL 缓存
// 缓存策略：实时 5 分钟，预报 30 分钟，城市搜索 1 天
// ------------------------------------------------------------
const cache = new Map() // key -> { expire, data }
const TTL = {
  now: 5 * 60 * 1000,
  '24h': 30 * 60 * 1000,
  '7d': 30 * 60 * 1000,
  air: 10 * 60 * 1000,
  lookup: 24 * 60 * 60 * 1000
}

function ttlFor(qwPath) {
  if (qwPath.includes('/city/lookup')) return TTL.lookup
  if (qwPath.endsWith('/weather/now')) return TTL.now
  if (qwPath.endsWith('/weather/24h')) return TTL['24h']
  if (qwPath.endsWith('/weather/7d')) return TTL['7d']
  if (qwPath.endsWith('/air/now')) return TTL.air
  return 5 * 60 * 1000
}

async function proxyQWeather(qwPath, query) {
  const url = new URL(QWEATHER_HOST + qwPath)
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }
  const cacheKey = url.toString()
  const hit = cache.get(cacheKey)
  if (hit && hit.expire > Date.now()) {
    return { ...hit.data, _cache: 'HIT' }
  }
  const resp = await fetch(url, { headers: { 'X-QW-Api-Key': API_KEY } })
  const status = resp.status
  let body
  try {
    body = await resp.json()
  } catch {
    body = { code: String(status), message: '响应不是 JSON' }
  }
  if (status >= 200 && status < 300 && body.code === '200') {
    cache.set(cacheKey, { expire: Date.now() + ttlFor(qwPath), data: body })
  }
  return { ...body, _cache: 'MISS', _httpStatus: status }
}

// 通用代理入口：/api/weather/<和风原始 path>
// 例：/api/weather/geo/v2/city/lookup?location=beijing
app.get('/api/weather/*splat', async (req, res) => {
  const splat = req.params.splat
  const qwPath = '/' + (Array.isArray(splat) ? splat.join('/') : splat || '')
  try {
    const data = await proxyQWeather(qwPath, req.query)
    const status = data._httpStatus && data._httpStatus >= 400 ? data._httpStatus : 200
    res.status(status).json(data)
  } catch (e) {
    console.error('和风代理失败:', qwPath, e)
    res.status(502).json({ code: '502', message: '上游服务不可用' })
  }
})

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, cacheSize: cache.size, uptime: process.uptime() })
})

app.listen(PORT, () => {
  console.log(`✅ Weather API server listening on http://localhost:${PORT}`)
})

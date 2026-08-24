import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import Database from 'better-sqlite3'
import { rankArticles } from './src/lib/ranking'
import handler from './dist/server/server.js'

let db: Database.Database
function getDb(): Database.Database {
  if (!db) {
    const dbPath = process.env.DATABASE_PATH || './data/syndicus.db'
    db = new Database(dbPath, { readonly: true, fileMustExist: true })
    db.pragma('busy_timeout = 3000')
  }
  return db
}

function formatAge(dateStr: string): string {
  const ageMs = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(ageMs / 60000)
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

const TOP_SNAPSHOT_SIZE = 50
let topSnapshot: any[] = []

function refreshTopSnapshot() {
  try {
    const rows = getDb().prepare(`
      SELECT a.*, f.title as feed_title, f.favicon_url
      FROM articles a
      JOIN feeds f ON a.feed_id = f.id
      WHERE a.is_dismissed = 0
      ORDER BY a.is_read ASC, a.ai_score DESC, a.published DESC
    `).all() as any[]

    topSnapshot = rankArticles(rows, { limit: TOP_SNAPSHOT_SIZE }).map(a => ({
      id: a.id,
      title: (a.title || '').trim(),
      url: a.url,
      feed_title: (a.feed_title || '').trim() || 'Unknown Feed',
      published: a.published,
      ai_score: a.ai_score,
      content_snippet: a.content_snippet,
      favicon_url: a.favicon_url,
      image_url: a.image_url || null,
      score: a.ai_score != null ? Math.round(a.ai_score * 100) : null,
      is_read: !!a.is_read,
      age: formatAge(a.published || a.fetched_at),
    }))
  } catch (err) {
    console.error('[/api/top] Snapshot update failed:', err)
  }
}

refreshTopSnapshot()
setInterval(refreshTopSnapshot, 30_000)

function apiTopResponse(url: URL): Response {
  try {
    const limit = Math.min(TOP_SNAPSHOT_SIZE, Math.max(1, parseInt(url.searchParams.get('limit') || '15', 10) || 15))
    return new Response(JSON.stringify({ articles: topSnapshot.slice(0, limit) }), {
      headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=60' },
    })
  } catch (err) {
    console.error('[/api/top] Error:', err)
    return new Response(JSON.stringify({ error: String(err), articles: [] }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }
}

const port = process.env.PORT || 3000

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`)

  if (url.pathname === '/api/top') {
    const response = apiTopResponse(url)
    res.statusCode = response.status
    for (const [key, value] of response.headers) {
      res.setHeader(key, value)
    }
    res.end(await response.text())
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    const assetFile = url.pathname.replace(/^\/assets\//, '')
    const filePath = `./dist/client/assets/${assetFile}`
    if (existsSync(filePath)) {
      const content = await readFile(filePath)
      const ext = assetFile.split('.').pop()
      const types: Record<string, string> = {
        js: 'application/javascript',
        css: 'text/css',
        png: 'image/png',
        jpg: 'image/jpeg',
        svg: 'image/svg+xml',
      }
      res.setHeader('content-type', types[ext!] || 'application/octet-stream')
      res.end(content)
      return
    }
    res.statusCode = 404
    res.end('Not found')
    return
  }

  if (url.pathname === '/hero.png') {
    const heroPath = './dist/client/hero.png'
    if (existsSync(heroPath)) {
      const content = await readFile(heroPath)
      res.setHeader('content-type', 'image/png')
      res.end(content)
      return
    }
  }

  const options: RequestInit = {
    method: req.method ?? 'GET',
    headers: new Headers(req.headers as Record<string, string>),
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    options.body = req
    options.duplex = 'half'
  }

  const request = new Request(url.href, options)

  try {
    const response = await handler.fetch(request)
    res.statusCode = response.status
    for (const [key, value] of response.headers) {
      res.setHeader(key, value)
    }
    const body = await response.text()
    res.end(body)
  } catch (err) {
    res.statusCode = 500
    res.setHeader('content-type', 'text/plain')
    res.end(String(err))
  }
})

server.listen(port, () => {
  console.log(`Server running at http://127.0.0.1:${port}`)
})
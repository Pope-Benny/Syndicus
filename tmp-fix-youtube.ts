import { fetchFeed } from './src/lib/rss'
import { getDb } from './src/lib/db'

const db = getDb()
const ytFeeds = db.prepare("SELECT id, url, title FROM feeds WHERE url LIKE '%openrss.org/feed/www.youtube.com%'").all() as { id: number; url: string; title: string }[]

for (const feed of ytFeeds) {
  try {
    const result = await fetchFeed(feed.url)
    const badTitle = !result.title || result.title.includes('youtube.com')
    if (!badTitle && result.title !== feed.title) {
      db.prepare('UPDATE feeds SET title = ? WHERE id = ?').run(result.title, feed.id)
    }
    console.log(`${badTitle ? 'STILL-COLD' : 'ok'} | ${feed.title.slice(0, 40).padEnd(42)} | items: ${String(result.articles.length).padEnd(3)} | title: ${result.title}`)
  } catch (err) {
    console.log(`ERROR     | ${feed.title.slice(0, 40)} | ${err instanceof Error ? err.message : err}`)
  }
}

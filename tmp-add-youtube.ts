import { fetchFeed } from './src/lib/rss'
import { getDb } from './src/lib/db'

const channels = [
  ['UCXuqSBlHAE6Xw-yeJA0Tunw', 'Linus Tech Tips'],
  ['UCsBjURrPoezykLs9EqgamOA', 'Fireship'],
  ['UCHnyfMqiRRG1u-2MsSQLbXA', 'Veritasium'],
  ['UC3tNpTOHsTnkmbwztCs30sA', 'Northernlion'],
  ['UC_O58Rr2DOskJvs9bArpLkQ', 'Librarian'],
  ['UCe0DNp0mKMqrYVaTundyr9w', 'VaatiVidya'],
  ['UCSpFnDQr88xCZ80N-X7t0nQ', 'Corridor Digital'],
  ['UCQG40havu4kNpB4pxUDQhYQ', 'Acerola'],
  ['UCsaGKqPZnGp_7N80hcHySGQ', 'Tasting History'],
  ['UC8ENHE5xdFSwx71u3fDH5Xw', 'ThePrimeagen'],
  ['UCSPLhwvj0gBufjDRzSQb3GQ', 'BobbyBroccoli'],
  ['UCmtyQOKKmrMVaKuRXz02jbQ', 'Sebastian Lague'],
  ['UC2C_jShtL725hvbm1arSV9w', 'CGP Grey'],
  ['UCsXVk37bltHxD1rDPwtNM8Q', 'Kurzgesagt'],
  ['UCFKDEp9si4RmHFWJW1vYsMA', 'EthosLab'],
]

const db = getDb()
let added = 0

for (const [id, fallbackName] of channels) {
  const url = `https://openrss.org/feed/www.youtube.com/channel/${id}/videos`
  const existing = db.prepare('SELECT id FROM feeds WHERE url = ?').get(url)
  if (existing) {
    console.log(`SKIP (already exists): ${fallbackName}`)
    continue
  }
  try {
    const result = await fetchFeed(url)
    const title = result.title || fallbackName
    db.prepare('INSERT INTO feeds (url, title) VALUES (?, ?)').run(url, title)
    console.log(`ADDED: ${title} (${result.articles.length} items in feed)`)
    added++
  } catch (err) {
    console.error(`FAILED: ${fallbackName}: ${err instanceof Error ? err.message : err}`)
  }
}

console.log(`\nDone. ${added} feeds added.`)

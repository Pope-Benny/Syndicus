import { getDb } from './src/lib/db'

const names: Record<string, string> = {
  'UCXuqSBlHAE6Xw-yeJA0Tunw': 'Linus Tech Tips',
  'UCsBjURrPoezykLs9EqgamOA': 'Fireship',
  'UCHnyfMqiRRG1u-2MsSQLbXA': 'Veritasium',
  'UC3tNpTOHsTnkmbwztCs30sA': 'Northernlion',
  'UC_O58Rr2DOskJvs9bArpLkQ': 'Librarian',
  'UCe0DNp0mKMqrYVaTundyr9w': 'VaatiVidya',
  'UCSpFnDQr88xCZ80N-X7t0nQ': 'Corridor Digital',
  'UCQG40havu4kNpB4pxUDQhYQ': 'Acerola',
  'UCsaGKqPZnGp_7N80hcHySGQ': 'Tasting History',
  'UC8ENHE5xdFSwx71u3fDH5Xw': 'ThePrimeagen',
  'UCSPLhwvj0gBufjDRzSQb3GQ': 'BobbyBroccoli',
  'UCmtyQOKKmrMVaKuRXz02jbQ': 'Sebastian Lague',
  'UC2C_jShtL725hvbm1arSV9w': 'CGP Grey',
  'UCsXVk37bltHxD1rDPwtNM8Q': 'Kurzgesagt – In a Nutshell',
  'UCFKDEp9si4RmHFWJW1vYsMA': 'EthosLab',
}

const db = getDb()
const ytFeeds = db.prepare("SELECT id, url, title FROM feeds WHERE url LIKE '%youtube.com/channel%'").all() as { id: number; url: string; title: string }[]

for (const feed of ytFeeds) {
  const idMatch = feed.url.match(/channel\/(UC[\w-]+)/)
  if (!idMatch) continue
  const channelId = idMatch[1]
  const nativeUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
  const title = names[channelId] || feed.title

  const dup = db.prepare('SELECT id FROM feeds WHERE url = ? AND id != ?').get(nativeUrl, feed.id)
  if (dup) {
    db.prepare('DELETE FROM feeds WHERE id = ?').run(feed.id)
    console.log(`removed duplicate row ${feed.id} for ${title}`)
    continue
  }

  db.prepare('UPDATE feeds SET url = ?, title = ? WHERE id = ?').run(nativeUrl, title, feed.id)
  console.log(`updated: ${title}`)
}

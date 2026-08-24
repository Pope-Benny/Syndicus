import { fetchFeed } from './src/lib/rss'
const r = await fetchFeed('https://www.youtube.com/feeds/videos.xml?channel_id=UCsBjURrPoezykLs9EqgamOA')
console.log('feed title:', r.title)
console.log('items:', r.articles.length)
for (const a of r.articles.slice(0, 3)) {
  console.log(JSON.stringify({ url: a.url.slice(0, 60), title: a.title.slice(0, 50), published: a.published, img: a.image_url ? a.image_url.slice(0, 60) : null }))
}

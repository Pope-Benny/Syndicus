import { fetchAllFeeds } from './src/lib/rss'
import { scoreAllArticles } from './src/lib/ai'

const result = await fetchAllFeeds()
console.log('fetched:', result.added, 'skipped:', result.skipped, 'errors:', result.errors.length)
if (result.errors.length) console.log(result.errors)

const scored = await scoreAllArticles()
console.log('scored:', scored)

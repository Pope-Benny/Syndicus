export type RankableArticle = {
  published?: string | null
  fetched_at: string
  ai_score?: number | null
  is_read?: number | null
}

export type RankOptions = {
  limit?: number
  offset?: number
  oldestDays?: number
}

export function rankArticles<T extends RankableArticle>(articles: T[], options: RankOptions = {}): T[] {
  const limit = options.limit || 100
  const offset = options.offset || 0
  const oldestDays = options.oldestDays || 10

  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - oldestDays)
  const cutoffTime = cutoffDate.getTime()

  const filtered = articles.filter(a => {
    const pubDate = a.published ? new Date(a.published).getTime() : null
    const fetchDate = new Date(a.fetched_at).getTime()
    const articleTime = pubDate || fetchDate
    return articleTime >= cutoffTime
  })

  const now = Date.now()
  const twelveHrMs = 12 * 60 * 60 * 1000

  return filtered.slice(offset, offset + limit).sort((a, b) => {
    const readA = a.is_read ?? 0
    const readB = b.is_read ?? 0
    if (readA !== readB) return readA - readB

    const ageA = now - new Date(a.published || a.fetched_at).getTime()
    const ageB = now - new Date(b.published || b.fetched_at).getTime()
    const bucketA = Math.min(4, Math.floor(ageA / twelveHrMs))
    const bucketB = Math.min(4, Math.floor(ageB / twelveHrMs))
    const recencyA = Math.max(0, 1 - bucketA * 0.25)
    const recencyB = Math.max(0, 1 - bucketB * 0.25)

    const compositeA = ((a.ai_score || 0) * 0.6) + (recencyA * 0.4)
    const compositeB = ((b.ai_score || 0) * 0.6) + (recencyB * 0.4)

    return compositeB - compositeA
  })
}

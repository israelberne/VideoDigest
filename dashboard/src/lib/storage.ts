import type { DailySummary, PlaySession, Bookmark, UserPreferences, WeeklyReport, MonthlyReport } from '@shared/types'

function isChromeStorageAvailable(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage?.local
}

export async function getDailySummary(date: string): Promise<DailySummary | null> {
  if (!isChromeStorageAvailable()) return null
  const key = `dailySummary:${date}`
  const result = await chrome.storage.local.get(key)
  const summary = (result[key] as DailySummary) || null
  if (summary) return summary

  // Fallback: compute from playSessions if dailySummary hasn't been generated yet
  const sessionKey = `playSessions:${date}`
  const sessionResult = await chrome.storage.local.get(sessionKey)
  const sessions: PlaySession[] = (sessionResult[sessionKey] as PlaySession[]) || []
  if (sessions.length === 0) return null

  const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0)
  const platformBreakdown: Record<string, number> = {}
  const categoryBreakdown: Record<string, number> = {}
  for (const s of sessions) {
    platformBreakdown[s.platform] = (platformBreakdown[s.platform] || 0) + s.duration
    categoryBreakdown[s.category] = (categoryBreakdown[s.category] || 0) + s.duration
  }
  const videoCount = new Set(sessions.map(s => s.videoId)).size
  return {
    date,
    totalDuration,
    platformBreakdown,
    categoryBreakdown,
    sessionCount: videoCount,
  }
}

function localDate(d?: Date): string {
  const date = d || new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export async function getPlaySessions(date: string): Promise<PlaySession[]> {
  if (!isChromeStorageAvailable()) return []
  const key = `playSessions:${date}`
  const result = await chrome.storage.local.get(key)
  return (result[key] as PlaySession[]) || []
}

export async function getDailySummaries(days: number): Promise<DailySummary[]> {
  const summaries: DailySummary[] = []
  const now = new Date()
  for (let i = 0; i < days; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const dateStr = localDate(d)
    const summary = await getDailySummary(dateStr)
    if (summary) summaries.push(summary)
  }
  return summaries
}

export async function getBookmarks(): Promise<Bookmark[]> {
  if (!isChromeStorageAvailable()) return []
  const result = await chrome.storage.local.get('bookmarks')
  return (result.bookmarks as Bookmark[]) || []
}

export async function removeBookmark(platform: string, videoId: string): Promise<void> {
  if (!isChromeStorageAvailable()) return
  const result = await chrome.storage.local.get('bookmarks')
  const bookmarks: Bookmark[] = (result.bookmarks as Bookmark[]) || []
  const filtered = bookmarks.filter(
    (b) => !(b.platform === platform && b.videoId === videoId),
  )
  await chrome.storage.local.set({ bookmarks: filtered })
}

export async function getWeeklyReport(date: string): Promise<WeeklyReport | null> {
  if (!isChromeStorageAvailable()) return null
  const key = `reports:week:${date}`
  const result = await chrome.storage.local.get(key)
  return (result[key] as WeeklyReport) || null
}

export async function getMonthlyReport(date: string): Promise<MonthlyReport | null> {
  if (!isChromeStorageAvailable()) return null
  const key = `reports:month:${date}`
  const result = await chrome.storage.local.get(key)
  return (result[key] as MonthlyReport) || null
}

export async function getPreferences(): Promise<UserPreferences> {
  if (!isChromeStorageAvailable()) return { theme: 'system', seenOnboarding: false }
  const result = await chrome.storage.local.get('preferences')
  return (result.preferences as UserPreferences) || { theme: 'system', seenOnboarding: false }
}

export async function savePreferences(prefs: Partial<UserPreferences>): Promise<void> {
  if (!isChromeStorageAvailable()) return
  const current = await getPreferences()
  await chrome.storage.local.set({ preferences: { ...current, ...prefs } })
}

export function computeWeeklyReportFallback(summaries: DailySummary[]): WeeklyReport | null {
  if (summaries.length === 0) return null
  const recent = summaries.slice(0, 7)
  const totalDuration = recent.reduce((sum, s) => sum + s.totalDuration, 0)
  const dailyAvg = totalDuration / recent.length
  const sessionCount = recent.reduce((sum, s) => sum + s.sessionCount, 0)

  const categoryTotals: Record<string, number> = {}
  for (const s of recent) {
    for (const [cat, dur] of Object.entries(s.categoryBreakdown)) {
      categoryTotals[cat] = (categoryTotals[cat] || 0) + dur
    }
  }
  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([category, duration]) => ({
      category,
      duration,
      percent: totalDuration > 0 ? Math.round((duration / totalDuration) * 100) : 0,
    }))

  const mostActiveDay = recent.reduce((max, s) =>
    s.totalDuration > max.totalDuration ? s : max, recent[0]).date

  return {
    type: 'week',
    date: recent[0].date,
    totalDuration,
    dailyAvg,
    topCategories,
    mostActiveDay,
    sessionCount,
    weekOverWeekPercent: null,
  }
}

export function computeMonthlyReportFallback(summaries: DailySummary[]): MonthlyReport | null {
  if (summaries.length === 0) return null
  const totalDuration = summaries.reduce((sum, s) => sum + s.totalDuration, 0)
  const dailyAvg = totalDuration / summaries.length
  const sessionCount = summaries.reduce((sum, s) => sum + s.sessionCount, 0)

  const categoryTotals: Record<string, number> = {}
  for (const s of summaries) {
    for (const [cat, dur] of Object.entries(s.categoryBreakdown)) {
      categoryTotals[cat] = (categoryTotals[cat] || 0) + dur
    }
  }
  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([category, duration]) => ({
      category,
      duration,
      percent: totalDuration > 0 ? Math.round((duration / totalDuration) * 100) : 0,
    }))

  const weekTotals: Record<string, number> = {}
  for (const s of summaries) {
    const d = new Date(s.date)
    const weekNum = Math.floor(d.getDate() / 7)
    const weekKey = `W${weekNum + 1}`
    weekTotals[weekKey] = (weekTotals[weekKey] || 0) + s.totalDuration
  }
  const mostActiveWeek = Object.entries(weekTotals)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || ''

  const recent = summaries.slice(0, 7)
  const prior = summaries.slice(7)
  const priorCategories = new Set(prior.flatMap(s => Object.keys(s.categoryBreakdown)))
  const newInterests: string[] = []
  for (const s of recent) {
    for (const cat of Object.keys(s.categoryBreakdown)) {
      if (!priorCategories.has(cat) && !newInterests.includes(cat)) {
        newInterests.push(cat)
      }
    }
  }

  return {
    type: 'month',
    date: summaries[0].date,
    totalDuration,
    dailyAvg,
    topCategories,
    mostActiveWeek,
    sessionCount,
    newInterests,
  }
}

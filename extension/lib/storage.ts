import type { PlaySession, DailySummary, Bookmark, UserPreferences, Platform, WeeklyReport, MonthlyReport } from '@shared/types'
import { DATA_RETENTION_DAYS } from '@shared/constants'

function getKey(prefix: string, date: string): string {
  return `${prefix}:${date}`
}

function localDate(d?: Date): string {
  const date = d || new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function today(): string {
  return localDate()
}

export async function savePlaySession(session: PlaySession): Promise<void> {
  const dateKey = session.startTime
    ? localDate(new Date(session.startTime))
    : today()
  const key = getKey('playSessions', dateKey)
  const result = await chrome.storage.local.get(key)
  const sessions = (result[key] as PlaySession[] | undefined) || []
  sessions.push(session)
  await chrome.storage.local.set({ [key]: sessions })
}

export async function getPlaySessions(date: string): Promise<PlaySession[]> {
  const key = getKey('playSessions', date)
  const result = await chrome.storage.local.get(key)
  return (result[key] as PlaySession[] | undefined) || []
}

export async function saveDailySummary(summary: DailySummary): Promise<void> {
  const key = getKey('dailySummary', summary.date)
  await chrome.storage.local.set({ [key]: summary })
}

export async function getDailySummary(date: string): Promise<DailySummary | null> {
  const key = getKey('dailySummary', date)
  const result = await chrome.storage.local.get(key)
  return (result[key] as DailySummary | undefined) || null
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

export async function saveBookmark(bookmark: Bookmark): Promise<void> {
  const result = await chrome.storage.local.get('bookmarks')
  const bookmarks = (result.bookmarks as Bookmark[] | undefined) || []
  const exists = bookmarks.some(
    (b) => b.platform === bookmark.platform && b.videoId === bookmark.videoId,
  )
  if (exists) {
    throw new Error('ALREADY_BOOKMARKED')
  }
  bookmarks.push(bookmark)
  await chrome.storage.local.set({ bookmarks })
}

export async function getBookmarks(): Promise<Bookmark[]> {
  const result = await chrome.storage.local.get('bookmarks')
  return (result.bookmarks as Bookmark[] | undefined) || []
}

export async function updateBookmarkNote(platform: Platform, videoId: string, note: string): Promise<void> {
  const result = await chrome.storage.local.get('bookmarks')
  const bookmarks = (result.bookmarks as Bookmark[] | undefined) || []
  const idx = bookmarks.findIndex((b) => b.platform === platform && b.videoId === videoId)
  if (idx >= 0) {
    bookmarks[idx].note = note
    await chrome.storage.local.set({ bookmarks })
  }
}

export async function isBookmarked(platform: Platform, videoId: string): Promise<boolean> {
  const bookmarks = await getBookmarks()
  return bookmarks.some((b) => b.platform === platform && b.videoId === videoId)
}

export async function removeBookmark(platform: Platform, videoId: string): Promise<void> {
  const result = await chrome.storage.local.get('bookmarks')
  const bookmarks = (result.bookmarks as Bookmark[] | undefined) || []
  const filtered = bookmarks.filter(
    (b) => !(b.platform === platform && b.videoId === videoId),
  )
  await chrome.storage.local.set({ bookmarks: filtered })
}

export async function getPreferences(): Promise<UserPreferences> {
  const result = await chrome.storage.local.get('preferences')
  return (result.preferences as UserPreferences | undefined) || { theme: 'system', seenOnboarding: false }
}

export async function savePreferences(prefs: Partial<UserPreferences>): Promise<void> {
  const current = await getPreferences()
  await chrome.storage.local.set({ preferences: { ...current, ...prefs } })
}

export async function cleanupOldData(): Promise<number> {
  const allKeys = await chrome.storage.local.get(null)
  const keys = Object.keys(allKeys)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - DATA_RETENTION_DAYS)
  const cutoffStr = localDate(cutoff)

  const keysToRemove = keys.filter((key) => {
    if (!key.startsWith('playSessions:') && !key.startsWith('dailySummary:') && !key.startsWith('reports:')) return false
    const parts = key.split(':')
    const datePart = parts.length >= 3 ? parts[2] : parts[1]
    return datePart < cutoffStr
  })

  if (keysToRemove.length > 0) {
    await chrome.storage.local.remove(keysToRemove)
  }

  return keysToRemove.length
}

export async function saveWeeklyReport(report: WeeklyReport): Promise<void> {
  const key = `reports:week:${report.date}`
  await chrome.storage.local.set({ [key]: report })
}

export async function getWeeklyReport(date: string): Promise<WeeklyReport | null> {
  const key = `reports:week:${date}`
  const result = await chrome.storage.local.get(key)
  return (result[key] as WeeklyReport) || null
}

export async function saveMonthlyReport(report: MonthlyReport): Promise<void> {
  const key = `reports:month:${report.date}`
  await chrome.storage.local.set({ [key]: report })
}

export async function getMonthlyReport(date: string): Promise<MonthlyReport | null> {
  const key = `reports:month:${date}`
  const result = await chrome.storage.local.get(key)
  return (result[key] as MonthlyReport) || null
}
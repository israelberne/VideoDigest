export type Platform = 'bilibili' | 'douyin' | 'kuaishou' | 'xiaohongshu'

export interface PlaySession {
  id: string
  platform: Platform
  videoId: string
  title: string
  category: string
  url: string
  startTime: number
  endTime: number
  duration: number
}

export interface DailySummary {
  date: string
  totalDuration: number
  platformBreakdown: Record<Platform, number>
  categoryBreakdown: Record<string, number>
  sessionCount: number
}

export interface Bookmark {
  id: string
  platform: Platform
  videoId: string
  title: string
  url: string
  note?: string
  bookmarkedAt: number
}

export type DiscoveryType = 'new_interest' | 'trend' | 'pattern'

export interface Discovery {
  type: DiscoveryType
  category: string
  description: string
  emoji: string
  since?: string
  confidence: number
}

export interface UserPreferences {
  theme: 'dark' | 'light' | 'system'
  seenOnboarding: boolean
}

export interface WeeklyReport {
  type: 'week'
  date: string
  totalDuration: number
  dailyAvg: number
  topCategories: Array<{ category: string; duration: number; percent: number }>
  mostActiveDay: string
  sessionCount: number
  weekOverWeekPercent: number | null
}

export interface MonthlyReport {
  type: 'month'
  date: string
  totalDuration: number
  dailyAvg: number
  topCategories: Array<{ category: string; duration: number; percent: number }>
  mostActiveWeek: string
  sessionCount: number
  newInterests: string[]
}

export type StorageKey =
  | `playSessions:${string}`
  | `dailySummary:${string}`
  | 'bookmarks'
  | 'preferences'
  | `reports:week:${string}`
  | `reports:month:${string}`

export interface StorageSchema {
  playSessions: Record<string, PlaySession[]>
  dailySummary: Record<string, DailySummary>
  bookmarks: Bookmark[]
  preferences: UserPreferences
  reports: Record<string, unknown>
}

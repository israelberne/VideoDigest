import type { DailySummary, Bookmark, Platform, WeeklyReport, MonthlyReport, PlaySession } from '@shared/types'

function localDate(d?: Date): string {
  const date = d || new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const mockToday: DailySummary = {
  date: localDate(),
  totalDuration: 13200000, // 3h40m
  platformBreakdown: { bilibili: 13200000 } as Record<Platform, number>,
  categoryBreakdown: {
    '美食': 5280000,
    '游戏': 3300000,
    '科技': 2640000,
    '知识': 1980000,
  },
  sessionCount: 47,
}

export const mockYesterday: DailySummary = {
  date: localDate(new Date(Date.now() - 86400000)),
  totalDuration: 7200000, // 2h
  platformBreakdown: { bilibili: 7200000 } as Record<Platform, number>,
  categoryBreakdown: {
    '美食': 3600000,
    '游戏': 2160000,
    '音乐': 1440000,
  },
  sessionCount: 32,
}

export const mockHeatmapData: DailySummary[] = (() => {
  const data: DailySummary[] = []
  const now = new Date()
  for (let i = 0; i < 30; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    if (Math.random() > 0.3) {
      data.push({
        date: localDate(d),
        totalDuration: Math.floor(Math.random() * 18000000) + 1800000,
        platformBreakdown: { bilibili: Math.floor(Math.random() * 18000000) } as Record<Platform, number>,
        categoryBreakdown: { '美食': Math.floor(Math.random() * 7200000) },
        sessionCount: Math.floor(Math.random() * 50) + 5,
      })
    }
  }
  return data
})()

export const mockBookmarks: Bookmark[] = [
  {
    id: 'bm_1',
    platform: 'bilibili',
    videoId: 'BV1test1',
    title: '红烧肉的正确做法，肥而不腻',
    url: 'https://bilibili.com/video/BV1test1',
    bookmarkedAt: Date.now() - 86400000,
  },
  {
    id: 'bm_2',
    platform: 'bilibili',
    videoId: 'BV1test2',
    title: '2026 前端趋势：Signal 成为主流',
    url: 'https://bilibili.com/video/BV1test2',
    bookmarkedAt: Date.now() - 172800000,
  },
  {
    id: 'bm_3',
    platform: 'bilibili',
    videoId: 'BV1test3',
    title: '5 个习惯让你早上自然醒',
    url: 'https://bilibili.com/video/BV1test3',
    bookmarkedAt: Date.now() - 3600000,
  },
]

export const mockWeeklyReport: WeeklyReport = {
  type: 'week',
  date: localDate(),
  totalDuration: 42000000,
  dailyAvg: 6000000,
  topCategories: [
    { category: '美食', duration: 16800000, percent: 40 },
    { category: '游戏', duration: 12600000, percent: 30 },
    { category: '科技', duration: 6300000, percent: 15 },
  ],
  mostActiveDay: localDate(new Date(Date.now() - 2 * 86400000)),
  sessionCount: 280,
  weekOverWeekPercent: 12,
}

export const mockMonthlyReport: MonthlyReport = {
  type: 'month',
  date: localDate(),
  totalDuration: 168000000,
  dailyAvg: 5600000,
  topCategories: [
    { category: '美食', duration: 67200000, percent: 40 },
    { category: '游戏', duration: 33600000, percent: 20 },
    { category: '科技', duration: 25200000, percent: 15 },
  ],
  mostActiveWeek: 'W3',
  sessionCount: 1120,
  newInterests: ['修驴蹄子', '手工'],
}

export const mockPlaySessions: PlaySession[] = (() => {
  const sessions: PlaySession[] = []
  const categories = ['美食', '游戏', '科技', '知识', '音乐']
  const now = Date.now()
  // Simulate sessions mostly in the evening (22:00-02:00)
  const eveningHours = [22, 23, 0, 1]
  for (let i = 0; i < 20; i++) {
    const hour = i < 16 ? eveningHours[i % eveningHours.length] : (8 + Math.floor(Math.random() * 10))
    const start = new Date(now - i * 3600000)
    start.setHours(hour, Math.floor(Math.random() * 60), 0, 0)
    sessions.push({
      id: `ps_mock_${i}`,
      platform: 'bilibili',
      videoId: `BV1mock${i}`,
      title: `Mock Video ${i}`,
      category: categories[i % categories.length],
      url: `https://bilibili.com/video/BV1mock${i}`,
      startTime: start.getTime(),
      endTime: start.getTime() + Math.floor(Math.random() * 1800000) + 300000,
      duration: Math.floor(Math.random() * 1800000) + 300000,
    })
  }
  return sessions
})()
import type { PlaySession, DailySummary, Platform, WeeklyReport, MonthlyReport } from '@shared/types'

export function summarizeSessions(
  date: string,
  sessions: PlaySession[],
): DailySummary {
  const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0)

  const platformBreakdown: Record<string, number> = {}
  const categoryBreakdown: Record<string, number> = {}

  for (const session of sessions) {
    platformBreakdown[session.platform] =
      (platformBreakdown[session.platform] || 0) + session.duration
    categoryBreakdown[session.category] =
      (categoryBreakdown[session.category] || 0) + session.duration
  }

  const videoCount = new Set(sessions.map(s => s.videoId)).size

  return {
    date,
    totalDuration,
    platformBreakdown: platformBreakdown as Record<Platform, number>,
    categoryBreakdown,
    sessionCount: videoCount,
  }
}

export function calculateDayOverDay(
  todayDuration: number,
  yesterdayDuration: number | null,
): { percent: number | null; direction: 'up' | 'down' | 'flat' | 'none'; text: string } {
  if (yesterdayDuration === null) {
    return { percent: null, direction: 'none', text: '— 无昨日数据' }
  }

  if (yesterdayDuration === 0) {
    if (todayDuration === 0) {
      return { percent: 0, direction: 'flat', text: '稳定发挥' }
    }
    return { percent: null, direction: 'up', text: '从零开始！' }
  }

  const percent = Math.round(((todayDuration - yesterdayDuration) / yesterdayDuration) * 100)

  if (percent > 0) {
    return { percent, direction: 'up', text: `▲ ${percent}% 比昨天多，昨天没刷够？` }
  }
  if (percent < 0) {
    return { percent: Math.abs(percent), direction: 'down', text: `▼ ${Math.abs(percent)}% 比昨天少，昨天刷够了？` }
  }
  return { percent: 0, direction: 'flat', text: '稳定发挥' }
}

export function generateWeeklyReport(
  weekEnd: string,
  summaries: DailySummary[],
  previousWeekTotal: number | null,
): WeeklyReport {
  const totalDuration = summaries.reduce((sum, s) => sum + s.totalDuration, 0)
  const dailyAvg = summaries.length > 0 ? totalDuration / summaries.length : 0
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

  const mostActiveDay = summaries.length > 0
    ? summaries.reduce((max, s) => s.totalDuration > max.totalDuration ? s : max, summaries[0]).date
    : ''

  const weekOverWeekPercent = previousWeekTotal !== null && previousWeekTotal > 0
    ? Math.round(((totalDuration - previousWeekTotal) / previousWeekTotal) * 100)
    : null

  return {
    type: 'week',
    date: weekEnd,
    totalDuration,
    dailyAvg,
    topCategories,
    mostActiveDay,
    sessionCount,
    weekOverWeekPercent,
  }
}

export function generateMonthlyReport(
  monthEnd: string,
  summaries: DailySummary[],
): MonthlyReport {
  const totalDuration = summaries.reduce((sum, s) => sum + s.totalDuration, 0)
  const dailyAvg = summaries.length > 0 ? totalDuration / summaries.length : 0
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

  // Find most active week
  const weekTotals: Record<string, number> = {}
  for (const s of summaries) {
    const d = new Date(s.date)
    const weekNum = Math.floor(d.getDate() / 7)
    const weekKey = `${d.getFullYear()}-${d.getMonth()}-W${weekNum}`
    weekTotals[weekKey] = (weekTotals[weekKey] || 0) + s.totalDuration
  }
  const mostActiveWeek = Object.entries(weekTotals)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || ''

  // New interests: categories appearing in recent 7 days but not in prior days
  const recent = summaries.slice(0, 7)
  const prior = summaries.slice(7)
  const priorCategories = new Set(prior.flatMap((s) => Object.keys(s.categoryBreakdown)))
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
    date: monthEnd,
    totalDuration,
    dailyAvg,
    topCategories,
    mostActiveWeek,
    sessionCount,
    newInterests,
  }
}
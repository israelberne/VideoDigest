import { describe, it, expect } from 'vitest'
import { summarizeSessions, calculateDayOverDay, generateWeeklyReport, generateMonthlyReport } from './summarizer'
import type { PlaySession, DailySummary } from '@shared/types'

function makeSession(overrides: Partial<PlaySession> = {}): PlaySession {
  return {
    id: 'test_1',
    platform: 'bilibili',
    videoId: 'BV123',
    title: 'test video',
    category: '美食',
    url: 'https://bilibili.com/video/BV123',
    startTime: Date.now() - 60000,
    endTime: Date.now(),
    duration: 60000,
    ...overrides,
  }
}

describe('summarizeSessions', () => {
  it('should summarize single session', () => {
    const sessions = [makeSession()]
    const summary = summarizeSessions('2026-05-19', sessions)
    expect(summary.date).toBe('2026-05-19')
    expect(summary.totalDuration).toBe(60000)
    expect(summary.sessionCount).toBe(1)
    expect(summary.categoryBreakdown['美食']).toBe(60000)
    expect(summary.platformBreakdown['bilibili']).toBe(60000)
  })

  it('should aggregate multiple sessions', () => {
    const sessions = [
      makeSession({ duration: 60000, category: '美食', videoId: 'BV001' }),
      makeSession({ duration: 30000, category: '游戏', id: 'test_2', videoId: 'BV002' }),
      makeSession({ duration: 45000, category: '美食', id: 'test_3', videoId: 'BV003' }),
    ]
    const summary = summarizeSessions('2026-05-19', sessions)
    expect(summary.totalDuration).toBe(135000)
    expect(summary.sessionCount).toBe(3)
    expect(summary.categoryBreakdown['美食']).toBe(105000)
    expect(summary.categoryBreakdown['游戏']).toBe(30000)
  })

  it('should deduplicate videoId for sessionCount', () => {
    const sessions = [
      makeSession({ duration: 30000, videoId: 'BV001' }),
      makeSession({ duration: 15000, videoId: 'BV001' }),
      makeSession({ duration: 45000, videoId: 'BV002' }),
    ]
    const summary = summarizeSessions('2026-05-19', sessions)
    expect(summary.totalDuration).toBe(90000)
    expect(summary.sessionCount).toBe(2)
  })

  it('should handle empty sessions', () => {
    const summary = summarizeSessions('2026-05-19', [])
    expect(summary.totalDuration).toBe(0)
    expect(summary.sessionCount).toBe(0)
  })

  it('should break down by platform', () => {
    const sessions = [
      makeSession({ platform: 'bilibili', duration: 60000 }),
      makeSession({ platform: 'douyin', duration: 30000, id: 'test_2' }),
    ]
    const summary = summarizeSessions('2026-05-19', sessions)
    expect(summary.platformBreakdown['bilibili']).toBe(60000)
    expect(summary.platformBreakdown['douyin']).toBe(30000)
  })
})

describe('calculateDayOverDay', () => {
  it('should show positive change', () => {
    const result = calculateDayOverDay(13200000, 7200000) // 3h40m vs 2h
    expect(result.direction).toBe('up')
    expect(result.percent).toBe(83)
    expect(result.text).toContain('▲')
  })

  it('should show negative change', () => {
    const result = calculateDayOverDay(13200000, 18000000) // 3h40m vs 5h
    expect(result.direction).toBe('down')
    expect(result.percent).toBe(27)
    expect(result.text).toContain('▼')
  })

  it('should show flat when equal', () => {
    const result = calculateDayOverDay(7200000, 7200000)
    expect(result.direction).toBe('flat')
    expect(result.percent).toBe(0)
    expect(result.text).toBe('稳定发挥')
  })

  it('should handle no yesterday data', () => {
    const result = calculateDayOverDay(7200000, null)
    expect(result.direction).toBe('none')
    expect(result.percent).toBeNull()
    expect(result.text).toContain('无昨日数据')
  })

  it('should handle yesterday zero with today non-zero', () => {
    const result = calculateDayOverDay(7200000, 0)
    expect(result.direction).toBe('up')
    expect(result.text).toBe('从零开始！')
  })

  it('should handle both zero', () => {
    const result = calculateDayOverDay(0, 0)
    expect(result.direction).toBe('flat')
    expect(result.text).toBe('稳定发挥')
  })
})

function makeDailySummary(date: string, totalDuration: number, categoryBreakdown: Record<string, number>): DailySummary {
  return {
    date,
    totalDuration,
    platformBreakdown: { bilibili: totalDuration },
    categoryBreakdown,
    sessionCount: 10,
  }
}

describe('generateWeeklyReport', () => {
  it('should generate weekly report from summaries', () => {
    const summaries = [
      makeDailySummary('2026-05-19', 7200000, { '美食': 3600000, '游戏': 3600000 }),
      makeDailySummary('2026-05-18', 5400000, { '美食': 2700000, '游戏': 2700000 }),
      makeDailySummary('2026-05-17', 3600000, { '美食': 1800000, '游戏': 1800000 }),
    ]
    const report = generateWeeklyReport('2026-05-19', summaries, 10000000)
    expect(report.type).toBe('week')
    expect(report.totalDuration).toBe(16200000)
    expect(report.sessionCount).toBe(30)
    expect(report.dailyAvg).toBe(5400000)
    expect(report.topCategories[0].category).toBe('美食')
    expect(report.weekOverWeekPercent).toBe(62)
  })

  it('should handle no previous week data', () => {
    const summaries = [
      makeDailySummary('2026-05-19', 7200000, { '美食': 7200000 }),
    ]
    const report = generateWeeklyReport('2026-05-19', summaries, null)
    expect(report.weekOverWeekPercent).toBeNull()
  })

  it('should handle empty summaries', () => {
    const report = generateWeeklyReport('2026-05-19', [], null)
    expect(report.totalDuration).toBe(0)
    expect(report.topCategories).toHaveLength(0)
  })
})

describe('generateMonthlyReport', () => {
  it('should generate monthly report', () => {
    const summaries = [
      makeDailySummary('2026-05-19', 7200000, { '美食': 3600000, '游戏': 3600000 }),
      makeDailySummary('2026-05-18', 5400000, { '美食': 2700000, '游戏': 2700000 }),
      makeDailySummary('2026-05-10', 3600000, { '美食': 3600000 }),
    ]
    const report = generateMonthlyReport('2026-05-19', summaries)
    expect(report.type).toBe('month')
    expect(report.totalDuration).toBe(16200000)
    expect(report.topCategories[0].category).toBe('美食')
  })

  it('should detect new interests', () => {
    const summaries = [
      makeDailySummary('2026-05-19', 7200000, { '修驴蹄子': 7200000 }),
      makeDailySummary('2026-05-18', 5400000, { '修驴蹄子': 5400000 }),
      makeDailySummary('2026-05-17', 3600000, { '修驴蹄子': 3600000 }),
      makeDailySummary('2026-05-16', 3600000, { '修驴蹄子': 3600000 }),
      makeDailySummary('2026-05-15', 3600000, { '修驴蹄子': 3600000 }),
      makeDailySummary('2026-05-14', 3600000, { '修驴蹄子': 3600000 }),
      makeDailySummary('2026-05-13', 3600000, { '修驴蹄子': 3600000 }),
      makeDailySummary('2026-05-12', 3600000, { '美食': 3600000 }),
      makeDailySummary('2026-05-11', 3600000, { '美食': 3600000 }),
    ]
    const report = generateMonthlyReport('2026-05-19', summaries)
    expect(report.newInterests).toContain('修驴蹄子')
  })
})
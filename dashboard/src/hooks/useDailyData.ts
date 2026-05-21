import { useState, useEffect } from 'react'
import type { DailySummary, Bookmark, UserPreferences, WeeklyReport, MonthlyReport, PlaySession } from '@shared/types'
import { getDailySummary, getDailySummaries, getBookmarks, getPreferences, getWeeklyReport, getMonthlyReport, getPlaySessions, computeWeeklyReportFallback, computeMonthlyReportFallback } from '../lib/storage'
import { mockToday, mockYesterday, mockHeatmapData, mockBookmarks, mockWeeklyReport, mockMonthlyReport, mockPlaySessions } from '../lib/mock'

function localDate(d?: Date): string {
  const date = d || new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function isChromeStorageAvailable(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage?.local
}

export function useDailyData() {
  const [today, setToday] = useState<DailySummary | null>(null)
  const [yesterday, setYesterday] = useState<DailySummary | null>(null)
  const [heatmapData, setHeatmapData] = useState<DailySummary[]>([])
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [preferences, setPreferences] = useState<UserPreferences>({ theme: 'system', seenOnboarding: false })
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null)
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null)
  const [isWeeklyFallback, setIsWeeklyFallback] = useState(false)
  const [isMonthlyFallback, setIsMonthlyFallback] = useState(false)
  const [playSessions, setPlaySessions] = useState<PlaySession[]>([])

  useEffect(() => {
    async function load() {
      if (!isChromeStorageAvailable()) {
        setToday(mockToday)
        setYesterday(mockYesterday)
        setHeatmapData(mockHeatmapData)
        setBookmarks(mockBookmarks)
        setWeeklyReport(mockWeeklyReport)
        setMonthlyReport(mockMonthlyReport)
        setPlaySessions(mockPlaySessions)
        return
      }

      const todayStr = localDate()
      const yesterdayDate = new Date()
      yesterdayDate.setDate(yesterdayDate.getDate() - 1)
      const yesterdayStr = localDate(yesterdayDate)

      const [todaySummary, yesterdaySummary, summaries, bms, prefs, weekReport, monthReport, sessions] = await Promise.all([
        getDailySummary(todayStr),
        getDailySummary(yesterdayStr),
        getDailySummaries(30),
        getBookmarks(),
        getPreferences(),
        getWeeklyReport(todayStr),
        getMonthlyReport(todayStr),
        getPlaySessions(todayStr),
      ])

      setToday(todaySummary)
      setYesterday(yesterdaySummary)
      setHeatmapData(summaries)
      setBookmarks(bms)
      setPreferences(prefs)
      setPlaySessions(sessions)

      const resolvedWeek = weekReport ?? computeWeeklyReportFallback(summaries)
      const resolvedMonth = monthReport ?? computeMonthlyReportFallback(summaries)
      setWeeklyReport(resolvedWeek)
      setMonthlyReport(resolvedMonth)
      setIsWeeklyFallback(weekReport === null && resolvedWeek !== null)
      setIsMonthlyFallback(monthReport === null && resolvedMonth !== null)
    }

    load()
  }, [])

  async function reloadReports() {
    if (!isChromeStorageAvailable()) return
    const todayStr = localDate()
    const [weekReport, monthReport] = await Promise.all([
      getWeeklyReport(todayStr),
      getMonthlyReport(todayStr),
    ])
    const summaries = await getDailySummaries(30)
    const resolvedWeek = weekReport ?? computeWeeklyReportFallback(summaries)
    const resolvedMonth = monthReport ?? computeMonthlyReportFallback(summaries)
    setWeeklyReport(resolvedWeek)
    setMonthlyReport(resolvedMonth)
    setIsWeeklyFallback(weekReport === null && resolvedWeek !== null)
    setIsMonthlyFallback(monthReport === null && resolvedMonth !== null)
  }

  return { today, yesterday, heatmapData, bookmarks, preferences, weeklyReport, monthlyReport, isWeeklyFallback, isMonthlyFallback, reloadReports, playSessions }
}
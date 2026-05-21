import type { PlaySession, Bookmark, Platform } from '@shared/types'
import { savePlaySession, getPlaySessions, saveDailySummary, getDailySummary, getDailySummaries, cleanupOldData, saveWeeklyReport, getWeeklyReport, saveMonthlyReport, getMonthlyReport, saveBookmark, updateBookmarkNote } from '../lib/storage'
import { summarizeSessions, calculateDayOverDay, generateWeeklyReport, generateMonthlyReport } from '../lib/summarizer'
import { SUMMARY_INTERVAL_MS } from '@shared/constants'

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

function yesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return localDate(d)
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return
  if (message.type === 'PLAY_SESSION') {
    const session = message.data as PlaySession
    savePlaySession(session)
      .then(() => {
        sendResponse({ ok: true })
        runSummary()
      })
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GET_DAILY_SUMMARY') {
    const date = message.date || today()
    getDailySummary(date)
      .then((summary) => sendResponse({ ok: true, data: summary }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GET_DAY_OVER_DAY') {
    Promise.all([getDailySummary(today()), getDailySummary(yesterday())])
      .then(([todaySummary, yesterdaySummary]) => {
        const result = calculateDayOverDay(
          todaySummary?.totalDuration || 0,
          yesterdaySummary?.totalDuration ?? null,
        )
        sendResponse({ ok: true, data: result })
      })
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GET_WEEKLY_REPORT') {
    const date = message.date || today()
    getWeeklyReport(date)
      .then((report) => sendResponse({ ok: true, data: report }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GET_MONTHLY_REPORT') {
    const date = message.date || today()
    getMonthlyReport(date)
      .then((report) => sendResponse({ ok: true, data: report }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'BOOKMARK_ADD') {
    const bookmark = message.data as Bookmark
    saveBookmark(bookmark)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }))
    return true
  }

  if (message.type === 'BOOKMARK_ADD_NOTE') {
    const { platform, videoId, note } = message.data as { platform: Platform; videoId: string; note: string }
    updateBookmarkNote(platform, videoId, note)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GENERATE_WEEKLY_REPORT') {
    runWeeklyReport()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }

  if (message.type === 'GENERATE_MONTHLY_REPORT') {
    runMonthlyReport()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  }
})

async function runSummary() {
  const date = today()
  const sessions = await getPlaySessions(date)
  if (sessions.length === 0) return
  const summary = summarizeSessions(date, sessions)
  await saveDailySummary(summary)
}

async function runWeeklyReport() {
  const weekEnd = localDate()

  // Get this week's summaries (past 7 days)
  const thisWeekSummaries = await getDailySummaries(7)

  // Get previous week's total for comparison
  const prevWeekSummaries = await getDailySummaries(14)
  const prevWeekTotal = prevWeekSummaries
    .filter((s) => !thisWeekSummaries.some((tw) => tw.date === s.date))
    .reduce((sum, s) => sum + s.totalDuration, 0)

  if (thisWeekSummaries.length === 0) return

  const report = generateWeeklyReport(weekEnd, thisWeekSummaries, prevWeekTotal > 0 ? prevWeekTotal : null)
  await saveWeeklyReport(report)
}

async function runMonthlyReport() {
  const monthEnd = localDate()

  const summaries = await getDailySummaries(30)
  if (summaries.length === 0) return

  const report = generateMonthlyReport(monthEnd, summaries)
  await saveMonthlyReport(report)
}

chrome.alarms.create('dailySummary', { periodInMinutes: SUMMARY_INTERVAL_MS / 60000 })

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailySummary') {
    runSummary()
  }
  if (alarm.name === 'weeklyReport') {
    const now = new Date()
    if (now.getDay() === 1) runWeeklyReport()
  }
  if (alarm.name === 'monthlyReport') {
    const now = new Date()
    if (now.getDate() <= 1) runMonthlyReport()
  }
})

// Weekly report: every Monday at 00:00
// Chrome alarms don't support exact time, so we use a 24h interval
// and check dayOfWeek in the alarm handler
chrome.alarms.create('weeklyReport', { periodInMinutes: 24 * 60 })

// Monthly report: every 30 days
chrome.alarms.create('monthlyReport', { periodInMinutes: 30 * 24 * 60 })

chrome.runtime.onInstalled.addListener(() => {
  runSummary()
  cleanupOldData()
})

chrome.commands.onCommand.addListener((command) => {
  if (command === 'bookmark-current') {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      if (!tab?.url || !tab.url.includes('bilibili.com')) return
      const pathname = new URL(tab.url).pathname
      const bv = pathname.match(/\/(BV[\w]+)/i)?.[1]
      const urlObj = new URL(tab.url)
      const aid = urlObj.searchParams.get('aid')
      const videoId = bv || (aid ? `av${aid}` : null)
      if (!videoId) return

      const bookmark: Bookmark = {
        id: `bm_${Date.now()}`,
        platform: 'bilibili',
        videoId,
        title: tab.title || '未知标题',
        url: tab.url,
        bookmarkedAt: Date.now(),
      }
      saveBookmark(bookmark).catch(() => {})
    })
  }
})
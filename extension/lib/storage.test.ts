import { describe, it, expect, beforeEach } from 'vitest'
import type { PlaySession, Bookmark } from '@shared/types'

const store: Record<string, unknown> = {}

const mockChromeStorage = {
  local: {
    get: vi.fn((keys: string | string[] | null) => {
      if (keys === null) {
        return Promise.resolve({ ...store })
      }
      if (typeof keys === 'string') {
        return Promise.resolve(keys in store ? { [keys]: store[keys] } : {})
      }
      const result: Record<string, unknown> = {}
      for (const k of keys) {
        if (k in store) result[k] = store[k]
      }
      return Promise.resolve(result)
    }),
    set: vi.fn((items: Record<string, unknown>) => {
      Object.assign(store, items)
      return Promise.resolve()
    }),
    remove: vi.fn((keys: string | string[]) => {
      const keyList = Array.isArray(keys) ? keys : [keys]
      for (const k of keyList) delete store[k]
      return Promise.resolve()
    }),
  },
}

vi.stubGlobal('chrome', { storage: mockChromeStorage, runtime: { onMessage: { addListener: vi.fn() }, onInstalled: { addListener: vi.fn() }, alarms: { create: vi.fn(), onAlarm: { addListener: vi.fn() } } } })

import { savePlaySession, getPlaySessions, saveDailySummary, getDailySummary, saveBookmark, getBookmarks, isBookmarked, removeBookmark, getPreferences, savePreferences, cleanupOldData } from './storage'

function makeSession(date: string, overrides: Partial<PlaySession> = {}): PlaySession {
  const ts = new Date(date).getTime()
  return {
    id: `test_${date}`,
    platform: 'bilibili',
    videoId: 'BV123',
    title: 'test',
    category: '美食',
    url: 'https://bilibili.com/video/BV123',
    startTime: ts,
    endTime: ts + 60000,
    duration: 60000,
    ...overrides,
  }
}

describe('storage', () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k])
    vi.clearAllMocks()
  })

  describe('playSessions', () => {
    it('should save and retrieve play sessions', async () => {
      const session = makeSession('2026-05-19')
      await savePlaySession(session)
      const sessions = await getPlaySessions('2026-05-19')
      expect(sessions).toHaveLength(1)
      expect(sessions[0].videoId).toBe('BV123')
    })

    it('should append to existing sessions', async () => {
      await savePlaySession(makeSession('2026-05-19', { id: 's1' }))
      await savePlaySession(makeSession('2026-05-19', { id: 's2' }))
      const sessions = await getPlaySessions('2026-05-19')
      expect(sessions).toHaveLength(2)
    })

    it('should return empty array for date with no sessions', async () => {
      const sessions = await getPlaySessions('2020-01-01')
      expect(sessions).toEqual([])
    })
  })

  describe('dailySummary', () => {
    it('should save and retrieve daily summary', async () => {
      const summary = {
        date: '2026-05-19',
        totalDuration: 60000,
        platformBreakdown: { bilibili: 60000 },
        categoryBreakdown: { 美食: 60000 },
        sessionCount: 1,
      }
      await saveDailySummary(summary)
      const result = await getDailySummary('2026-05-19')
      expect(result).toEqual(summary)
    })

    it('should return null for missing date', async () => {
      const result = await getDailySummary('2020-01-01')
      expect(result).toBeNull()
    })
  })

  describe('bookmarks', () => {
    it('should save and retrieve bookmarks', async () => {
      const bookmark: Bookmark = {
        id: 'bm1',
        platform: 'bilibili',
        videoId: 'BV123',
        title: '红烧肉',
        url: 'https://bilibili.com/video/BV123',
        bookmarkedAt: Date.now(),
      }
      await saveBookmark(bookmark)
      const bookmarks = await getBookmarks()
      expect(bookmarks).toHaveLength(1)
      expect(bookmarks[0].title).toBe('红烧肉')
    })

    it('should reject duplicate bookmarks', async () => {
      const bookmark: Bookmark = {
        id: 'bm1',
        platform: 'bilibili',
        videoId: 'BV123',
        title: '红烧肉',
        url: 'https://bilibili.com/video/BV123',
        bookmarkedAt: Date.now(),
      }
      await saveBookmark(bookmark)
      await expect(saveBookmark(bookmark)).rejects.toThrow('ALREADY_BOOKMARKED')
    })

    it('should check if bookmarked', async () => {
      const bookmark: Bookmark = {
        id: 'bm1',
        platform: 'bilibili',
        videoId: 'BV123',
        title: '红烧肉',
        url: 'https://bilibili.com/video/BV123',
        bookmarkedAt: Date.now(),
      }
      await saveBookmark(bookmark)
      expect(await isBookmarked('bilibili', 'BV123')).toBe(true)
      expect(await isBookmarked('bilibili', 'BV999')).toBe(false)
    })

    it('should remove a bookmark', async () => {
      const bookmark: Bookmark = {
        id: 'bm1',
        platform: 'bilibili',
        videoId: 'BV123',
        title: '红烧肉',
        url: 'https://bilibili.com/video/BV123',
        bookmarkedAt: Date.now(),
      }
      await saveBookmark(bookmark)
      expect(await isBookmarked('bilibili', 'BV123')).toBe(true)
      await removeBookmark('bilibili', 'BV123')
      expect(await isBookmarked('bilibili', 'BV123')).toBe(false)
      const bookmarks = await getBookmarks()
      expect(bookmarks).toHaveLength(0)
    })
  })

  describe('preferences', () => {
    it('should return defaults when no preferences saved', async () => {
      const prefs = await getPreferences()
      expect(prefs.theme).toBe('system')
      expect(prefs.seenOnboarding).toBe(false)
    })

    it('should save and merge preferences', async () => {
      await savePreferences({ theme: 'dark' })
      const prefs = await getPreferences()
      expect(prefs.theme).toBe('dark')
      expect(prefs.seenOnboarding).toBe(false)
    })
  })

  describe('cleanupOldData', () => {
    it('should remove keys older than retention period', async () => {
      const oldDate = new Date()
      oldDate.setDate(oldDate.getDate() - 100)
      const oldDateStr = oldDate.toISOString().slice(0, 10)

      store[`playSessions:${oldDateStr}`] = [{ id: 'old' }]
      store[`dailySummary:${oldDateStr}`] = { date: oldDateStr }
      store['playSessions:2026-05-19'] = [{ id: 'recent' }]

      const removed = await cleanupOldData()
      expect(removed).toBe(2)
      expect(store[`playSessions:${oldDateStr}`]).toBeUndefined()
      expect(store[`dailySummary:${oldDateStr}`]).toBeUndefined()
      expect(store['playSessions:2026-05-19']).toBeDefined()
    })
  })
})
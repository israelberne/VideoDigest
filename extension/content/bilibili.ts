import { VideoTracker } from './shared/tracker'
import { BilibiliCategoryExtractor } from './shared/extractor'
import type { PlaySession } from '@shared/types'

const PLATFORM = 'bilibili' as const

const videoIdCache = new Map<HTMLVideoElement, string>()

function getVideoId(video: HTMLVideoElement): string {
  if (videoIdCache.has(video)) return videoIdCache.get(video)!

  const url = new URL(window.location.href)
  const bv = url.pathname.match(/\/(BV[\w]+)/i)?.[1]
  if (bv) {
    videoIdCache.set(video, bv)
    return bv
  }
  const aid = url.searchParams.get('aid')
  if (aid) {
    const id = `av${aid}`
    videoIdCache.set(video, id)
    return id
  }
  return ''
}

function getVideoTitle(): string {
  const el = document.querySelector('.video-info-container .video-title')
  if (el?.textContent) return el.textContent.trim()
  const ogTitle = document.querySelector('meta[property="og:title"]')
  if (ogTitle?.getAttribute('content')) return ogTitle.getAttribute('content')!.trim()
  return document.title.replace(' - 哔哩哔哩', '').trim()
}

function getCategory(): string {
  const extractor = new BilibiliCategoryExtractor()
  return extractor.extract()
}

function sendPlaySession(session: {
  videoId: string
  duration: number
  startTime: number
  endTime: number
}) {
  if (!session.videoId) return

  const playSession: PlaySession = {
    id: `${PLATFORM}_${session.videoId}_${session.startTime}`,
    platform: PLATFORM,
    videoId: session.videoId,
    title: titleSnapshot,
    category: categorySnapshot,
    url: urlSnapshot,
    startTime: session.startTime,
    endTime: session.endTime,
    duration: session.duration,
  }

  chrome.runtime.sendMessage({
    type: 'PLAY_SESSION',
    data: playSession,
  })
}

let titleSnapshot = ''
let categorySnapshot = ''
let urlSnapshot = ''

function snapshotMetadata() {
  titleSnapshot = getVideoTitle()
  categorySnapshot = getCategory()
  urlSnapshot = window.location.href
}

function observeVideos(tracker: VideoTracker) {
  const observer = new MutationObserver(() => {
    const videos = document.querySelectorAll<HTMLVideoElement>('video')
    videos.forEach((video) => {
      if (!videoIdCache.has(video)) {
        const id = getVideoId(video)
        if (id) {
          snapshotMetadata()
          tracker.track(video)
        }
      }
    })
  })

  observer.observe(document.body, { childList: true, subtree: true })

  const existingVideos = document.querySelectorAll<HTMLVideoElement>('video')
  existingVideos.forEach((video) => {
    const id = getVideoId(video)
    if (id) {
      snapshotMetadata()
      tracker.track(video)
    }
  })
}

function init() {
  const tracker = new VideoTracker((video) => getVideoId(video))
  tracker.setOnSessionEnd(sendPlaySession)
  tracker.setOnSessionUpdate(sendPlaySession)
  observeVideos(tracker)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}

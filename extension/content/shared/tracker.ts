export interface TrackerSession {
  videoId: string
  startTime: number
  accumulated: number
  isPlaying: boolean
  lastPlayTimestamp: number | null
}

type SessionEndCallback = (session: {
  videoId: string
  duration: number
  startTime: number
  endTime: number
}) => void

type SessionUpdateCallback = (session: {
  videoId: string
  duration: number
  startTime: number
  endTime: number
}) => void

const REPORT_INTERVAL_MS = 30_000

export class VideoTracker {
  private sessions = new Map<HTMLVideoElement, TrackerSession>()
  private onSessionEnd: SessionEndCallback | null = null
  private onSessionUpdate: SessionUpdateCallback | null = null
  private visibilityHandler: () => void
  private getVideoId: (video: HTMLVideoElement) => string
  private reportTimer: ReturnType<typeof setInterval> | null = null
  private reportedDurations = new Map<HTMLVideoElement, number>()

  constructor(getVideoId: (video: HTMLVideoElement) => string) {
    this.getVideoId = getVideoId
    this.visibilityHandler = () => this.handleVisibilityChange()
    document.addEventListener('visibilitychange', this.visibilityHandler)
    this.startPeriodicReport()
    window.addEventListener('beforeunload', () => this.reportAll())
    document.addEventListener('pagehide', () => this.reportAll())
  }

  setOnSessionEnd(cb: SessionEndCallback) {
    this.onSessionEnd = cb
  }

  setOnSessionUpdate(cb: SessionUpdateCallback) {
    this.onSessionUpdate = cb
  }

  track(video: HTMLVideoElement) {
    if (this.sessions.has(video)) return

    const videoId = this.getVideoId(video)
    const session: TrackerSession = {
      videoId,
      startTime: Date.now(),
      accumulated: 0,
      isPlaying: false,
      lastPlayTimestamp: null,
    }
    this.sessions.set(video, session)
    this.reportedDurations.set(video, 0)

    video.addEventListener('playing', () => this.onPlaying(video))
    video.addEventListener('pause', () => this.onPause(video))
    video.addEventListener('ended', () => this.onEnded(video))

    if (!video.paused) {
      this.onPlaying(video)
    }
  }

  private onPlaying(video: HTMLVideoElement) {
    const session = this.sessions.get(video)
    if (!session || session.isPlaying) return
    session.isPlaying = true
    session.lastPlayTimestamp = Date.now()
  }

  private onPause(video: HTMLVideoElement) {
    const session = this.sessions.get(video)
    if (!session || !session.isPlaying) return
    session.accumulated += Date.now() - session.lastPlayTimestamp!
    session.isPlaying = false
    session.lastPlayTimestamp = null
    this.reportIncremental(video)
  }

  private onEnded(video: HTMLVideoElement) {
    const session = this.sessions.get(video)
    if (!session) return
    if (session.isPlaying) {
      session.accumulated += Date.now() - session.lastPlayTimestamp!
      session.isPlaying = false
      session.lastPlayTimestamp = null
    }

    const lastReported = this.reportedDurations.get(video) || 0
    const delta = session.accumulated - lastReported
    if (delta >= 1000 && this.onSessionEnd) {
      this.onSessionEnd({
        videoId: session.videoId,
        duration: delta,
        startTime: session.startTime,
        endTime: Date.now(),
      })
    }
    this.reportedDurations.set(video, session.accumulated)
  }

  private handleVisibilityChange() {
    if (document.hidden) {
      for (const video of this.sessions.keys()) {
        if (!video.paused) {
          this.onPause(video)
        }
      }
    }
  }

  private startPeriodicReport() {
    this.reportTimer = setInterval(() => {
      this.reportAll()
    }, REPORT_INTERVAL_MS)
  }

  private reportIncremental(video: HTMLVideoElement) {
    const session = this.sessions.get(video)
    if (!session) return
    const lastReported = this.reportedDurations.get(video) || 0
    const currentTotal = this.getCurrentDuration(video)
    const delta = currentTotal - lastReported
    if (delta < 1000) return

    if (this.onSessionUpdate) {
      this.onSessionUpdate({
        videoId: session.videoId,
        duration: delta,
        startTime: session.startTime,
        endTime: Date.now(),
      })
      this.reportedDurations.set(video, currentTotal)
    }
  }

  private reportAll() {
    for (const video of this.sessions.keys()) {
      const session = this.sessions.get(video)
      if (!session) continue
      const currentTotal = this.getCurrentDuration(video)
      const lastReported = this.reportedDurations.get(video) || 0
      const delta = currentTotal - lastReported
      if (delta < 1000) continue

      if (this.onSessionUpdate) {
        this.onSessionUpdate({
          videoId: session.videoId,
          duration: delta,
          startTime: session.startTime,
          endTime: Date.now(),
        })
        this.reportedDurations.set(video, currentTotal)
      }
    }
  }

  private getCurrentDuration(video: HTMLVideoElement): number {
    const session = this.sessions.get(video)
    if (!session) return 0
    let total = session.accumulated
    if (session.isPlaying && session.lastPlayTimestamp) {
      total += Date.now() - session.lastPlayTimestamp
    }
    return total
  }

  getAccumulated(video: HTMLVideoElement): number {
    return this.getCurrentDuration(video)
  }

  getVideoIdFor(video: HTMLVideoElement): string | undefined {
    return this.sessions.get(video)?.videoId
  }

  destroy() {
    this.reportAll()
    if (this.reportTimer) {
      clearInterval(this.reportTimer)
    }
    document.removeEventListener('visibilitychange', this.visibilityHandler)
    this.sessions.clear()
  }
}

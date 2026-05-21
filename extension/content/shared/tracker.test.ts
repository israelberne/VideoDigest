// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { VideoTracker } from './tracker'

function createMockVideo(): HTMLVideoElement {
  const listeners = new Map<string, Set<(e?: Event) => void>>()
  return {
    paused: true,
    addEventListener: vi.fn((event: string, handler: (e?: Event) => void) => {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event)!.add(handler)
    }),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn((event: Event) => {
      const handlers = listeners.get(event.type)
      if (handlers) handlers.forEach((h) => h(event))
      return true
    }),
  } as unknown as HTMLVideoElement
}

describe('VideoTracker', () => {
  let tracker: VideoTracker
  let video: HTMLVideoElement

  beforeEach(() => {
    vi.useFakeTimers()
    video = createMockVideo()
    tracker = new VideoTracker(() => 'BV1234567890')
  })

  afterEach(() => {
    tracker.destroy()
    vi.useRealTimers()
  })

  it('should track playing and pause to accumulate duration', () => {
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))

    vi.advanceTimersByTime(60_000)

    video.paused = true
    video.dispatchEvent(new Event('pause'))

    expect(tracker.getAccumulated(video)).toBe(60_000)
  })

  it('should not count paused time', () => {
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(30_000)

    video.paused = true
    video.dispatchEvent(new Event('pause'))
    vi.advanceTimersByTime(20_000)

    expect(tracker.getAccumulated(video)).toBe(30_000)
  })

  it('should accumulate across multiple play/pause cycles', () => {
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(40_000)

    video.paused = true
    video.dispatchEvent(new Event('pause'))

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(20_000)

    video.paused = true
    video.dispatchEvent(new Event('pause'))

    expect(tracker.getAccumulated(video)).toBe(60_000)
  })

  it('should fire onSessionEnd when video ends', () => {
    const onEnd = vi.fn()
    tracker.setOnSessionEnd(onEnd)
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(60_000)

    video.dispatchEvent(new Event('ended'))

    expect(onEnd).toHaveBeenCalledWith(
      expect.objectContaining({
        videoId: 'BV1234567890',
        duration: 60_000,
      }),
    )
  })

  it('should not double-track the same video', () => {
    tracker.track(video)
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(30_000)
    video.paused = true
    video.dispatchEvent(new Event('pause'))

    expect(tracker.getAccumulated(video)).toBe(30_000)
  })

  it('should track multiple videos independently', () => {
    const video2 = createMockVideo()
    tracker.track(video)
    tracker.track(video2)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(30_000)

    video2.paused = false
    video2.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(30_000)

    video.paused = true
    video.dispatchEvent(new Event('pause'))
    video2.paused = true
    video2.dispatchEvent(new Event('pause'))

    expect(tracker.getAccumulated(video)).toBe(60_000)
    expect(tracker.getAccumulated(video2)).toBe(30_000)
  })

  it('should pause tracking when page is hidden', () => {
    tracker.track(video)

    video.paused = false
    video.dispatchEvent(new Event('playing'))
    vi.advanceTimersByTime(30_000)

    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))

    vi.advanceTimersByTime(20_000)

    expect(tracker.getAccumulated(video)).toBe(30_000)

    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
  })

  it('should return 0 for untracked video', () => {
    const otherVideo = createMockVideo()
    expect(tracker.getAccumulated(otherVideo)).toBe(0)
  })
})
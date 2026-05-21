import type { Platform } from '@shared/types'

interface TodayStatsProps {
  duration: number
  yesterdayDuration: number | null
  sessionCount: number
  platformBreakdown?: Record<Platform, number>
  activePlatform?: string
}

function fmtDuration(ms: number): string {
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  return `${h}<span class="time-colon">:</span>${String(m).padStart(2, '0')}`
}

export function TodayStats({ duration, yesterdayDuration, sessionCount, platformBreakdown, activePlatform }: TodayStatsProps) {
  const displayDuration = activePlatform && activePlatform !== '全部' && platformBreakdown
    ? (platformBreakdown[activePlatform as Platform] ?? 0)
    : duration

  let deltaPct: number | null = null
  let deltaDir: 'up' | 'down' | 'flat' = 'flat'
  if (yesterdayDuration !== null && yesterdayDuration > 0) {
    deltaPct = Math.round(((duration - yesterdayDuration) / yesterdayDuration) * 100)
    deltaDir = deltaPct > 0 ? 'up' : deltaPct < 0 ? 'down' : 'flat'
  }

  return (
    <>
      <div className="time-hero">
        <div className="card-tag">TODAY</div>
        <div className="time-number" dangerouslySetInnerHTML={{ __html: fmtDuration(displayDuration) }} />
        <div className="time-label">今天又刷了，学到了不少吧？</div>
        {deltaPct !== null && deltaPct !== 0 && (
          <div className={`time-delta ${deltaDir}`}>
            {deltaDir === 'up' ? '↑' : '↓'} 比昨天{deltaDir === 'up' ? '多' : '少'}刷了 {Math.abs(deltaPct)}%
          </div>
        )}
        {deltaPct === 0 && (
          <div className="time-delta flat">→ 和昨天一样</div>
        )}
      </div>

      <div className="count-hero">
        <div className="card-tag">SESSIONS</div>
        <div className="count-number">{sessionCount}</div>
        <div className="count-label">几个视频</div>
      </div>
    </>
  )
}

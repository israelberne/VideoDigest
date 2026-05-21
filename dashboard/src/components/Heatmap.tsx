import type { DailySummary } from '@shared/types'

interface HeatmapProps {
  data: DailySummary[]
}

function getLevel(duration: number): string {
  if (duration === 0) return ''
  if (duration < 1800000) return 'l1'   // < 30min
  if (duration < 3600000) return 'l2'   // < 1h
  if (duration < 7200000) return 'l3'   // < 2h
  if (duration < 14400000) return 'l4'  // < 4h
  return 'l5'
}

export function Heatmap({ data }: HeatmapProps) {
  const now = new Date()
  const cells: { date: string; duration: number; level: string; dayLabel: string }[] = []

  // Build 5 weeks x 7 days grid
  const dayLabels = ['一', '二', '三', '四', '五', '六', '日']
  for (let w = 4; w >= 0; w--) {
    for (let d = 0; d < 7; d++) {
      const date = new Date(now)
      date.setDate(date.getDate() - (w * 7 + (6 - d)))
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const summary = data.find(s => s.date === dateStr)
      const duration = summary?.totalDuration ?? 0
      cells.push({ date: dateStr, duration, level: getLevel(duration), dayLabel: dayLabels[d] })
    }
  }

  const totalDays = data.length
  const maxDay = data.length > 0 ? data.reduce((max, s) => s.totalDuration > max.totalDuration ? s : max, data[0]) : null
  const streakDays = (() => {
    let streak = 0
    const sorted = [...data].sort((a, b) => b.date.localeCompare(a.date))
    for (const s of sorted) {
      if (s.totalDuration > 0) streak++
      else break
    }
    return streak
  })()

  const favWeekday = (() => {
    const dayTotals = [0, 0, 0, 0, 0, 0, 0]
    const dayCounts = [0, 0, 0, 0, 0, 0, 0]
    for (const s of data) {
      const d = new Date(s.date + 'T00:00:00')
      const dow = d.getDay()
      dayTotals[dow] += s.totalDuration
      dayCounts[dow]++
    }
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    let maxAvg = 0
    let maxDay = '—'
    for (let i = 0; i < 7; i++) {
      if (dayCounts[i] > 0) {
        const avg = dayTotals[i] / dayCounts[i]
        if (avg > maxAvg) { maxAvg = avg; maxDay = dayNames[i] }
      }
    }
    return maxDay
  })()

  function formatShort(ms: number): string {
    const min = Math.floor(ms / 60000)
    if (min < 60) return `${min}m`
    return `${Math.floor(min / 60)}h${min % 60}m`
  }

  return (
    <div className="heatmap-wrap">
      <div className="heatmap-header">
        <h3>✦ 30 天热力图</h3>
        <div className="heatmap-legend-row">
          <span>少</span>
          <div className="legend-block" style={{ background: 'var(--h-cell-empty)' }} />
          <div className="legend-block" style={{ background: 'var(--h-cell-l1)' }} />
          <div className="legend-block" style={{ background: 'var(--h-cell-l3)' }} />
          <div className="legend-block" style={{ background: 'var(--h-cell-l5)' }} />
          <span>多</span>
        </div>
      </div>

      <div className="heatmap-grid">
        {cells.map((cell, i) => (
          <div
            key={i}
            className={`h-cell${cell.level ? ` ${cell.level}` : ''}`}
            title={`${cell.date} ${cell.duration > 0 ? formatShort(cell.duration) : '无数据'}`}
          />
        ))}
      </div>

      <div className="heat-stats-row">
        <div className="hs-item">
          <div className="hs-val">{totalDays}</div>
          <div className="hs-label">活跃天</div>
        </div>
        <div className="hs-item">
          <div className="hs-val">{favWeekday}</div>
          <div className="hs-label">最爱刷</div>
        </div>
        <div className="hs-item">
          <div className="hs-val">{streakDays}</div>
          <div className="hs-label">连续天</div>
        </div>
        <div className="hs-item">
          <div className="hs-val">{maxDay ? formatShort(maxDay.totalDuration) : '—'}</div>
          <div className="hs-label">最高</div>
        </div>
      </div>
    </div>
  )
}
import type { DailySummary, PlaySession } from '@shared/types'

interface DiscoveryCardsProps {
  today: DailySummary | null
  yesterday: DailySummary | null
  heatmapData: DailySummary[]
  playSessions: PlaySession[]
}

interface Discovery {
  emoji: string
  type: string
  parts: Array<{ text: string; bold?: boolean }>
}

function discoverInsights(today: DailySummary | null, yesterday: DailySummary | null, heatmapData: DailySummary[], playSessions: PlaySession[]): Discovery[] {
  const insights: Discovery[] = []

  // 1. New interest: category appearing today that wasn't in recent 7 days before
  if (today && heatmapData.length > 1) {
    const recentCats = new Set(
      heatmapData
        .filter(s => s.date !== today.date)
        .slice(0, 7)
        .flatMap(s => Object.keys(s.categoryBreakdown))
    )
    for (const cat of Object.keys(today.categoryBreakdown)) {
      if (!recentCats.has(cat)) {
        insights.push({ emoji: '🔍', type: '新发现', parts: [{ text: '你今天迷上了' }, { text: cat, bold: true }, { text: '，以前没见过你刷这个' }] })
        break
      }
    }
  }

  // 2. Trending category: category with increasing duration over 3+ days
  if (heatmapData.length >= 3) {
    const sorted = [...heatmapData].sort((a, b) => a.date.localeCompare(b.date))
    const last3 = sorted.slice(-3)
    const allCats = new Set(last3.flatMap(s => Object.keys(s.categoryBreakdown)))
    for (const cat of allCats) {
      const durs = last3.map(s => s.categoryBreakdown[cat] || 0)
      if (durs[0] > 0 && durs[1] > durs[0] && durs[2] > durs[1]) {
        insights.push({ emoji: '📈', type: '趋势', parts: [{ text: '', bold: false }, { text: cat, bold: true }, { text: '连续3天上升，越刷越上头' }] })
        break
      }
    }
  }

  // 3. Time-of-day analysis from PlaySession data
  if (playSessions.length > 0) {
    const periodDurations: Record<string, number> = { '凌晨': 0, '上午': 0, '下午': 0, '晚上': 0 }
    const totalDur = playSessions.reduce((sum, s) => sum + s.duration, 0)
    for (const s of playSessions) {
      if (!s.startTime) continue
      const hour = new Date(s.startTime).getHours()
      if (hour < 6) periodDurations['凌晨'] += s.duration
      else if (hour < 12) periodDurations['上午'] += s.duration
      else if (hour < 18) periodDurations['下午'] += s.duration
      else periodDurations['晚上'] += s.duration
    }
    const dominant = Object.entries(periodDurations).sort(([, a], [, b]) => b - a)[0]
    if (dominant && totalDur > 0) {
      const pct = Math.round((dominant[1] / totalDur) * 100)
      if (pct >= 60) {
        const label = dominant[0] === '凌晨' ? '凌晨夜猫子实锤' : dominant[0] === '晚上' ? '夜猫子实锤' : dominant[0] === '上午' ? '早起鸟实锤' : '下午茶实锤'
        insights.push({ emoji: dominant[0] === '凌晨' || dominant[0] === '晚上' ? '🌙' : '☀️', type: '规律', parts: [{ text: `${pct}%`, bold: true }, { text: `在${dominant[0]}刷的，${label}` }] })
      }
    }
  }

  // 4. Day-over-day comparison
  if (today && yesterday) {
    const diff = today.totalDuration - yesterday.totalDuration
    if (diff > 3600000) {
      insights.push({ emoji: '⚡', type: '对比', parts: [{ text: '比昨天多刷了' }, { text: `${Math.floor(diff / 3600000)}小时`, bold: true }, { text: '，昨天没刷够？' }] })
    } else if (diff < -3600000) {
      insights.push({ emoji: '🎯', type: '对比', parts: [{ text: '比昨天少刷了' }, { text: `${Math.floor(Math.abs(diff) / 3600000)}小时`, bold: true }, { text: '，昨天刷够了？' }] })
    }
  }

  // 5. Streak
  const sorted = [...heatmapData].sort((a, b) => b.date.localeCompare(a.date))
  let streak = 0
  for (const s of sorted) {
    if (s.totalDuration > 0) streak++
    else break
  }
  if (streak >= 5) {
    insights.push({ emoji: '🔥', type: '连续', parts: [{ text: '连续' }, { text: `${streak}天`, bold: true }, { text: '刷视频，停不下来' }] })
  }

  // Fill to at least 3 cards
  if (insights.length === 0) {
    insights.push({ emoji: '✨', type: '状态', parts: [{ text: '数据还不够多，再刷几天来看看' }] })
  }
  if (insights.length < 3) {
    insights.push({ emoji: '💡', type: '提示', parts: [{ text: '标记有用的视频，回头找更方便' }] })
  }
  if (insights.length < 3) {
    insights.push({ emoji: '📊', type: '数据', parts: [{ text: '坚持记录，发现你的刷视频规律' }] })
  }

  return insights.slice(0, 3)
}

export function DiscoveryCards({ today, yesterday, heatmapData, playSessions }: DiscoveryCardsProps) {
  const discoveries = discoverInsights(today, yesterday, heatmapData, playSessions)

  return (
    <div className="pref-section">
      <div className="card-tag">偏好发现</div>
      <div className="pref-grid">
        {discoveries.map((d, i) => (
          <div key={i} className="pref-card">
            <div className="pref-emoji">{d.emoji}</div>
            <div className="pref-type">{d.type}</div>
            <div className="pref-text">
              {d.parts.map((p, i) => p.bold ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
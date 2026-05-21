import type { DailySummary } from '@shared/types'

interface PosterPreviewProps {
  today: DailySummary | null
  date: string
}

function formatTime(ms: number): string {
  const totalMin = Math.floor(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h${m}m`
}

const CAT_COLORS: Record<string, string> = {
  '美食': '#FF69B4',
  '游戏': '#8A2BE2',
  '科技': '#00BFFF',
  '音乐': '#FF69B4',
  '知识': '#8A2BE2',
  '生活': '#00BFFF',
}

export function PosterPreview({ today, date }: PosterPreviewProps) {
  const duration = today?.totalDuration ?? 0
  const categories = today
    ? Object.entries(today.categoryBreakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([cat]) => cat)
    : []

  const handleGenerate = () => {
    const el = document.querySelector('.poster-preview') as HTMLElement
    if (!el) return
    import('html2canvas').then(({ default: html2canvas }) => {
      html2canvas(el, { backgroundColor: null, scale: 2 }).then(canvas => {
        const link = document.createElement('a')
        link.download = `videodigest-${new Date().toISOString().slice(0, 10)}.png`
        link.href = canvas.toDataURL()
        link.click()
      })
    })
  }

  return (
    <>
      <div className="card-tag">POSTER</div>
      <div className="poster-preview">
        <div className="p-title">刷会的都是自个儿的</div>
        <div className="p-time">{duration > 0 ? formatTime(duration) : '0m'}</div>
        <div className="p-sub">{date}</div>
        {categories.length > 0 && (
          <div className="p-cats">
            {categories.map(cat => (
              <span
                key={cat}
                className="p-cat"
                style={{
                  background: CAT_COLORS[cat]
                    ? `${CAT_COLORS[cat]}20`
                    : 'rgba(138,43,226,0.1)',
                  color: CAT_COLORS[cat] || '#8A2BE2',
                }}
              >
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>
      <button className="poster-btn" onClick={handleGenerate}>
        生成海报
      </button>
    </>
  )
}
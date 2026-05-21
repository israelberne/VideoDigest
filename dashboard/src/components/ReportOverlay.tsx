import { useEffect, useState } from 'react'
import type { WeeklyReport, MonthlyReport } from '@shared/types'
import { WeeklyReport as WeeklyReportComponent } from './WeeklyReport'
import { MonthlyReport as MonthlyReportComponent } from './MonthlyReport'

interface ReportOverlayProps {
  type: 'week' | 'month'
  weeklyReport: WeeklyReport | null
  monthlyReport: MonthlyReport | null
  isWeeklyFallback: boolean
  isMonthlyFallback: boolean
  onClose: () => void
  onRegenerate?: (type: 'week' | 'month') => void
}

export function ReportOverlay({
  type,
  weeklyReport,
  monthlyReport,
  isWeeklyFallback,
  isMonthlyFallback,
  onClose,
  onRegenerate,
}: ReportOverlayProps) {
  const [regenerating, setRegenerating] = useState(false)

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handlePoster = () => {
    const el = document.querySelector('.report-overlay-card') as HTMLElement
    if (!el) return
    import('html2canvas').then(({ default: html2canvas }) => {
      html2canvas(el, { backgroundColor: null, scale: 2 }).then(canvas => {
        const link = document.createElement('a')
        link.download = `videodigest-${type === 'week' ? 'weekly' : 'monthly'}-${new Date().toISOString().slice(0, 10)}.png`
        link.href = canvas.toDataURL()
        link.click()
      })
    })
  }

  const handleRegenerate = () => {
    setRegenerating(true)
    const msgType = type === 'week' ? 'GENERATE_WEEKLY_REPORT' : 'GENERATE_MONTHLY_REPORT'
    chrome.runtime.sendMessage({ type: msgType }, () => {
      onRegenerate?.(type)
      setRegenerating(false)
    })
  }

  const hasReport = (type === 'week' && weeklyReport) || (type === 'month' && monthlyReport)

  return (
    <div className="report-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="report-overlay-card">
        <div className="report-overlay-actions">
          <button className="report-overlay-close" onClick={onClose}>关闭</button>
          {hasReport && <button className="report-overlay-poster" onClick={handlePoster}>生成海报</button>}
          <button className="report-overlay-regen" onClick={handleRegenerate} disabled={regenerating}>
            {regenerating ? '生成中…' : '重新生成'}
          </button>
        </div>

        {type === 'week' && weeklyReport && (
          <WeeklyReportComponent report={weeklyReport} isFallback={isWeeklyFallback} />
        )}
        {type === 'month' && monthlyReport && (
          <MonthlyReportComponent report={monthlyReport} isFallback={isMonthlyFallback} />
        )}

        {!hasReport && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            数据不足，再刷几天来看看
          </div>
        )}
      </div>
    </div>
  )
}
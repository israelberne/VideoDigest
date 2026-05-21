import type { WeeklyReport as WeeklyReportType } from '@shared/types'

interface WeeklyReportProps {
  report: WeeklyReportType
  isFallback?: boolean
}

function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m}分钟`
  if (m === 0) return `${h}小时`
  return `${h}h${m}m`
}

const CAT_COLORS = ['#FF69B4', '#8A2BE2', '#00BFFF']

export function WeeklyReport({ report, isFallback }: WeeklyReportProps) {
  const wowText = report.weekOverWeekPercent !== null
    ? report.weekOverWeekPercent > 0
      ? `▲ ${report.weekOverWeekPercent}% 较上周`
      : report.weekOverWeekPercent < 0
        ? `▼ ${Math.abs(report.weekOverWeekPercent)}% 较上周`
        : '与上周持平'
    : null

  return (
    <>
      <div className="card-tag">WEEKLY</div>
      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>
        本周总结
      </div>

      <div className="report-stats">
        <div className="report-stat-item">
          <div className="report-stat-val">{formatDuration(report.totalDuration)}</div>
          <div className="report-stat-label">总时长</div>
        </div>
        <div className="report-stat-item">
          <div className="report-stat-val">{formatDuration(report.dailyAvg)}</div>
          <div className="report-stat-label">日均</div>
        </div>
        <div className="report-stat-item">
          <div className="report-stat-val">{report.sessionCount}</div>
          <div className="report-stat-label">个视频</div>
        </div>
      </div>

      {report.topCategories.length > 0 && (
        <div className="report-top-cats">
          {report.topCategories.map((tc, i) => (
            <div key={tc.category} className="report-cat-row">
              <span className="report-cat-name">{tc.category}</span>
              <div className="report-cat-bar-wrap">
                <div
                  className="report-cat-bar"
                  style={{
                    width: `${tc.percent}%`,
                    background: `linear-gradient(135deg, ${CAT_COLORS[i % CAT_COLORS.length]}, ${CAT_COLORS[(i + 1) % CAT_COLORS.length]})`,
                  }}
                />
              </div>
              <span className="report-cat-pct">{tc.percent}%</span>
            </div>
          ))}
        </div>
      )}

      <div className="report-meta-row">
        <span>最活跃：{report.mostActiveDay.slice(5)}</span>
        {wowText && (
          <span className={`time-delta ${report.weekOverWeekPercent !== null && report.weekOverWeekPercent > 0 ? 'up' : report.weekOverWeekPercent !== null && report.weekOverWeekPercent < 0 ? 'down' : 'flat'}`}>
            {wowText}
          </span>
        )}
      </div>

      {isFallback && (
        <div className="report-fallback-note">
          实时计算，完整报告将于周一自动生成
        </div>
      )}
    </>
  )
}
import { useState, useEffect } from 'react'
import { useDailyData } from './hooks/useDailyData'
import { useTheme } from './hooks/useTheme'
import { TodayStats } from './components/TodayStats'
import { CategoryBreakdown } from './components/CategoryBreakdown'
import { Heatmap } from './components/Heatmap'
import { DiscoveryCards } from './components/DiscoveryCards'
import { BookmarkList } from './components/BookmarkList'
import { PosterPreview } from './components/PosterPreview'
import { ReportOverlay } from './components/ReportOverlay'
import { Onboarding } from './components/Onboarding'

const PLATFORMS = ['全部', 'B站', '抖音', '快手', '小红书']

export default function App() {
  const { theme, toggle } = useTheme()
  const { today, yesterday, heatmapData, bookmarks, weeklyReport, monthlyReport, isWeeklyFallback, isMonthlyFallback, reloadReports, playSessions } = useDailyData()
  const [activePlatform, setActivePlatform] = useState('全部')
  const [activeReport, setActiveReport] = useState<'week' | 'month' | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    const hasData = today !== null || (heatmapData && heatmapData.some(d => d.totalDuration > 0))
    if (!hasData) setShowOnboarding(true)
  }, [today, heatmapData])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const todayDuration = today?.totalDuration ?? 0
  const yesterdayDuration = yesterday?.totalDuration ?? null
  const sessionCount = today?.sessionCount ?? 0
  const categoryBreakdown = today?.categoryBreakdown ?? {}

  const now = new Date()
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`

  return (
    <>
      {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)} />}

      {!showOnboarding && (
      <>
      {/* 背景装饰 */}
      <div className="bg-bubble b1" />
      <div className="bg-bubble b2" />
      <div className="bg-bubble b3" />
      <div className="bg-bubble b4" />
      <div className="bg-bubble b5" />
      <div className="star-deco s1">✦</div>
      <div className="star-deco s2">✦</div>
      <div className="star-deco s3">✦</div>
      <div className="star-deco s4">✦</div>
      <div className="star-deco s5">✦</div>
      <div className="star-deco s6">✦</div>

      <div className="dashboard">
        {/* Hero */}
        <section className="hero-section">
          <div>
            <h1 className="hero-title">
              刷会的都是<span className="dim">自个儿的</span>
              <span className="star"> ✦</span>
            </h1>
          </div>
          <div className="hero-meta">
            <div className="date">{dateStr}</div>
            <div className="tagline"><em>Video Digest</em></div>
          </div>
        </section>

        {/* 平台标签 + 报告按钮 */}
        <div className="platform-row">
          {PLATFORMS.map(p => (
            <button
              key={p}
              className={`platform-chip${activePlatform === p ? ' active' : ''}`}
              onClick={() => setActivePlatform(p)}
            >
              {p}
            </button>
          ))}
          <button
            className={`platform-chip${activeReport === 'week' ? ' active' : ''}`}
            onClick={() => setActiveReport(activeReport === 'week' ? null : 'week')}
          >
            周报
          </button>
          <button
            className={`platform-chip${activeReport === 'month' ? ' active' : ''}`}
            onClick={() => setActiveReport(activeReport === 'month' ? null : 'month')}
          >
            月报
          </button>
          <button
            className="platform-chip"
            onClick={toggle}
            style={{ marginLeft: 'auto' }}
          >
            {theme === 'dark' ? '☀️ 日间' : '🌙 夜间'}
          </button>
        </div>

        {/* 主区域三栏 */}
        <div className="main-area">
          {/* 左栏 */}
          <div className="card">
            <TodayStats duration={todayDuration} yesterdayDuration={yesterdayDuration} sessionCount={sessionCount} platformBreakdown={today?.platformBreakdown} activePlatform={activePlatform} />
            <CategoryBreakdown breakdown={categoryBreakdown} totalDuration={todayDuration} />
          </div>

          {/* 中栏 */}
          <div className="card">
            <Heatmap data={heatmapData} />
            <DiscoveryCards today={today} yesterday={yesterday} heatmapData={heatmapData} playSessions={playSessions} />
          </div>

          {/* 右栏 */}
          <div className="right-col">
            <div className="card" style={{ flex: 1 }}>
              <BookmarkList bookmarks={bookmarks} totalVideos={sessionCount} activePlatform={activePlatform} />
            </div>
            <div className="card poster-section">
              <PosterPreview today={today} date={dateStr} />
            </div>
          </div>
        </div>
      </div>

      {/* 报告覆盖面板 */}
      {activeReport && (
        <ReportOverlay
          type={activeReport}
          weeklyReport={weeklyReport}
          monthlyReport={monthlyReport}
          isWeeklyFallback={isWeeklyFallback}
          isMonthlyFallback={isMonthlyFallback}
          onClose={() => setActiveReport(null)}
          onRegenerate={() => { reloadReports() }}
        />
      )}
      </>
      )}
    </>
  )
}
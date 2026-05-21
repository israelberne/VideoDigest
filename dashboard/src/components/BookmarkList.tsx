import type { Bookmark, Platform } from '@shared/types'

interface BookmarkListProps {
  bookmarks: Bookmark[]
  totalVideos: number
  activePlatform?: string
}

const PLATFORM_LABELS: Record<string, string> = {
  bilibili: 'B站',
  douyin: '抖音',
  kuaishou: '快手',
  xiaohongshu: '小红书',
}

const PLATFORM_MAP: Record<string, Platform> = {
  'B站': 'bilibili',
  '抖音': 'douyin',
  '快手': 'kuaishou',
  '小红书': 'xiaohongshu',
}

export function BookmarkList({ bookmarks, totalVideos, activePlatform }: BookmarkListProps) {
  const platformKey = activePlatform && activePlatform !== '全部' ? PLATFORM_MAP[activePlatform] : null
  const filtered = platformKey ? bookmarks.filter(b => b.platform === platformKey) : bookmarks
  const display = filtered.slice(0, 3)
  const ratio = totalVideos > 0 ? Math.min((filtered.length / totalVideos) * 100, 100) : 0

  return (
    <>
      <div className="card-tag">BOOKMARKS</div>

      <div className="bm-header">
        <div className="bm-ratio-bar">
          <div className="bm-ratio-visual">
            <div className="bm-ratio-fill" style={{ width: `${ratio}%` }} />
          </div>
          <div className="bm-ratio-text">
            <strong>{filtered.length}</strong> / {totalVideos} 有用
          </div>
        </div>
      </div>

      <div className="bm-list">
        {display.map(bm => (
          <div key={bm.id} className="bm-item">
            <span className="bm-star">★</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <a href={bm.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'var(--text-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                {bm.title}
              </a>
              {bm.note && <div className="bm-note">{bm.note}</div>}
            </div>
            <span className="bm-source">{PLATFORM_LABELS[bm.platform] || bm.platform}</span>
          </div>
        ))}
      </div>

      <div className="bm-comment">看了 {totalVideos} 个视频，只标记了 {bookmarks.length} 个有用的</div>
    </>
  )
}
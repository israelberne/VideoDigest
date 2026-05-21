import type { DailySummary, PlaySession } from '@shared/types'

function localDate(d?: Date): string {
  const date = d || new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function today(): string {
  return localDate()
}

function yesterday(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return localDate(d)
}

function formatDuration(ms: number): { value: string; unit: string } {
  const totalMinutes = Math.floor(ms / 60000)
  if (totalMinutes < 1) return { value: '<1', unit: '分钟' }
  if (totalMinutes < 60) return { value: String(totalMinutes), unit: '分钟' }
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (minutes === 0) return { value: String(hours), unit: '小时' }
  return { value: `${hours}h${minutes}m`, unit: '' }
}

function formatDayOverDay(
  todayDuration: number,
  yesterdayDuration: number | null,
): string {
  if (yesterdayDuration === null) {
    return '<span class="flat">— 无昨日数据</span>'
  }

  if (yesterdayDuration === 0) {
    if (todayDuration === 0) return '<span class="flat">稳定发挥</span>'
    return '<span class="up">从零开始！</span>'
  }

  const percent = Math.round(((todayDuration - yesterdayDuration) / yesterdayDuration) * 100)

  if (percent > 0) {
    return `<span class="up">▲ ${percent}% 比昨天多，昨天没刷够？</span>`
  }
  if (percent < 0) {
    return `<span class="down">▼ ${Math.abs(percent)}% 比昨天少，昨天刷够了？</span>`
  }
  return '<span class="flat">稳定发挥</span>'
}

async function render() {
  const content = document.getElementById('content')!

  const [todayResult, yesterdayResult] = await Promise.all([
    chrome.storage.local.get(`dailySummary:${today()}`),
    chrome.storage.local.get(`dailySummary:${yesterday()}`),
  ])

  let todaySummary: DailySummary | null = (todayResult[`dailySummary:${today()}`] as DailySummary | undefined) || null
  const yesterdaySummary: DailySummary | null = (yesterdayResult[`dailySummary:${yesterday()}`] as DailySummary | undefined) || null

  // Fallback: if dailySummary hasn't been generated yet, compute from playSessions
  let todayDuration = todaySummary?.totalDuration || 0
  let sessionCount = todaySummary?.sessionCount || 0
  let categoryBreakdown = todaySummary?.categoryBreakdown || {}

  if (!todaySummary) {
    const key = `playSessions:${today()}`
    const result = await chrome.storage.local.get(key)
    const sessions = (result[key] as PlaySession[] | undefined) || []
    if (sessions.length > 0) {
      todayDuration = sessions.reduce((sum, s) => sum + s.duration, 0)
      sessionCount = new Set(sessions.map(s => s.videoId)).size
      categoryBreakdown = {}
      for (const s of sessions) {
        categoryBreakdown[s.category] = (categoryBreakdown[s.category] || 0) + s.duration
      }
    }
  }

  // Check if current tab is a B站 video page
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const isBilibili = !!tab?.url?.includes('bilibili.com')

  if (todayDuration === 0) {
    content.innerHTML = `
      <div class="no-data">今天还没刷视频呢，去刷会儿？</div>
      ${!isBilibili ? '<div class="no-data" style="font-size:11px;margin-top:-8px;">当前页面不支持采集</div>' : ''}
      <div class="divider"></div>
      <div class="actions">
        ${!isBilibili ? '<button class="btn btn-bookmark" id="openBilibili">打开B站开始追踪</button>' : ''}
        <button class="btn btn-primary" id="openDashboard">打开 Dashboard</button>
      </div>
    `
    bindActions()
    return
  }

  const { value, unit } = formatDuration(todayDuration)
  const dodHtml = formatDayOverDay(todayDuration, yesterdaySummary?.totalDuration ?? null)

  const topCategory = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b - a)[0]

  content.innerHTML = `
    <div class="time-section">
      <div class="time-label">今天又刷了</div>
      <div class="time-value">${value}<span class="unit">${unit}</span></div>
    </div>
    <div class="day-over-day">${dodHtml}</div>
    <div class="stats-row">
      <div class="stat-item">
        <div class="stat-value">${sessionCount}</div>
        <div class="stat-label">个视频</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${topCategory ? escapeHtml(topCategory[0]) : '—'}</div>
        <div class="stat-label">最爱分类</div>
      </div>
    </div>
    <div class="divider"></div>
    <div class="actions">
      <button class="btn btn-bookmark" id="bookmarkBtn">${isBilibili ? '⭐ 标记当前视频有用' : '⭐ 仅在B站视频页可用'}</button>
      ${!isBilibili ? '<button class="btn btn-bookmark" id="openBilibili">打开B站开始追踪</button>' : ''}
      <button class="btn btn-primary" id="openDashboard">打开 Dashboard</button>
    </div>
  `
  bindActions()
  if (isBilibili) checkBookmarkStatus()
  else {
    const btn = document.getElementById('bookmarkBtn') as HTMLButtonElement | null
    if (btn) btn.disabled = true
  }
}

async function checkBookmarkStatus() {
  const btn = document.getElementById('bookmarkBtn') as HTMLButtonElement | null
  if (!btn) return

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.url || !tab.url.includes('bilibili.com')) {
    btn.textContent = '⭐ 仅在B站视频页可用'
    btn.disabled = true
    return
  }

  const videoId = extractBilibiliVideoId(tab.url)
  if (!videoId) {
    btn.textContent = '⭐ 未检测到视频'
    btn.disabled = true
    return
  }

  const result = await chrome.storage.local.get('bookmarks')
  const bookmarks = (result.bookmarks as Array<{ platform: string; videoId: string }> | undefined) || []
  const isBookmarked = bookmarks.some((b) => b.platform === 'bilibili' && b.videoId === videoId)

  if (isBookmarked) {
    btn.textContent = '⭐ 已标记有用'
    btn.classList.add('bookmarked')
    btn.disabled = true
  }
}

function extractBilibiliVideoId(url: string): string | null {
  try {
    const pathname = new URL(url).pathname
    const match = pathname.match(/\/video\/(BV[\w]+)/)
    if (match) return match[1]
    const urlObj = new URL(url)
    const aid = urlObj.searchParams.get('aid')
    if (aid) return `av${aid}`
    return null
  } catch {
    return null
  }
}

function bindActions() {
  const dashboardBtn = document.getElementById('openDashboard')
  dashboardBtn?.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/index.html') })
  })

  const bilibiliBtn = document.getElementById('openBilibili')
  bilibiliBtn?.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://www.bilibili.com' })
  })

  const bookmarkBtn = document.getElementById('bookmarkBtn') as HTMLButtonElement | null
  bookmarkBtn?.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.url || !tab.url.includes('bilibili.com')) return

    const videoId = extractBilibiliVideoId(tab.url)
    if (!videoId) return

    const title = tab.title || '未知标题'
    const bookmark = {
      id: `bm_${Date.now()}`,
      platform: 'bilibili' as const,
      videoId,
      title,
      url: tab.url,
      bookmarkedAt: Date.now(),
    }

    chrome.runtime.sendMessage({ type: 'BOOKMARK_ADD', data: bookmark }, (response) => {
      if (response?.ok) {
        bookmarkBtn.textContent = '⭐ 已标记有用'
        bookmarkBtn.classList.add('bookmarked')
        bookmarkBtn.disabled = true
        showNoteInput(videoId)
      } else if (response?.error === 'ALREADY_BOOKMARKED') {
        bookmarkBtn.textContent = '⭐ 已标记有用'
        bookmarkBtn.classList.add('bookmarked')
        bookmarkBtn.disabled = true
      }
    })
  })
}

function showNoteInput(videoId: string) {
  const noteArea = document.getElementById('noteArea')
  if (!noteArea) return
  noteArea.style.display = 'block'
  const noteInput = document.getElementById('noteInput') as HTMLInputElement | null
  const noteSubmit = document.getElementById('noteSubmit')
  noteSubmit?.addEventListener('click', () => {
    const note = noteInput?.value?.trim() || ''
    if (note) {
      chrome.runtime.sendMessage({
        type: 'BOOKMARK_ADD_NOTE',
        data: { platform: 'bilibili', videoId, note },
      })
    }
    noteArea.style.display = 'none'
  })
}

render()
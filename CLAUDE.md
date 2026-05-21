# VideoDigest — 刷会的都是自个儿的

## 产品定位

视频消费追踪工具，不是防沉迷工具。核心理念：让你知道刷了什么、学到了什么，更好地认识自己。

语气基调：开玩笑、整活儿，弱化说教感和负罪感。

## 技术栈

- Chrome Extension（Manifest V3）— 采集层
- 独立网页 Dashboard（Vite + React + TypeScript）— 展示层
- 数据存储：`chrome.storage.local`，纯浏览器内闭环，不需要后端服务

## 功能列表

1. 今日刷视频时长（监听 `<video>` 元素 playing/pause 事件累计真实播放时长）
2. 每日内容分类总结（含图片海报生成，html2canvas 或 dom-to-image）
3. 日环比时长变化
4. 30 天热力图
5. 偏好发现（新兴趣、趋势变化、时段规律分析）
6. 周报/月报（覆盖面板展示，含 fallback 计算，支持海报生成和手动重新生成）
7. 收藏/标记（插件内一键标记"有用"，Alt+S 快捷键，支持备注，通过 Service Worker 消息通信，含去重）
8. 非 B站页面 Popup 提示（显示"当前页面不支持采集"和"打开B站"按钮）

## 项目结构

```
VideoDigest/
├── extension/            # Chrome 插件（采集层）
│   ├── manifest.json     # Manifest V3 配置（含 Alt+S 快捷键命令）
│   ├── vite.config.ts    # 插件构建配置（自动复制 manifest.json）
│   ├── background/
│   │   └── service-worker.ts  # 消息监听、定时汇总、数据清理、快捷键处理
│   ├── content/
│   │   ├── bilibili.ts   # B站 Content Script（BV号提取、MutationObserver）
│   │   └── shared/
│   │       ├── tracker.ts     # VideoTracker — video 元素播放时长累计
│   │       └── extractor.ts   # BilibiliCategoryExtractor — 分类提取
│   ├── lib/
│   │   ├── storage.ts    # chrome.storage CRUD（sessions/summary/bookmarks/prefs/cleanup/note更新）
│   │   ├── summarizer.ts # 会话汇总 + 日环比计算
│   │   ├── storage.test.ts
│   │   └── summarizer.test.ts
│   └── popup/
│       ├── popup.html    # 插件弹窗 UI（含备注输入区域）
│       └── popup.ts      # 今日时长、日环比、收藏标记+备注、非B站提示、打开 Dashboard
├── dashboard/            # 独立网页（展示层）
│   ├── index.html
│   └── src/
│       ├── App.tsx       # 主布局（Hero + 平台标签 + 三栏 + 背景装饰 + Onboarding）
│       ├── main.tsx
│       ├── components/
│       │   ├── TodayStats.tsx      # 今日时长 + 日环比 + 视频数量 + 平台过滤
│       │   ├── CategoryBreakdown.tsx # 分类占比条 + 专属洞察文案
│       │   ├── Heatmap.tsx         # 30 天热力图 + 统计行（最爱刷的星期）
│       │   ├── DiscoveryCards.tsx  # 偏好发现卡片（新兴趣+趋势+时段分析）
│       │   ├── DayOverDay.tsx      # 日环比变化展示
│       │   ├── WeeklyReport.tsx    # 周报组件
│       │   ├── MonthlyReport.tsx   # 月报组件
│       │   ├── ReportOverlay.tsx   # 报告覆盖面板（海报生成+手动重新生成）
│       │   ├── BookmarkList.tsx    # 收藏列表（动态 totalVideos + 平台过滤 + 备注显示）
│       │   ├── PosterPreview.tsx   # 海报预览 + 生成下载（含日期）
│       │   └── Onboarding.tsx      # 新用户引导
│       ├── hooks/
│       │   ├── useDailyData.ts  # today/yesterday/heatmapData/bookmarks/weeklyReport/monthlyReport/playSessions/reloadReports
│       │   └── useTheme.ts      # theme/toggle（日/夜切换）
│       ├── lib/
│       │   ├── storage.ts       # Dashboard 端 storage 读取（含 getPlaySessions、report fallback 计算）
│       │   ├── poster.ts        # html2canvas 海报生成
│       │   └── mock.ts          # 开发用 mock 数据（含 mockPlaySessions）
│       └── styles/
│           ├── global.css       # 全局样式 + 所有组件 CSS class
│           ├── theme-dark.css   # Y2K 夜间 CSS 变量
│           └── theme-light.css  # Y2K 日间 CSS 变量
├── shared/               # 插件和 Dashboard 共用的类型和常量
│   ├── types.ts          # PlaySession, DailySummary, Bookmark, Discovery, UserPreferences 等
│   └── constants.ts      # BILIBILI_PARTITION_MAP, MVP_PLATFORMS, DATA_RETENTION_DAYS, SUMMARY_INTERVAL_MS
├── docs/
│   ├── prd.md            # 产品需求文档（9 功能 + 37 测试用例）
│   ├── task-plan.md      # 开发任务计划（6 里程碑 20 任务，P1 已完成）
│   └── visual-design.md  # 视觉设计规范
├── README.md             # 项目说明（含截图）
└── CLAUDE.md             # 本文件
```

## 编码规范

- 中文写文档和用户可见文案，代码标识符用英文
- TypeScript strict mode，不使用 any
- CSS 颜色统一用 CSS 变量（定义在 `:root`），不硬编码 hex
- 提交信息格式：`type(scope): description`（feat/fix/docs/refactor）
- 密钥、token 不进代码、不进 commit、不进日志
- 不注释掉报错或加绕过标记，找根本原因
- 只改必须改的，不顺手"优化"旁边的代码

## 视觉设计规范

Y2K 数字风（2000 年初泡泡文化 + 银色金属质感 + 圆润字体），日/夜双主题。

**泡泡糖三色**（日夜间共用）：
- 泡泡粉 `#FF69B4` — 增长标记、收藏星标、洞察高亮
- 紫罗兰 `#8A2BE2` — 渐变中间色、来源标签
- 电光蓝 `#00BFFF` — 减少标记、渐变尾色

**夜间模式**（`data-theme='dark'`）：
- 背景：`#0D0B1A` → `#1A0E3A` → `#0A0A2E` 渐变
- 卡片：`rgba(20,16,40,0.85)` + 冷银色金属边框
- 文字：`#F0F0F8` / `#B8B8D4` / `#7A7A9E`
- 数字/标题：银色渐变 `#C0C0C0→#E8E8E8→#A8A8C0→#E0E0F0`

**日间模式**（`data-theme='light'`）：
- 背景：`#F8F4FF` → `#F0E0FF` → `#E8F0FF` 渐变
- 卡片：`rgba(255,255,255,0.82)` + 暖紫银色金属边框
- 文字：`#2D2044` / `#5C4D7A` / `#9A8DB8`
- 数字/标题：泡泡糖渐变 `#8A2BE2→#FF69B4→#00BFFF`

字体：Quicksand（数据/标题）+ Noto Sans SC（中文正文）+ Space Mono（等宽元数据）

文案语气示例：
| 功能 | 写法 |
|------|------|
| 今日时长 | 今天又刷了 3 小时 42 分，学到了不少吧？ |
| 日环比 | 比昨天多刷了 28%，昨天没刷够？ |
| 内容分类 | 你最爱的还是吃——美食占 35% |
| 偏好发现 | 你最近迷上了修驴蹄子，连续 5 天了 |
| 收藏标记 | 看了 X 个视频，只标记了 Y 个有用的 |

禁止出现的语气：说教、负罪感、限额提醒、社交对比

## 开发流程

### 插件开发
1. `npm run dev:extension` — 启动插件 watch 构建
2. Chrome 加载未打包扩展（`chrome://extensions` → 开发者模式 → 加载 `dist/extension/`）
3. 在 B站刷视频验证采集逻辑
4. `npm run build:extension` — 构建生产版本

### Dashboard 开发
1. `npm run dev:dashboard` — 启动 Vite 开发服务器（默认 :5173）
2. 无 chrome.storage 时自动使用 mock 数据
3. `npm run build:dashboard` — 构建生产版本

### 全量验证
1. `npm run build` — 同时构建插件和 Dashboard
2. `npm run test` — 运行测试套件（Vitest）
3. `npx tsc --noEmit` — TypeScript 类型检查

## 测试规范

- 单元测试：Vitest，覆盖分类算法、时长计算、偏好发现逻辑
- 端到端测试：Playwright，验证 Dashboard 页面渲染和交互
- 插件测试：手动在浏览器中验证各平台采集逻辑（暂无自动化方案）
- 测试文件命名：`*.test.ts` / `*.spec.ts`
- 测试目录：与源码同目录（`src/**/*.test.ts`）

## 平台优先级

1. B站 — 最容易验证，有 Web API
2. 抖音、快手、小红书 — 后续逐个接入，浏览器插件采集方案

## 红线

- 不做刷视频限额/提醒功能
- 不做社交对比（"你比 80% 的用户刷得少"）
- 不做 AI 总结视频内容（成本高、延迟大，标题+分类够用）
- 不存储敏感凭证
- 不需要后端服务（纯浏览器本地闭环）
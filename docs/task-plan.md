# VideoDigest 开发任务规划

> 按 PRD 里程碑拆解，每个任务可独立验证。前置依赖未完成则不启动。

## 当前进度（2026-05-21 更新）

- M1 核心采集：**全部完成**（T1-T6）
- M2 Dashboard：**全部完成**（T1-T7）
- M3 收藏与海报：**全部完成**（T1-T4）
- M4 周报月报：**全部完成**（T1-T2）
- P0 功能修复：**全部完成**
- 端到端 bug 修复：**完成**
- P1 功能补齐：未启动（6 个任务）
- M5 多平台：未启动（需 B站稳定达标）
- M6 全平台：未启动

**测试**：53 个单元测试全部通过。**构建**：extension + dashboard 均通过。

---

## M1 核心采集（仅 B站）

> 交付：B站播放时长追踪 + 分类提取 + 日环比，Popup 显示今日时长

### M1-T1 项目脚手架

| 项 | 内容 |
|----|------|
| 目标 | 搭建可运行的 monorepo 开发环境 |
| 任务 | 1) 初始化 npm 项目，配置 TypeScript strict mode<br>2) 配置 Vite 构建（extension 和 dashboard 两套）<br>3) 配置 ESLint + Vitest<br>4) 创建 shared/types.ts（PlaySession, DailySummary, Bookmark, Platform 等类型）<br>5) 创建 shared/constants.ts（分类表、平台列表）<br>6) 配置 package.json scripts（dev:extension, dev:dashboard, build, test, lint） |
| 验证 | `npm run build` 两个产物均生成，`npm run test` 通过，`npm run lint` 无报错 |
| 依赖 | 无 |

### M1-T2 B站 Content Script — 时长追踪

| 项 | 内容 |
|----|------|
| 目标 | 在 B站页面自动追踪视频播放时长 |
| 任务 | 1) 编写 content/shared/tracker.ts — 通用 `<video>` 播放时长追踪器<br>&nbsp;&nbsp;&nbsp;- 监听 playing/pause/ended 事件<br>&nbsp;&nbsp;&nbsp;- 页面 visibilitychange 时暂停计时<br>&nbsp;&nbsp;&nbsp;- 同页面多个 `<video>` 分别追踪<br>2) 编写 content/bilibili.ts — B站适配<br>&nbsp;&nbsp;&nbsp;- 注入 tracker 到 B站视频页<br>&nbsp;&nbsp;&nbsp;- 提取视频 ID（BV号）<br>&nbsp;&nbsp;&nbsp;- 提取视频标题<br>3) 编写单元测试<br>&nbsp;&nbsp;&nbsp;- 播放/暂停累计<br>&nbsp;&nbsp;&nbsp;- 页面隐藏时暂停<br>&nbsp;&nbsp;&nbsp;- 多 video 元素并存 |
| 验证 | Chrome 加载未打包扩展 → B站播放视频 → console 输出时长记录，暂停不计入，切换标签页暂停计时 |
| 依赖 | M1-T1 |

### M1-T3 B站 Content Script — 分类提取

| 项 | 内容 |
|----|------|
| 目标 | 从 B站页面提取视频分类信息 |
| 任务 | 1) 编写 content/shared/extractor.ts — 通用分类提取接口<br>2) 在 bilibili.ts 中实现 B站分类提取<br>&nbsp;&nbsp;&nbsp;- 从视频页 DOM 提取分区名（如"美食"）<br>&nbsp;&nbsp;&nbsp;- 从视频页 DOM 提取 tag<br>&nbsp;&nbsp;&nbsp;- 分区名 → 预设分类映射（如"单机游戏"→"游戏"）<br>3) 编写单元测试<br>&nbsp;&nbsp;&nbsp;- 各分区名映射正确<br>&nbsp;&nbsp;&nbsp;- 无分区时归"其他"<br>&nbsp;&nbsp;&nbsp;- tag 提取逻辑 |
| 验证 | B站播放不同分区视频 → console 输出分类名，映射正确，无分类时显示"其他" |
| 依赖 | M1-T1 |

### M1-T4 Service Worker — 数据存储与汇总

| 项 | 内容 |
|----|------|
| 目标 | Content Script 采集的数据写入 chrome.storage，定时汇总 |
| 任务 | 1) 编写 lib/storage.ts — chrome.storage 读写封装<br>&nbsp;&nbsp;&nbsp;- savePlaySession / getPlaySessions<br>&nbsp;&nbsp;&nbsp;- saveDailySummary / getDailySummary<br>&nbsp;&nbsp;&nbsp;- 90 天自动清理逻辑<br>2) 编写 background/service-worker.ts<br>&nbsp;&nbsp;&nbsp;- 监听 Content Script 消息，写入 playSession<br>&nbsp;&nbsp;&nbsp;- 定时（5min）将 playSessions 聚合为 dailySummary<br>&nbsp;&nbsp;&nbsp;- 计算日环比<br>3) 编写单元测试<br>&nbsp;&nbsp;&nbsp;- 存储读写<br>&nbsp;&nbsp;&nbsp;- 汇总计算<br>&nbsp;&nbsp;&nbsp;- 90 天清理 |
| 验证 | B站刷视频 → chrome.storage.local 查看 → playSessions 和 dailySummary 数据正确，日环比计算正确 |
| 依赖 | M1-T2, M1-T3 |

### M1-T5 插件 Popup

| 项 | 内容 |
|----|------|
| 目标 | 点击插件图标显示今日摘要 |
| 任务 | 1) 编写 popup/popup.html + popup.tsx + popup.css<br>&nbsp;&nbsp;&nbsp;- 显示今日时长（从 storage 读取 dailySummary）<br>&nbsp;&nbsp;&nbsp;- 显示日环比变化<br>&nbsp;&nbsp;&nbsp;- "标记当前视频有用"按钮（F7 占位，M3 实现）<br>&nbsp;&nbsp;&nbsp;- "打开 Dashboard"按钮<br>2) 配置 manifest.json 的 popup 入口 |
| 验证 | B站刷视频后 → 点击插件图标 → Popup 显示正确时长和环比，非 B站页面显示"当前页面不支持采集" |
| 依赖 | M1-T4 |

### M1-T6 manifest.json 与构建配置

| 项 | 内容 |
|----|------|
| 目标 | 完整的 Manifest V3 配置，可打包安装 |
| 任务 | 1) 编写 manifest.json<br>&nbsp;&nbsp;&nbsp;- permissions: storage, activeTab<br>&nbsp;&nbsp;&nbsp;- host_permissions: *.bilibili.com<br>&nbsp;&nbsp;&nbsp;- content_scripts 匹配 B站 URL<br>&nbsp;&nbsp;&nbsp;- background service_worker 入口<br>&nbsp;&nbsp;&nbsp;- action popup 入口<br>2) 配置 Vite 构建产物结构（manifest.json 在根目录，scripts 在对应子目录） |
| 验证 | `npm run build:extension` → Chrome 加载未打包扩展 → B站刷视频 → 数据采集正常 → Popup 正常显示 |
| 依赖 | M1-T5 |

**M1 验收**：M1-T6 完成后，执行 F1 全部测试用例（F1-01 ~ F1-08）、F2-01 ~ F2-06、F3-01 ~ F3-05、P-01 ~ P-04，全部通过。

---

## M2 Dashboard

> 交付：热力图 + 偏好发现 + 平台切换 + 日/夜间模式

### M2-T1 Dashboard 脚手架 + 数据层

| 项 | 内容 |
|----|------|
| 目标 | 可运行的 Dashboard 开发环境，数据读取 hooks 就绪 |
| 任务 | 1) 初始化 Vite + React + TypeScript 项目（dashboard/）<br>2) 编写 lib/storage.ts — Dashboard 端读取 chrome.storage<br>3) 编写 hooks/useDailyData.ts<br>4) 编写 hooks/useHeatmapData.ts<br>5) 编写 hooks/useTheme.ts |
| 验证 | `npm run dev:dashboard` 启动 → 页面可访问 → hooks 能从 storage 读取数据（mock 数据验证） |
| 依赖 | M1-T4（存储结构确定后） |

### M2-T2 日/夜间模式主题系统

| 项 | 内容 |
|----|------|
| 目标 | CSS 变量驱动的双主题切换 |
| 任务 | 1) 编写 styles/theme-dark.css — 夜间模式变量（基于 final-b-y2k-digital.html）<br>2) 编写 styles/theme-light.css — 日间模式变量（基于 final-b-y2k-digital-morning.html）<br>3) 编写 styles/global.css — 布局和组件基础样式<br>4) 编写 ThemeToggle.tsx — 切换按钮<br>5) 实现 useTheme.ts — 默认跟随系统，手动切换后记住偏好 |
| 验证 | 切换按钮点击 → 所有颜色/背景/边框/文字同步变化 → 刷新后保持选择 → F9-01 ~ F9-05 通过 |
| 依赖 | M2-T1 |

### M2-T3 HeroSection + PlatformFilter

| 项 | 内容 |
|----|------|
| 目标 | 顶部标题区 + 平台切换标签 |
| 任务 | 1) 编写 HeroSection.tsx — 标题 + 日期 + 标语<br>2) 编写 PlatformFilter.tsx — 胶囊标签行<br>&nbsp;&nbsp;&nbsp;- MVP 仅显示"全部"和"B站"<br>&nbsp;&nbsp;&nbsp;- active 态渐变底 + 发光阴影<br>3) 平台切换状态提升到 App 层，传递给所有子组件 |
| 验证 | 页面渲染正确 → 点击"B站"→ 所有数据模块按 B站过滤 → 点击"全部"恢复汇总 |
| 依赖 | M2-T2 |

### M2-T4 TimeDisplay + CategoryBar

| 项 | 内容 |
|----|------|
| 目标 | 左栏：时长展示 + 分类堆叠条 + 洞察卡片 |
| 任务 | 1) 编写 TimeDisplay.tsx<br>&nbsp;&nbsp;&nbsp;- 超大时长数字 + 日环比胶囊<br>&nbsp;&nbsp;&nbsp;- 渐变色适配双主题<br>2) 编写 CategoryBar.tsx<br>&nbsp;&nbsp;&nbsp;- 堆叠渐变条 + 图例 + 百分比<br>&nbsp;&nbsp;&nbsp;- 洞察卡片（左侧粉边框 + 渐变底）<br>3) 对接 useDailyData |
| 验证 | 时长数字正确 → 日环比文案正确 → 分类条比例正确 → 洞察文案生成 → 双主题下视觉正常 |
| 依赖 | M2-T3 |

### M2-T5 HeatmapGrid

| 项 | 内容 |
|----|------|
| 目标 | 30 天热力图 + 统计行 |
| 任务 | 1) 编写 HeatmapGrid.tsx<br>&nbsp;&nbsp;&nbsp;- 7×5 网格，5 级泡泡糖渐变色阶<br>&nbsp;&nbsp;&nbsp;- hover 放大 + tooltip（日期+时长）<br>&nbsp;&nbsp;&nbsp;- 高级别格子发光 box-shadow<br>2) 统计行：日均/单日最高/活跃天数/最爱刷星期<br>3) 对接 useHeatmapData |
| 验证 | 网格正确渲染 → 颜色级别对应时长 → hover 交互正常 → 统计行数据正确 → F4-01 ~ F4-05 通过 |
| 依赖 | M2-T3 |

### M2-T6 DiscoveryCards

| 项 | 内容 |
|----|------|
| 目标 | 偏好发现三列卡片 |
| 任务 | 1) 编写 lib/discovery.ts — 偏好发现算法<br>&nbsp;&nbsp;&nbsp;- 新兴趣检测（连续 ≥3 天的新分类）<br>&nbsp;&nbsp;&nbsp;- 趋势变化检测<br>&nbsp;&nbsp;&nbsp;- 时间规律检测<br>2) 编写 DiscoveryCards.tsx<br>&nbsp;&nbsp;&nbsp;- 三列卡片：emoji + 类型标签 + 描述<br>&nbsp;&nbsp;&nbsp;- 关键词渐变高亮<br>3) 编写 hooks/useDiscovery.ts<br>4) 编写单元测试（discovery.ts 算法） |
| 验证 | 有足够数据时显示发现卡片 → 数据不足时显示"再刷几天吧" → F5-01 ~ F5-05 通过 |
| 依赖 | M2-T3 |

### M2-T7 BookmarkList + PosterPreview 占位

| 项 | 内容 |
|----|------|
| 目标 | 右栏布局占位，收藏和海报用 mock 数据 |
| 任务 | 1) 编写 BookmarkList.tsx — 用 mock 数据渲染收藏列表<br>2) 编写 PosterPreview.tsx — 用 mock 数据渲染海报预览区<br>3) 右栏布局与左/中栏对齐 |
| 验证 | 三栏布局完整渲染 → 双主题下视觉正常 |
| 依赖 | M2-T3 |

**M2 验收**：F4 全部、F5 全部、F8-01 ~ F8-03、F9 全部通过。Dashboard 可正常展示 M1 采集的真实数据。

---

## M3 收藏与海报

> 交付：收藏标记 + 海报生成

### M3-T1 收藏功能 — 数据层

| 项 | 内容 |
|----|------|
| 目标 | 收藏数据的存储和读取 |
| 任务 | 1) 扩展 storage.ts — saveBookmark / getBookmarks / isBookmarked<br>2) Service Worker 监听收藏消息<br>3) 编写 hooks/useBookmarks.ts |
| 验证 | 单元测试通过：存储/读取/去重/删除 |
| 依赖 | M1-T4 |

### M3-T2 收藏功能 — Popup 交互

| 项 | 内容 |
|----|------|
| 目标 | Popup 中标记当前视频 |
| 任务 | 1) Popup "标记当前视频有用"按钮对接 M3-T1<br>2) 标记成功后按钮变为"已标记 ✓"<br>3) 重复标记提示"已经标记过了"<br>4) 可选备注输入框 |
| 验证 | B站播放视频 → Popup 点击标记 → 收藏列表出现 → 再次点击提示已标记 → F7-01 ~ F7-06 通过 |
| 依赖 | M3-T1, M1-T5 |

### M3-T3 收藏功能 — Dashboard 展示

| 项 | 内容 |
|----|------|
| 目标 | Dashboard 右栏收藏列表对接真实数据 |
| 任务 | 1) BookmarkList.tsx 对接 useBookmarks<br>2) 比例条：收藏数 / 总播放数<br>3) 来源标签、备注展示 |
| 验证 | 收藏列表显示真实数据 → 比例条正确 → F7-04 ~ F7-05 通过 |
| 依赖 | M3-T1, M2-T7 |

### M3-T4 海报生成

| 项 | 内容 |
|----|------|
| 目标 | 点击按钮生成今日海报图片 |
| 任务 | 1) 安装 html2canvas<br>2) 编写 lib/poster.ts — 将 PosterPreview 区域渲染为图片<br>3) PosterPreview.tsx 对接真实数据<br>4) 生成按钮点击 → 渲染 → 下载 |
| 验证 | 点击"✦ 生成今日海报"→ 生成图片 → 图片内容与预览一致 → 可保存到本地 → F2-07 通过 |
| 依赖 | M2-T7 |

**M3 验收**：F7 全部、F2-07 通过。收藏和海报功能完整可用。

---

## M4 周报月报

> 交付：周报/月报自动生成 + 卡片展示

### M4-T1 周报/月报数据层

| 项 | 内容 |
|----|------|
| 目标 | 周报月报的汇总计算和存储 |
| 任务 | 1) 扩展 storage.ts — saveReport / getReports<br>2) Service Worker 定时触发：每周一 00:00 生成周报，每月 1 日 00:00 生成月报<br>3) 周报汇总：本周总时长、日均、最活跃日、分类 Top3、偏好变化摘要<br>4) 月报汇总：本月总时长、日均、最活跃周、分类 Top3、新兴趣列表 |
| 验证 | 单元测试：汇总计算正确，定时触发逻辑正确 |
| 依赖 | M1-T4 |

### M4-T2 周报/月报 Dashboard 展示

| 项 | 内容 |
|----|------|
| 目标 | Dashboard 中展示周报/月报卡片 |
| 任务 | 1) 编写 ReportCard.tsx — 周报/月报卡片组件<br>2) Dashboard 布局增加报告区域<br>3) 支持生成报告海报（复用 M3-T4 海报能力） |
| 验证 | 有周报/月报数据时卡片正确展示 → 可生成报告海报 → F6 相关用例通过 |
| 依赖 | M4-T1, M3-T4 |

**M4 验收**：F6 相关用例通过。周报月报自动生成且可查看。

---

## M5 多平台验证（抖音）

> 前置条件：B站连续使用 7 天，达到稳定标准（见 PRD §6）

### M5-T1 抖音 Content Script

| 项 | 内容 |
|----|------|
| 目标 | 抖音 Web 端播放时长追踪 + 标题关键词分类 |
| 任务 | 1) 编写 content/douyin.ts<br>&nbsp;&nbsp;&nbsp;- 复用 tracker.ts 追踪播放时长<br>&nbsp;&nbsp;&nbsp;- 提取视频标题<br>&nbsp;&nbsp;&nbsp;- 标题关键词匹配预设分类表<br>2) manifest.json 增加 host_permissions: *.douyin.com<br>3) 编写单元测试（关键词匹配） |
| 验证 | 抖音 Web 端刷视频 → 时长记录正确 → 分类提取（关键词匹配）→ 无分类归"其他" |
| 依赖 | M4 完成 + B站稳定达标 |

### M5-T2 平台切换激活

| 项 | 内容 |
|----|------|
| 目标 | Dashboard 平台切换标签行支持抖音 |
| 任务 | 1) PlatformFilter.tsx 增加"抖音"选项<br>2) 数据过滤逻辑支持多平台<br>3) 来源标签显示对应平台 |
| 验证 | B站+抖音都有数据 → 切换"抖音"→ 仅显示抖音数据 → 切换"全部"→ 汇总显示 → F8 全部通过 |
| 依赖 | M5-T1 |

**M5 验收**：F1-F9 全部用例在 B站+抖音双平台下通过。

---

## M6 全平台（快手 + 小红书）

> 结构同 M5，逐个平台接入

### M6-T1 快手 Content Script + 平台切换
### M6-T2 小红书 Content Script + 平台切换

（任务细节同 M5-T1/T2，替换平台名）

**M6 验收**：F1-F9 全部用例在四平台下通过。

---

## P1 功能补齐（PRD 有要求但未实现）

> 前置条件：M1-M4 + P0 修复完成

### P1-T1 收藏快捷键 Alt+S

| 项 | 内容 |
|----|------|
| 目标 | 按 Alt+S 快捷键标记当前视频 |
| 任务 | 1) manifest.json 增加 commands 字段注册 Alt+S<br>2) Service Worker 监听 chrome.commands.onCommand<br>3) 触发时调用 saveBookmark（含去重） |
| 验证 | B站播放视频 → 按 Alt+S → 收藏列表出现 → 再次按 Alt+S 提示已标记 → F7-02 通过 |
| 依赖 | P0-4（Popup 书签消息通信） |

### P1-T2 收藏备注功能

| 项 | 内容 |
|----|------|
| 目标 | 标记视频时可添加一句话备注 |
| 任务 | 1) Popup 标记按钮点击后弹出备注输入框（可选）<br>2) 保存时将 note 写入 Bookmark 对象<br>3) Dashboard BookmarkList 渲染 bm.note |
| 验证 | Popup 标记视频 → 输入备注 → Dashboard 收藏列表显示备注内容 → F7-03 通过 |
| 依赖 | P1-T1 |

### P1-T3 非 B站页面 Popup 提示

| 项 | 内容 |
|----|------|
| 目标 | 非 B站页面 Popup 显示整体提示 |
| 任务 | 1) Popup 检测当前页面是否为 B站<br>2) 非 B站时显示"当前页面不支持采集"提示，标记按钮灰显<br>3) 时长数据仍正常展示（全局汇总） |
| 验证 | 非 B站页面打开 Popup → 显示"当前页面不支持采集" → 标记按钮灰显 → P-03 通过 |
| 依赖 | M1-T5 |

### P1-T4 周报/月报海报生成

| 项 | 内容 |
|----|------|
| 目标 | 覆盖面板中可生成周报/月报海报图片 |
| 任务 | 1) ReportOverlay 中加"生成海报"按钮<br>2) 复用 PosterPreview 的 html2canvas 能力<br>3) 海报内容：标题+时长+日期+分类 |
| 验证 | 周报覆盖面板打开 → 点击"生成海报" → 图片包含标题+时长+日期+分类 → 可保存 → F6-06/F6-07 通过 |
| 依赖 | M4-T2, M3-T4 |

### P1-T5 周报/月报手动触发

| 项 | 内容 |
|----|------|
| 目标 | Dashboard 可手动触发报告生成 |
| 任务 | 1) Service Worker 增加 GENERATE_REPORT 消息处理<br>2) ReportOverlay 增加"重新生成"按钮<br>3) 生成后刷新覆盖面板数据 |
| 验证 | Dashboard 点击"重新生成周报" → Service Worker 重新计算 → 覆盖面板刷新 → F6-08 通过 |
| 依赖 | M4-T1 |

### P1-T6 偏好发现播放时段分析

| 项 | 内容 |
|----|------|
| 目标 | 分析 PlaySession.startTime 的时段分布，找出集中时段 |
| 任务 | 1) Dashboard storage.ts 增加 getPlaySessions 按日读取原始会话数据<br>2) DiscoveryCards 内联算法增加时段分析：提取 startTime 小时，计算各时段占比<br>3) 超过阈值（如 60%）的时段生成文案"X% 在 Y 点后看的，夜猫子实锤" |
| 验证 | 80% 播放发生在 22:00 后 → Dashboard 显示"80% 在 22 点后看的，夜猫子实锤" → F5-03 通过 |
| 依赖 | M2-T6 |

**P1 验收**：F5-03、F6-01~F6-09、F7-02、F7-03、P-03 全部通过。

---

## 任务依赖关系

```
M1-T1 ──→ M1-T2 ──→ M1-T4 ──→ M1-T5 ──→ M1-T6
         ──→ M1-T3 ──↗

M1-T4 ──→ M2-T1 ──→ M2-T2 ──→ M2-T3 ──→ M2-T4
                                            ──→ M2-T5
                                            ──→ M2-T6
                                            ──→ M2-T7

M1-T4 ──→ M3-T1 ──→ M3-T2
                  ──→ M3-T3
         M2-T7 ──→ M3-T3
                  ──→ M3-T4

M1-T4 ──→ M4-T1 ──→ M4-T2

P0-4 ──→ P1-T1 ──→ P1-T2
M1-T5 ──→ P1-T3
M4-T2 + M3-T4 ──→ P1-T4
M4-T1 ──→ P1-T5
M2-T6 ──→ P1-T6

B站稳定 ──→ M5-T1 ──→ M5-T2
M5完成  ──→ M6-T1, M6-T2
```
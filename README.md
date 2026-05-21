# VideoDigest — 刷会的都是自个儿的

视频消费追踪工具，让你知道刷了什么、学到了什么。

不是防沉迷工具，不设限额、不说教、不搞社交对比。只是帮你看见自己的刷视频习惯。

## 预览

**夜间模式**

![夜间模式](docs/screenshot-dark.png)

**日间模式**

![日间模式](docs/screenshot-light.png)

## 功能

- **今日时长** — 实时累计播放时长（监听 `<video>` 元素 playing/pause 事件），日环比变化
- **内容分类** — 自动识别视频分类，占比可视化 + 专属洞察文案
- **30 天热力图** — 每日刷视频强度一览，最爱刷的星期、连续天数、最高单日
- **偏好发现** — 新兴趣、趋势变化、时段规律分析（夜猫子？早起鸟？）
- **周报/月报** — 覆盖面板展示，总时长/日均/分类/环比，支持海报生成和手动重新生成
- **收藏标记** — 一键标记"有用"视频（Alt+S 快捷键），支持备注，与自动采集的历史记录分开
- **海报生成** — html2canvas 截图下载，标题+时长+日期+分类
- **日/夜双主题** — Y2K 数字风，泡泡糖三色 + 银色金属质感

## 技术栈

- Chrome Extension (Manifest V3) — 采集层
- Vite + React + TypeScript — 展示层
- chrome.storage.local — 纯浏览器内闭环，无后端

## 当前支持平台

| 平台 | 状态 |
|------|------|
| B站 | 已支持 |
| 抖音 | 规划中 |
| 快手 | 规划中 |
| 小红书 | 规划中 |

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发

```bash
# Dashboard 开发服务器（默认 :5173，无 chrome.storage 时自动使用 mock 数据）
npm run dev:dashboard

# Extension watch 构建
npm run dev:extension
```

### 构建生产版本

```bash
# 全量构建（Extension + Dashboard）
npm run build

# 单独构建
npm run build:extension
npm run build:dashboard
```

### 测试

```bash
npm run test        # 运行测试套件
npm run test:watch  # watch 模式
npm run typecheck   # TypeScript 类型检查
```

## 安装 Chrome 扩展

1. `npm run build` 构建项目
2. Chrome 打开 `chrome://extensions`，开启开发者模式
3. 点击"加载已解压的扩展程序"，选择 `dist/extension/` 目录
4. 在 B站刷视频，插件自动采集播放数据
5. 点击插件图标查看今日时长，或点击"打开 Dashboard"查看完整数据

## 项目结构

```
VideoDigest/
├── extension/              # Chrome 插件
│   ├── background/         # Service Worker（消息监听、定时汇总、数据清理）
│   ├── content/            # Content Scripts
│   │   ├── bilibili.ts     # B站采集（BV号提取、MutationObserver）
│   │   └── shared/         # 通用追踪器 + 分类提取器
│   ├── lib/                # storage CRUD、会话汇总、报告生成
│   └── popup/              # 插件弹窗 UI
├── dashboard/              # 独立网页 Dashboard
│   └── src/
│       ├── components/     # React 组件
│       ├── hooks/          # useDailyData、useTheme
│       ├── lib/            # storage 读取、mock 数据、海报生成
│       └── styles/         # Y2K 双主题 CSS 变量
├── shared/                 # 插件和 Dashboard 共用
│   ├── types.ts            # PlaySession、DailySummary、Bookmark 等
│   └── constants.ts        # 平台映射、分类列表、配置常量
└── docs/                   # PRD、任务计划、视觉设计规范
```

## 设计风格

Y2K 数字风（2000 年初泡泡文化 + 银色金属质感 + 圆润字体），日/夜双主题。

泡泡糖三色：泡泡粉 `#FF69B4` / 紫罗兰 `#8A2BE2` / 电光蓝 `#00BFFF`

字体：Quicksand（数据/标题）+ Noto Sans SC（中文正文）+ Space Mono（等宽元数据）

## 数据保留

- 保留 90 天数据，超期自动清理
- 每 5 分钟自动汇总当日播放记录
- 周报每周一生成，月报每月初生成
- 所有数据存储在 chrome.storage.local，不离开浏览器

## License

MIT

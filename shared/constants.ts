import type { Platform } from './types'

export const PLATFORMS: Platform[] = ['bilibili', 'douyin', 'kuaishou', 'xiaohongshu']

export const MVP_PLATFORMS: Platform[] = ['bilibili']

export const PLATFORM_LABELS: Record<Platform, string> = {
  bilibili: 'B站',
  douyin: '抖音',
  kuaishou: '快手',
  xiaohongshu: '小红书',
}

export const CATEGORY_LIST = [
  '美食',
  '游戏',
  '科技',
  '知识',
  '生活',
  '娱乐',
  '音乐',
  '运动',
  '其他',
] as const

export type Category = (typeof CATEGORY_LIST)[number]

export const BILIBILI_PARTITION_MAP: Record<string, Category> = {
  美食: '美食',
  美食圈: '美食',
  做饭: '美食',
  游戏: '游戏',
  单机游戏: '游戏',
  电子竞技: '游戏',
  手机游戏: '游戏',
  科技: '科技',
  数码: '科技',
  计算机: '科技',
  编程: '科技',
  知识: '知识',
  科学科普: '知识',
  人文历史: '知识',
  财经商业: '知识',
  生活: '生活',
  日常: '生活',
  家居: '生活',
  娱乐: '娱乐',
  搞笑: '娱乐',
  综艺: '娱乐',
  音乐: '音乐',
  音乐现场: '音乐',
  运动: '运动',
  体育: '运动',
  健身: '运动',
}

export const SUMMARY_INTERVAL_MS = 5 * 60 * 1000

export const DATA_RETENTION_DAYS = 90

export const BOOKMARK_SHORTCUT = 'Alt+S'

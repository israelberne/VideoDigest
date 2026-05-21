import { describe, it, expect } from 'vitest'
import { CATEGORY_LIST, PLATFORM_LABELS, BILIBILI_PARTITION_MAP } from '@shared/constants'

describe('constants', () => {
  it('should have 9 categories', () => {
    expect(CATEGORY_LIST).toHaveLength(9)
  })

  it('should include 其他 as fallback', () => {
    expect(CATEGORY_LIST).toContain('其他')
  })

  it('should have labels for all platforms', () => {
    expect(PLATFORM_LABELS.bilibili).toBe('B站')
    expect(PLATFORM_LABELS.douyin).toBe('抖音')
  })

  it('should map bilibili partitions to categories', () => {
    expect(BILIBILI_PARTITION_MAP['美食']).toBe('美食')
    expect(BILIBILI_PARTITION_MAP['单机游戏']).toBe('游戏')
    expect(BILIBILI_PARTITION_MAP['数码']).toBe('科技')
  })
})
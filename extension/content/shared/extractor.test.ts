// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { BilibiliCategoryExtractor } from './extractor'

describe('BilibiliCategoryExtractor', () => {
  let extractor: BilibiliCategoryExtractor

  beforeEach(() => {
    document.body.innerHTML = ''
    document.head.innerHTML = ''
    extractor = new BilibiliCategoryExtractor()
  })

  it('should extract category from partition element', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <span class="a-tag"><a class="tag-link">美食</a></span>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('美食')
  })

  it('should map sub-partition to parent category', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <span class="a-tag"><a class="tag-link">单机游戏</a></span>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('游戏')
  })

  it('should extract from breadcrumb when partition element missing', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <a class="desc-link">数码 · 科技</a>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('科技')
  })

  it('should extract from tag elements when partition not found', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <span class="a-tag"><a class="tag-link">编程</a></span>
          <span class="a-tag"><a class="tag-link">Python</a></span>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('科技')
  })

  it('should extract from meta keywords as fallback', () => {
    document.head.innerHTML = `<meta name="keywords" content="游戏,原神,攻略">`
    document.body.innerHTML = `<div class="video-info-container"><div class="video-desc"></div></div>`
    expect(extractor.extract()).toBe('游戏')
  })

  it('should return 其他 when no category info found', () => {
    document.body.innerHTML = `<div class="video-info-container"><div class="video-desc"></div></div>`
    expect(extractor.extract()).toBe('其他')
  })

  it('should return 其他 for unrecognized partition name', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <span class="a-tag"><a class="tag-link">未知分区</a></span>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('其他')
  })

  it('should prefer partition over tag', () => {
    document.body.innerHTML = `
      <div class="video-info-container">
        <div class="video-desc">
          <span class="a-tag"><a class="tag-link">健身</a></span>
        </div>
      </div>
    `
    expect(extractor.extract()).toBe('运动')
  })
})
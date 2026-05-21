import type { Category } from '@shared/constants'
import { CATEGORY_LIST, BILIBILI_PARTITION_MAP } from '@shared/constants'

export interface CategoryExtractor {
  extract(): Category
}

export class BilibiliCategoryExtractor implements CategoryExtractor {
  extract(): Category {
    const fromPartition = this.extractFromPartition()
    if (fromPartition) return fromPartition

    const fromTag = this.extractFromTag()
    if (fromTag) return fromTag

    const fromMeta = this.extractFromMeta()
    if (fromMeta) return fromMeta

    return '其他'
  }

  private extractFromPartition(): Category | null {
    // New B站 DOM: .video-tag-container .tag-link
    const tagLinks = document.querySelectorAll('.video-tag-container .tag-link')
    for (const el of tagLinks) {
      const text = el.textContent?.trim()
      if (text) {
        const mapped = BILIBILI_PARTITION_MAP[text]
        if (mapped) return mapped
      }
    }

    // Legacy DOM: .video-info-container .video-desc .a-tag .tag-link
    const legacyTag = document.querySelector('.video-info-container .video-desc .a-tag .tag-link')
    if (legacyTag?.textContent) {
      const mapped = BILIBILI_PARTITION_MAP[legacyTag.textContent.trim()]
      if (mapped) return mapped
    }

    // Legacy DOM: breadcrumb
    const breadcrumb = document.querySelector('.video-info-container .video-desc .desc-link')
    if (breadcrumb?.textContent) {
      const parts = breadcrumb.textContent.trim().split('·')
      for (const part of parts) {
        const mapped = BILIBILI_PARTITION_MAP[part.trim()]
        if (mapped) return mapped
      }
    }

    return null
  }

  private extractFromTag(): Category | null {
    const tagEls = document.querySelectorAll('.video-tag-container .tag-link')
    for (const el of tagEls) {
      const tag = el.textContent?.trim()
      if (tag && CATEGORY_LIST.includes(tag as Category)) {
        return tag as Category
      }
    }

    const legacyTagEls = document.querySelectorAll('.video-info-container .video-desc .a-tag .tag-link')
    for (const el of legacyTagEls) {
      const tag = el.textContent?.trim()
      if (tag && CATEGORY_LIST.includes(tag as Category)) {
        return tag as Category
      }
    }

    return null
  }

  private extractFromMeta(): Category | null {
    const metaKeywords = document.querySelector('meta[name="keywords"]')
    if (metaKeywords?.getAttribute('content')) {
      const keywords = metaKeywords.getAttribute('content')!.split(',')
      for (const kw of keywords) {
        const trimmed = kw.trim()
        // Direct match with category list
        if (CATEGORY_LIST.includes(trimmed as Category)) {
          return trimmed as Category
        }
        // Match via partition map
        const mapped = BILIBILI_PARTITION_MAP[trimmed]
        if (mapped) return mapped
      }
    }
    return null
  }
}

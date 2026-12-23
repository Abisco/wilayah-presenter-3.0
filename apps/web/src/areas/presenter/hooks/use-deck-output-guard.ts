import { useMemo } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  getDeckSelectionBlockReason,
  getDeckSetBlockReason,
} from '../../deck-builder/services'

export interface DeckOutputGuard {
  getSlideBlock: (content: ContentItem | null) => string | null
  getSetBlock: (slides: readonly ContentItem[]) => string | null
}

// Asked of the storage the output reads. A new `revision` (the local library changed) starts a fresh cache.
export function useDeckOutputGuard(revision: unknown): DeckOutputGuard {
  return useMemo(() => {
    const storage = getBrowserStorage()
    const slides = new WeakMap<ContentItem, string | null>()
    const sets = new WeakMap<readonly ContentItem[], string | null>()

    return {
      getSlideBlock(content) {
        if (!content) {
          return null
        }

        if (!slides.has(content)) {
          slides.set(content, getDeckSelectionBlockReason(storage, content))
        }

        return slides.get(content) ?? null
      },
      getSetBlock(setSlides) {
        if (!sets.has(setSlides)) {
          sets.set(setSlides, getDeckSetBlockReason(storage, setSlides))
        }

        return sets.get(setSlides) ?? null
      },
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision])
}

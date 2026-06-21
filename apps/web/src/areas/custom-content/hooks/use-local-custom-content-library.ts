import { useMemo, useState } from 'react'
import type { ContentItem } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createContentItemFromCustomDraft,
  createLocalCustomContentLibrary,
} from '../services'
import type { CustomContentDraftInput } from '../services'

export interface UseLocalCustomContentLibraryResult {
  items: readonly ContentItem[]
  saveContent: (input: CustomContentDraftInput) => ContentItem
}

export function useLocalCustomContentLibrary(): UseLocalCustomContentLibraryResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const library = useMemo(
    () => (storage ? createLocalCustomContentLibrary(storage) : null),
    [storage],
  )
  const [items, setItems] = useState<readonly ContentItem[]>(
    () => library?.list().map(createContentItemFromCustomDraft) ?? [],
  )

  function saveContent(input: CustomContentDraftInput): ContentItem {
    if (!library) {
      throw new Error('Local custom content storage is unavailable.')
    }

    const draft = library.save(input)
    const item = createContentItemFromCustomDraft(draft)

    setItems(library.list().map(createContentItemFromCustomDraft))

    return item
  }

  return {
    items,
    saveContent,
  }
}

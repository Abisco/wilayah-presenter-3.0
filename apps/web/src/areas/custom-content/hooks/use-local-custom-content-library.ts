import { useMemo, useState } from 'react'
import type { ContentItem } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createContentItemFromCustomDraft,
  createLocalCustomContentLibrary,
} from '../services'
import type {
  CustomContentDraft,
  CustomContentDraftInput,
  CustomContentLibrarySaveOptions,
} from '../services'

export interface UseLocalCustomContentLibraryResult {
  drafts: readonly CustomContentDraft[]
  items: readonly ContentItem[]
  saveContent: (
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ) => ContentItem
  deleteContent: (id: string) => void
}

export function useLocalCustomContentLibrary(): UseLocalCustomContentLibraryResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const library = useMemo(
    () => (storage ? createLocalCustomContentLibrary(storage) : null),
    [storage],
  )
  const [drafts, setDrafts] = useState<readonly CustomContentDraft[]>(
    () => library?.list() ?? [],
  )
  const items = useMemo(() => drafts.map(createContentItemFromCustomDraft), [drafts])

  function saveContent(
    input: CustomContentDraftInput,
    options?: CustomContentLibrarySaveOptions,
  ): ContentItem {
    if (!library) {
      throw new Error('Local custom content storage is unavailable.')
    }

    const draft = library.save(input, options)
    const item = createContentItemFromCustomDraft(draft)

    setDrafts(library.list())

    return item
  }

  function deleteContent(id: string): void {
    if (!library) {
      throw new Error('Local custom content storage is unavailable.')
    }

    library.remove(id)
    setDrafts(library.list())
  }

  return {
    drafts,
    items,
    deleteContent,
    saveContent,
  }
}

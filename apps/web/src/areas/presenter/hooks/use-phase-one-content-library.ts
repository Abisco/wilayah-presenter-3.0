import { useEffect, useState } from 'react'

import {
  createAlKafiKnowledgeChapterFixtures,
  createZiyaratAshuraFixtures,
} from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

import {
  createPhaseOneQuranLibraryFromItems,
  loadPhaseOneQuranLibrary,
  phaseOneFallbackQuranLibrary,
} from '../services/phase-one-content'
import type { PhaseOneQuranLibrary } from '../services/phase-one-content'
import { corpusItemToPresenterContentItem } from '../services/corpus-presenter-adapter'

export type PhaseOneContentLibraryStatus = 'loading' | 'ready' | 'error'

export interface PhaseOneContentLibrary {
  items: readonly ContentItem[]
  quran: PhaseOneQuranLibrary
  searchable: PhaseOneQuranLibrary
  status: PhaseOneContentLibraryStatus
  errorMessage: string | null
}

const reviewCorpusContentItems: readonly ContentItem[] = [
  ...createZiyaratAshuraFixtures(),
  ...createAlKafiKnowledgeChapterFixtures(),
].map((item) => corpusItemToPresenterContentItem(item))

export function usePhaseOneContentLibrary(): PhaseOneContentLibrary {
  const [library, setLibrary] = useState<PhaseOneContentLibrary>({
    ...createPhaseOneContentLibrary(phaseOneFallbackQuranLibrary),
    status: 'loading',
    errorMessage: null,
  })

  useEffect(() => {
    let active = true

    loadPhaseOneQuranLibrary()
      .then((quranLibrary) => {
        if (!active) {
          return
        }

        setLibrary({
          ...createPhaseOneContentLibrary(quranLibrary),
          status: 'ready',
          errorMessage: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setLibrary({
          ...createPhaseOneContentLibrary(phaseOneFallbackQuranLibrary),
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        })
      })

    return () => {
      active = false
    }
  }, [])

  return library
}

function createPhaseOneContentLibrary(
  quranLibrary: PhaseOneQuranLibrary,
): Pick<PhaseOneContentLibrary, 'items' | 'quran' | 'searchable'> {
  const items = [...quranLibrary.items, ...reviewCorpusContentItems]

  return {
    items,
    quran: quranLibrary,
    searchable: createPhaseOneQuranLibraryFromItems(items, quranLibrary.chapters),
  }
}

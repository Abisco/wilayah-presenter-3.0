import { useEffect, useState } from 'react'

import type { ContentItem } from '@wilayah/domain'

import {
  loadPhaseOneQuranLibrary,
  phaseOneFallbackQuranLibrary,
} from '../services/phase-one-content'
import type { PhaseOneQuranLibrary } from '../services/phase-one-content'

export type PhaseOneContentLibraryStatus = 'loading' | 'ready' | 'error'

export interface PhaseOneContentLibrary {
  items: readonly ContentItem[]
  quran: PhaseOneQuranLibrary
  status: PhaseOneContentLibraryStatus
  errorMessage: string | null
}

export function usePhaseOneContentLibrary(): PhaseOneContentLibrary {
  const [library, setLibrary] = useState<PhaseOneContentLibrary>({
    items: phaseOneFallbackQuranLibrary.items,
    quran: phaseOneFallbackQuranLibrary,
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
          items: quranLibrary.items,
          quran: quranLibrary,
          status: 'ready',
          errorMessage: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setLibrary({
          items: phaseOneFallbackQuranLibrary.items,
          quran: phaseOneFallbackQuranLibrary,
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

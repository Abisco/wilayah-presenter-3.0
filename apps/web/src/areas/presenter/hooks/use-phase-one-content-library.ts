import { useEffect, useState } from 'react'

import type { ContentItem } from '@wilayah/domain'

import {
  loadPhaseOneContentItems,
  phaseOneFallbackContentItems,
} from '../services/phase-one-content'

export type PhaseOneContentLibraryStatus = 'loading' | 'ready' | 'error'

export interface PhaseOneContentLibrary {
  items: readonly ContentItem[]
  status: PhaseOneContentLibraryStatus
  errorMessage: string | null
}

export function usePhaseOneContentLibrary(): PhaseOneContentLibrary {
  const [library, setLibrary] = useState<PhaseOneContentLibrary>({
    items: phaseOneFallbackContentItems,
    status: 'loading',
    errorMessage: null,
  })

  useEffect(() => {
    let active = true

    loadPhaseOneContentItems()
      .then((items) => {
        if (!active) {
          return
        }

        setLibrary({
          items,
          status: 'ready',
          errorMessage: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setLibrary({
          items: phaseOneFallbackContentItems,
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

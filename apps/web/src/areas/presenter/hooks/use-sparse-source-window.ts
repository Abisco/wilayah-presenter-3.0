import { useEffect, useState, useSyncExternalStore } from 'react'

import { SparseSourceWindow } from '../services'
import type { FetchSparseItem, SparseWindowSnapshot } from '../services'

export interface SparseSourceWindowController {
  loadEarlier: () => void
  loadLater: () => void
  recheck: (direction: 1 | -1) => void
  retry: () => void
  snapshot: SparseWindowSnapshot
}

// Idle until `active`, so a tab nobody opens fetches nothing. `pickedId` is the selection when it belongs to this source.
export function useSparseSourceWindow(input: {
  active: boolean
  fetchItem: FetchSparseItem
  pickedId: string | null
  startId: string
}): SparseSourceWindowController {
  const { active, fetchItem, pickedId, startId } = input
  const [sparse] = useState(() => new SparseSourceWindow(fetchItem))
  const snapshot = useSyncExternalStore(
    sparse.subscribe,
    sparse.getSnapshot,
    sparse.getSnapshot,
  )

  useEffect(() => {
    sparse.setFetch(fetchItem)
  })

  useEffect(() => {
    if (!active) {
      return
    }

    if (pickedId) {
      sparse.follow(pickedId)
    } else {
      sparse.ensureOpen(startId)
    }
  }, [active, pickedId, sparse, startId])

  return {
    loadEarlier: () => sparse.loadEarlier(),
    loadLater: () => sparse.loadLater(),
    recheck: (direction) => sparse.recheck(direction),
    retry: () => sparse.retry(),
    snapshot,
  }
}

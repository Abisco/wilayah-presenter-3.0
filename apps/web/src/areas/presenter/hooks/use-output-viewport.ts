import { useEffect, useState } from 'react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  defaultOutputViewport,
  outputViewportStorageKey,
  restoreOutputViewport,
  saveOutputViewport,
  type OutputViewport,
} from '../services'

export function useOutputViewportReport(): void {
  useEffect(() => {
    const storage = getBrowserStorage()

    if (!storage) {
      return undefined
    }

    const activeStorage = storage
    const report = () =>
      saveOutputViewport(activeStorage, {
        width: window.innerWidth,
        height: window.innerHeight,
      })

    report()
    window.addEventListener('resize', report)

    return () => window.removeEventListener('resize', report)
  }, [])
}

export function useReportedOutputViewport(): OutputViewport {
  const [viewport, setViewport] = useState(() => {
    const storage = getBrowserStorage()

    return storage ? restoreOutputViewport(storage) : defaultOutputViewport
  })

  useEffect(() => {
    const storage = getBrowserStorage()

    if (!storage) {
      return undefined
    }

    const activeStorage = storage
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === outputViewportStorageKey) {
        setViewport(restoreOutputViewport(activeStorage))
      }
    }

    window.addEventListener('storage', handleStorageChange)

    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  return viewport
}

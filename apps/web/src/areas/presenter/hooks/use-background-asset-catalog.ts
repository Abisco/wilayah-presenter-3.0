import { useEffect, useMemo, useState } from 'react'

import type { BackgroundAssetCatalog } from '@wilayah/domain'

import { createBrowserPresenterBackgroundAssetCatalogRepository } from '../services'

export type BackgroundAssetCatalogState =
  | {
      status: 'loading'
      catalog: null
      message: string
    }
  | {
      status: 'ready'
      catalog: BackgroundAssetCatalog
      message: string
    }
  | {
      status: 'unavailable'
      catalog: null
      message: string
    }
  | {
      status: 'error'
      catalog: null
      message: string
    }

export function useBackgroundAssetCatalog(): BackgroundAssetCatalogState {
  const setup = useMemo(
    () => createBrowserPresenterBackgroundAssetCatalogRepository(import.meta.env),
    [],
  )
  const [state, setState] = useState<BackgroundAssetCatalogState>(() => {
    if (!setup.ok) {
      return {
        status: 'unavailable',
        catalog: null,
        message: setup.errors.join(' '),
      }
    }

    return {
      status: 'loading',
      catalog: null,
      message: 'Loading approved backgrounds...',
    }
  })

  useEffect(() => {
    if (!setup.ok) {
      return undefined
    }

    let active = true

    setup.repository
      .listApprovedCatalog()
      .then((catalog) => {
        if (!active) {
          return
        }

        setState({
          status: 'ready',
          catalog,
          message:
            catalog.assets.length > 0
              ? 'Approved backgrounds loaded.'
              : 'No approved backgrounds yet.',
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setState({
          status: 'error',
          catalog: null,
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load approved backgrounds.',
        })
      })

    return () => {
      active = false
    }
  }, [setup])

  return state
}

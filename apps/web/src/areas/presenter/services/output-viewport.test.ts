import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import {
  defaultOutputViewport,
  outputViewportStorageKey,
  restoreOutputViewport,
  saveOutputViewport,
} from './output-viewport'

describe('output viewport', () => {
  it('restores the size the output window last reported', () => {
    const storage = createMemoryStorage()

    saveOutputViewport(storage, { width: 1280.4, height: 719.6 })

    expect(restoreOutputViewport(storage)).toEqual({ width: 1280, height: 720 })
  })

  it('falls back to a 1920x1080 canvas when nothing valid was reported', () => {
    for (const value of [null, '{bad json', '{"width":0,"height":720}', '"1280x720"']) {
      const storage = createMemoryStorage(
        value === null ? {} : { [outputViewportStorageKey]: value },
      )

      expect(restoreOutputViewport(storage)).toEqual(defaultOutputViewport)
    }
  })

  it('does not rewrite storage when the size is unchanged', () => {
    const writes: string[] = []
    const storage = createMemoryStorage()
    const countingStorage = {
      ...storage,
      setItem: (key: string, value: string) => {
        writes.push(value)
        storage.setItem(key, value)
      },
    }

    saveOutputViewport(countingStorage, { width: 1920, height: 1080 })
    saveOutputViewport(countingStorage, { width: 1920, height: 1080 })

    expect(writes).toHaveLength(1)
  })
})

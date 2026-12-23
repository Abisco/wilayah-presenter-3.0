import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { defaultCustomContentInput } from './custom-content-draft-state'
import {
  customContentDraftStorageKey,
  readStoredCustomContentDraft,
  writeStoredCustomContentDraft,
} from './custom-content-draft-store'

const typed = {
  ...defaultCustomContentInput,
  title: 'Parking',
  primaryText: 'Move the car',
}

describe('the stored unsent notice draft', () => {
  it('round-trips a typed draft, including a timer', () => {
    const storage = createMemoryStorage()
    const timer = { durationSeconds: 300, label: 'Maghrib in:', supportingText: '' }
    const timed = { ...typed, mode: 'manual_timer' as const, timer }

    writeStoredCustomContentDraft(storage, typed)
    expect(readStoredCustomContentDraft(storage)).toEqual({ input: typed, sent: false })
    writeStoredCustomContentDraft(storage, timed)
    expect(readStoredCustomContentDraft(storage)).toEqual({ input: timed, sent: false })
  })

  it('stores nothing for an empty draft and removes what was there', () => {
    const storage = createMemoryStorage()

    writeStoredCustomContentDraft(storage, typed)
    writeStoredCustomContentDraft(storage, defaultCustomContentInput)
    expect(storage.getItem(customContentDraftStorageKey)).toBeNull()
    expect(readStoredCustomContentDraft(storage)).toBeNull()
  })

  it('remembers that a draft was already sent, until it is edited again', () => {
    const storage = createMemoryStorage()

    writeStoredCustomContentDraft(storage, typed, true)
    expect(readStoredCustomContentDraft(storage)).toEqual({ input: typed, sent: true })
    writeStoredCustomContentDraft(storage, { ...typed, title: 'Edited' })
    expect(readStoredCustomContentDraft(storage)?.sent).toBe(false)
  })

  it('ignores anything it cannot trust instead of repairing it', () => {
    const bad = [
      'not json',
      'null',
      '[]',
      JSON.stringify({ version: 2, input: typed }),
      JSON.stringify({ version: 1 }),
      JSON.stringify({ version: 1, input: { ...typed, kind: 'quran_verse' } }),
      JSON.stringify({ version: 1, input: { ...typed, title: 4 } }),
      JSON.stringify({ version: 1, input: { ...typed, mode: 'auto' } }),
      JSON.stringify({ version: 1, input: { ...typed, timer: { label: 'x' } } }),
    ]

    for (const raw of bad) {
      const storage = createMemoryStorage({ [customContentDraftStorageKey]: raw })

      expect(readStoredCustomContentDraft(storage)).toBeNull()
    }
    expect(readStoredCustomContentDraft(null)).toBeNull()
  })

  it('survives a store that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }

    expect(readStoredCustomContentDraft(broken)).toBeNull()
    expect(() => writeStoredCustomContentDraft(broken, typed)).not.toThrow()
  })
})

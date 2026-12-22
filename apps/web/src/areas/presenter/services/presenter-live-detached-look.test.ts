import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import { createMemoryStorage } from '../../../lib/browser-storage'
import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  parsePresenterSessionState,
  present,
  removeEntryKeepingLive,
  resolveOnAirOutputLook,
  savePresenterSessionState,
  select,
} from './index'

function notice(id: string): ContentItem {
  return {
    id,
    kind: 'announcement',
    title: id,
    segments: [
      createTextSegment({
        id: `${id}:primary`,
        role: 'primary',
        text: id,
        language: 'en',
      }),
    ],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T18:00:00.000Z',
    updatedAt: '2026-06-26T18:00:00.000Z',
  }
}

const alert = createQueueEntryFromContent(notice('notice:alert'), {
  id: 'queue:alert',
  outputLookOverride: 'alert-banner',
})
const full = createQueueEntryFromContent(notice('notice:full'), {
  id: 'queue:full',
  outputLookOverride: 'full',
})

function twoRowsWithLooks() {
  return addQueueEntry(addQueueEntry(createPresenterSessionState(), alert), full)
}

describe('removing the on-air row that has its own look', () => {
  it('leaves another row look untouched, and does not hand it to the live item', () => {
    const onAir = present(select(twoRowsWithLooks(), { kind: 'queue', index: 0 }))
    const after = removeEntryKeepingLive(onAir, 'queue:alert')

    expect(after.queue.map((entry) => [entry.id, entry.outputLookOverride])).toEqual([
      ['queue:full', 'full'],
    ])
    expect(resolveOnAirOutputLook(after)).toEqual({
      look: 'alert-banner',
      source: 'present-now',
    })
  })

  it('keeps the look through a save and restore', () => {
    const storage = createMemoryStorage()
    const onAir = present(select(twoRowsWithLooks(), { kind: 'queue', index: 0 }))

    savePresenterSessionState(storage, removeEntryKeepingLive(onAir, 'queue:alert'))
    const restored = parsePresenterSessionState(
      JSON.parse(storage.getItem('wilayah-presenter:v3:presenter-session') ?? 'null'),
    )

    expect(restored.live?.outputLook).toBe('alert-banner')
    expect(resolveOnAirOutputLook(restored).look).toBe('alert-banner')
  })
})

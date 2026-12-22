import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getOnAirPresenterState,
  keepOnAirLook,
  parsePresenterSessionState,
  present,
  presentContent,
  resolveOnAirOutputLook,
  savePresenterSessionState,
  select,
  setOperatorOutputLook,
  updatePresenterDisplaySettings,
} from './index'
import type { PresenterSessionState } from './index'
import { createMemoryStorage } from '../../../lib/browser-storage'

const quranContent = quranVerseToContentItem(quranFixtureVerses[1]!, {
  now: '2026-06-20T00:00:00.000Z',
})

function announcementContent(id: string): ContentItem {
  return {
    id,
    kind: 'announcement',
    title: 'Announcement',
    segments: [
      createTextSegment({
        id: `${id}:primary`,
        role: 'primary',
        text: 'Announcement text',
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

function presentQueueIndex(state: PresenterSessionState, index: number) {
  return present(select(state, { kind: 'queue', index }))
}

const announcementEntry = {
  id: 'queue:announcement',
  contentId: 'announcement:program-starting',
  contentKind: 'announcement' as const,
  title: 'Program starting',
}

function lowerThirdBrowseState() {
  return updatePresenterDisplaySettings(
    presentContent(createPresenterSessionState(), quranContent),
    { outputLook: 'lower-third' },
  )
}

describe('on-air output look', () => {
  it('uses the operator layout when nothing prefers another look', () => {
    expect(resolveOnAirOutputLook(lowerThirdBrowseState())).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
  })

  it('applies a present-now look to that content only and leaves the operator layout alone', () => {
    const state = presentContent(
      lowerThirdBrowseState(),
      announcementContent(announcementEntry.contentId),
      { outputLookOverride: 'full' },
    )

    expect(state.display.outputLook).toBe('lower-third')
    expect(resolveOnAirOutputLook(state)).toEqual({ look: 'full', source: 'present-now' })
    expect(getOnAirPresenterState(state).display.outputLook).toBe('full')
  })

  it('is still the operator layout after Return, so verses come back as a lower third', () => {
    const presentedNow = presentContent(
      lowerThirdBrowseState(),
      announcementContent(announcementEntry.contentId),
      { outputLookOverride: 'full' },
    )
    const returned = present(
      select(presentedNow, { kind: 'source', contentId: 'quran:36:1' }),
    )

    expect(resolveOnAirOutputLook(returned)).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
    expect(returned.display.outputLook).toBe('lower-third')
  })

  it('drops the present-now look when other content is presented', () => {
    const presentedNow = presentContent(
      lowerThirdBrowseState(),
      announcementContent(announcementEntry.contentId),
      { outputLookOverride: 'full' },
    )

    expect(
      resolveOnAirOutputLook(
        presentContent(presentedNow, announcementContent('announcement:other')),
      ).source,
    ).toBe('operator')
    expect(
      resolveOnAirOutputLook(presentContent(presentedNow, quranContent)).source,
    ).toBe('operator')
  })

  it('applies a playlist entry look while it is live without rewriting the operator layout', () => {
    const entry = createQueueEntryFromContent(quranContent, {
      outputLookOverride: 'alert-banner',
    })
    const plain = createQueueEntryFromContent(quranFixtureContentOther(), {})
    const state = addQueueEntry(addQueueEntry(lowerThirdBrowseState(), entry), plain)

    const onOverride = presentQueueIndex(state, 0)
    const onPlain = presentQueueIndex(onOverride, 1)

    expect(onOverride.display.outputLook).toBe('lower-third')
    expect(resolveOnAirOutputLook(onOverride)).toEqual({
      look: 'alert-banner',
      source: 'playlist-entry',
    })
    expect(resolveOnAirOutputLook(onPlain)).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
  })

  it('lets the operator win: choosing a layout replaces the present-now look', () => {
    const presentedNow = presentContent(
      lowerThirdBrowseState(),
      announcementContent(announcementEntry.contentId),
      { outputLookOverride: 'full' },
    )
    const chosen = setOperatorOutputLook(presentedNow, 'transparent-key')

    expect(resolveOnAirOutputLook(chosen)).toEqual({
      look: 'transparent-key',
      source: 'operator',
    })
    expect(chosen.display.outputLook).toBe('transparent-key')
  })

  it('lets the operator win over the live playlist entry look, for that entry only', () => {
    const deckEntry = {
      ...announcementEntry,
      outputLookOverride: 'full' as const,
    }
    const nextDeckEntry = {
      ...announcementEntry,
      id: 'queue:announcement:2',
      outputLookOverride: 'full' as const,
    }
    const live = presentQueueIndex(
      addQueueEntry(addQueueEntry(lowerThirdBrowseState(), deckEntry), nextDeckEntry),
      0,
    )

    const chosen = setOperatorOutputLook(live, 'lower-third')

    expect(resolveOnAirOutputLook(chosen)).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
    expect(chosen.queue[0]?.outputLookOverride).toBeUndefined()
    expect(chosen.queue[1]?.outputLookOverride).toBe('full')
  })

  it('lets following content keep a look the content itself asked for', () => {
    const entry = { ...announcementEntry, outputLookOverride: 'full' as const }
    const live = presentQueueIndex(addQueueEntry(lowerThirdBrowseState(), entry), 0)

    expect(keepOnAirLook(live)).toEqual({ outputLookOverride: 'full' })
  })

  it('does not pin the operator layout onto following content', () => {
    expect(keepOnAirLook(lowerThirdBrowseState())).toEqual({})
  })

  it('keeps the present-now look through a save and restore', () => {
    const storage = createMemoryStorage()
    const state = presentContent(
      lowerThirdBrowseState(),
      announcementContent(announcementEntry.contentId),
      { outputLookOverride: 'full' },
    )

    savePresenterSessionState(storage, state)
    const restored = parsePresenterSessionState(
      JSON.parse(storage.getItem('wilayah-presenter:v3:presenter-session') ?? 'null'),
    )

    expect(resolveOnAirOutputLook(restored)).toEqual({
      look: 'full',
      source: 'present-now',
    })
    expect(restored.display.outputLook).toBe('lower-third')
  })
})

function quranFixtureContentOther() {
  return quranVerseToContentItem(quranFixtureVerses[0]!, {
    now: '2026-06-20T00:00:00.000Z',
  })
}

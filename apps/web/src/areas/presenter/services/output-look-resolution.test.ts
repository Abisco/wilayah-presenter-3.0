import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getOnAirPresenterState,
  keepOnAirLook,
  parsePresenterSessionState,
  present,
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

function presentSourceBrowseContent(state: PresenterSessionState, contentId: string) {
  return present(select(state, { kind: 'source', contentId }))
}

function presentTemporaryContent(
  state: PresenterSessionState,
  contentId: string,
  options: Parameters<typeof present>[1] = {},
) {
  return present(select(state, { kind: 'temporary', contentId }), options)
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
    presentSourceBrowseContent(createPresenterSessionState(), quranContent.id),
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
    const state = presentTemporaryContent(
      lowerThirdBrowseState(),
      announcementEntry.contentId,
      { outputLook: 'full' },
    )

    expect(state.display.outputLook).toBe('lower-third')
    expect(resolveOnAirOutputLook(state)).toEqual({ look: 'full', source: 'present-now' })
    expect(getOnAirPresenterState(state).display.outputLook).toBe('full')
  })

  it('is still the operator layout after Return, so verses come back as a lower third', () => {
    const presentedNow = presentTemporaryContent(
      lowerThirdBrowseState(),
      announcementEntry.contentId,
      { outputLook: 'full' },
    )
    const returned = present(
      select(presentedNow, { kind: 'mode', mode: 'source-browse' }),
    )

    expect(resolveOnAirOutputLook(returned)).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
    expect(returned.display.outputLook).toBe('lower-third')
  })

  it('drops the present-now look when other content is presented', () => {
    const presentedNow = presentTemporaryContent(
      lowerThirdBrowseState(),
      announcementEntry.contentId,
      { outputLook: 'full' },
    )

    expect(
      resolveOnAirOutputLook(presentTemporaryContent(presentedNow, 'announcement:other'))
        .source,
    ).toBe('operator')
    expect(
      resolveOnAirOutputLook(presentSourceBrowseContent(presentedNow, quranContent.id))
        .source,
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
    const presentedNow = presentTemporaryContent(
      lowerThirdBrowseState(),
      announcementEntry.contentId,
      { outputLook: 'full' },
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
    const state = presentTemporaryContent(
      lowerThirdBrowseState(),
      announcementEntry.contentId,
      { outputLook: 'full' },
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

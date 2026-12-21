import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getLivePresenterView,
  getOnAirPresenterState,
  present,
  resolveOnAirOutputLook,
  select,
  step,
} from './index'
import type {
  PresenterSelectTarget,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './index'

const navigation: PresenterSourceNavigation = {
  getNextContentId: (contentId) => `${contentId}+1`,
  getPreviousContentId: (contentId) => `${contentId}-1`,
}

const announcement: ContentItem = {
  id: 'announcement:parking',
  kind: 'announcement',
  title: 'Parking notice',
  segments: [
    createTextSegment({
      id: 'announcement:parking:primary',
      role: 'primary',
      text: 'Cars are being towed',
      language: 'en',
    }),
  ],
  source: { sourceKind: 'manual', label: 'Manual local entry' },
  tags: [],
  moderationState: 'private',
  createdAt: '2026-06-26T18:00:00.000Z',
  updatedAt: '2026-06-26T18:00:00.000Z',
}

const lookEntry = createQueueEntryFromContent(announcement, {
  id: 'queue:parking',
  outputLookOverride: 'alert-banner',
})
const plainEntry = {
  id: 'queue:plain',
  contentId: 'quran:2:255',
  contentKind: 'quran_verse' as const,
  title: 'Al-Baqarah 2:255',
}

function onAirAt(contentId: string): PresenterSessionState {
  return present(select(createPresenterSessionState(), { kind: 'source', contentId }))
}

function withQueue(state: PresenterSessionState): PresenterSessionState {
  return addQueueEntry(addQueueEntry(state, lookEntry), plainEntry)
}

describe('select', () => {
  const selectTargets: readonly [string, PresenterSelectTarget][] = [
    ['a source item', { kind: 'source', contentId: 'quran:36:1' }],
    ['temporary content', { kind: 'temporary', contentId: announcement.id }],
    ['a queue row', { kind: 'queue', index: 1 }],
    ['playlist mode', { kind: 'mode', mode: 'playlist' }],
  ]

  it.each(selectTargets)(
    'never changes what is on air when selecting %s',
    (_, target) => {
      const live = withQueue(onAirAt('quran:2:255'))
      const selected = select(live, target)

      expect(selected.live).toEqual(live.live)
      expect(selected.live?.contentId).toBe('quran:2:255')
    },
  )

  it('moves the selection', () => {
    const selected = select(onAirAt('quran:2:255'), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(selected.selectedContentId).toBe('quran:36:1')
    expect(selected.live?.contentId).toBe('quran:2:255')
  })

  it('leaves nothing on air when nothing was on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(
      select(nothingLive, { kind: 'source', contentId: 'quran:36:1' }).live,
    ).toBeNull()
  })

  it('keeps the on-air look of the live item while another queue row is only selected', () => {
    const onAirWithLook = present(
      select(withQueue(onAirAt('quran:1:1')), { kind: 'queue', index: 0 }),
    )
    const browsing = select(onAirWithLook, { kind: 'queue', index: 1 })

    expect(resolveOnAirOutputLook(browsing)).toEqual({
      look: 'alert-banner',
      source: 'playlist-entry',
    })
    expect(getOnAirPresenterState(browsing).display.outputLook).toBe('alert-banner')
  })
})

describe('present', () => {
  it('sets live to the selection', () => {
    const selected = select(createPresenterSessionState(), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(present(selected).live).toEqual({
      contentId: 'quran:36:1',
      mode: 'source-browse',
    })
  })

  it('records the playlist entry that went on air', () => {
    const state = present(
      select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 0 }),
    )

    expect(state.live).toEqual({
      contentId: announcement.id,
      mode: 'playlist',
      queueEntryId: 'queue:parking',
    })
  })

  it('carries the selection snapshot so non-library content can go on air', () => {
    const selected = {
      ...select(createPresenterSessionState(), {
        kind: 'temporary',
        contentId: announcement.id,
      }),
      activeContentSnapshot: announcement,
    }

    expect(present(selected).live?.contentSnapshot).toEqual(announcement)
  })

  it('keeps a present-now look only for the content it was asked for', () => {
    const temporary = select(createPresenterSessionState(), {
      kind: 'temporary',
      contentId: announcement.id,
    })
    const withLook = present(temporary, { outputLook: 'full' })

    expect(resolveOnAirOutputLook(withLook)).toEqual({
      look: 'full',
      source: 'present-now',
    })
    expect(resolveOnAirOutputLook(present(withLook))).toEqual({
      look: 'lower-third',
      source: 'operator',
    })
  })

  it('does not move the selection', () => {
    const selected = select(createPresenterSessionState(), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(present(selected).selectedContentId).toBe('quran:36:1')
  })

  it('puts the selection on air when nothing was on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(present(nothingLive).live?.contentId).toBe('quran:1:1')
  })
})

describe('step', () => {
  const stepCases = [
    {
      name: 'carries live with the selection when the selection is on air',
      before: () => onAirAt('quran:36:1'),
      direction: 'next' as const,
      selected: 'quran:36:1+1',
      live: 'quran:36:1+1',
    },
    {
      name: 'carries live backwards too',
      before: () => onAirAt('quran:36:1'),
      direction: 'previous' as const,
      selected: 'quran:36:1-1',
      live: 'quran:36:1-1',
    },
    {
      name: 'carries live to the new selection when the selection had moved off the live item',
      before: () =>
        select(onAirAt('quran:2:255'), { kind: 'source', contentId: 'quran:36:1' }),
      direction: 'next' as const,
      selected: 'quran:36:1+1',
      live: 'quran:36:1+1',
    },
    {
      name: 'only moves the selection when nothing is on air',
      before: () => ({
        ...select(createPresenterSessionState(), {
          kind: 'source',
          contentId: 'quran:36:1',
        }),
        live: null,
      }),
      direction: 'next' as const,
      selected: 'quran:36:1+1',
      live: null,
    },
  ]

  it.each(stepCases)('$name', ({ before, direction, selected, live }) => {
    const state = step(before(), direction, navigation)

    expect(state.selectedContentId).toBe(selected)
    expect(state.live?.contentId ?? null).toBe(live)
  })

  it('steps through the playlist and puts the entry on air with its look', () => {
    const playing = present(
      select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 0 }),
    )
    const stepped = step(playing, 'next', navigation)

    expect(stepped.live).toMatchObject({
      contentId: 'quran:2:255',
      queueEntryId: 'queue:plain',
    })
    expect(resolveOnAirOutputLook(stepped).source).toBe('operator')
  })

  it('drops a present-now look when stepping moves live', () => {
    const presented = present(
      select(createPresenterSessionState(), {
        kind: 'temporary',
        contentId: announcement.id,
      }),
      { outputLook: 'full' },
    )

    expect(resolveOnAirOutputLook(step(presented, 'next', navigation)).source).toBe(
      'operator',
    )
  })
})

describe('getLivePresenterView', () => {
  it('follows the live item while the selection is somewhere else', () => {
    const playing = present(
      select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 1 }),
    )
    const browsing = select(playing, { kind: 'source', contentId: 'quran:36:1' })
    const view = getLivePresenterView(browsing)

    expect(view).toMatchObject({
      mode: 'playlist',
      selectedContentId: 'quran:2:255',
      activeIndex: 1,
    })
  })

  it('is the session itself when nothing is on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(getLivePresenterView(nothingLive)).toBe(nothingLive)
  })
})

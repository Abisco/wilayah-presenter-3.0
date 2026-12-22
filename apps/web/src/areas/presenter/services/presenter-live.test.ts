import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  blank,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getLivePresenterView,
  getOnAirPresenterState,
  isSelectionOnAir,
  present,
  removeEntryKeepingLive,
  resolveOnAirOutputLook,
  select,
  step,
  toggleBlank,
  unblank,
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

  it('falls back to the selection index when the live queue entry no longer exists', () => {
    const playing = present(
      select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 1 }),
    )
    const stale: PresenterSessionState = {
      ...playing,
      live: { ...playing.live!, queueEntryId: 'queue:gone' },
    }

    expect(getLivePresenterView(stale).activeIndex).toBe(stale.activeIndex)
  })

  it('is the session itself when nothing is on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(getLivePresenterView(nothingLive)).toBe(nothingLive)
  })
})

describe('removeEntryKeepingLive', () => {
  const thirdEntry = {
    id: 'queue:third',
    contentId: 'quran:36:1',
    contentKind: 'quran_verse' as const,
    title: 'Ya-Sin 36:1',
  }

  function threeRowSession(): PresenterSessionState {
    return addQueueEntry(withQueue(createPresenterSessionState()), thirdEntry)
  }

  /** Row 1 (queue:plain) on air, then the operator selects `selectedIndex`. */
  function playingRowOneThenSelecting(selectedIndex: number): PresenterSessionState {
    const playing = present(select(threeRowSession(), { kind: 'queue', index: 1 }))

    return select(playing, { kind: 'queue', index: selectedIndex })
  }

  /** Row 1 (queue:plain) on air, then the operator leaves the playlist to browse. */
  function playingRowOneThenBrowsing(): PresenterSessionState {
    const playing = present(select(threeRowSession(), { kind: 'queue', index: 1 }))

    return select(playing, { kind: 'source', contentId: 'quran:55:1' })
  }

  const keepsOnAirCases: readonly {
    name: string
    before: () => PresenterSessionState
    removed: string
    selected: string
  }[] = [
    {
      name: 'removing the on-air row while another row is selected',
      before: () => playingRowOneThenSelecting(0),
      removed: 'queue:plain',
      selected: announcement.id,
    },
    {
      name: 'removing the on-air row while browsing the source',
      before: playingRowOneThenBrowsing,
      removed: 'queue:plain',
      selected: 'quran:55:1',
    },
  ]

  it.each(keepsOnAirCases)('keeps the content on air: $name', (testCase) => {
    const before = testCase.before()
    const after = removeEntryKeepingLive(before, testCase.removed)

    expect(after.queue.map((entry) => entry.id)).not.toContain(testCase.removed)
    expect(after.live).toMatchObject({ contentId: 'quran:2:255' })
    expect(after.live?.queueEntryId).toBeUndefined()
    expect(after.live?.outputLook).toBeUndefined()
    expect(after.selectedContentId).toBe(testCase.selected)
    expect(getOnAirPresenterState(after).display.outputLook).toBe(
      before.display.outputLook,
    )
    expect(getLivePresenterView(after).selectedContentId).toBe('quran:2:255')
  })

  it('keeps the live snapshot when the on-air row is removed', () => {
    const before = playingRowOneThenSelecting(0)
    const live = { ...before.live, contentSnapshot: announcement }
    const after = removeEntryKeepingLive(
      { ...before, live } as PresenterSessionState,
      'queue:plain',
    )

    expect(after.live?.contentSnapshot).toBe(announcement)
  })

  const neverTouchesLiveCases: readonly {
    name: string
    before: () => PresenterSessionState
    removed: string
  }[] = [
    {
      name: 'a non-live row while another row is selected',
      before: () => playingRowOneThenSelecting(0),
      removed: 'queue:third',
    },
    {
      name: 'the selected row while live is on a different row',
      before: () => playingRowOneThenSelecting(2),
      removed: 'queue:third',
    },
    {
      name: 'a non-live row while browsing the source',
      before: playingRowOneThenBrowsing,
      removed: 'queue:parking',
    },
  ]

  it.each(neverTouchesLiveCases)('never changes what is on air: $name', (testCase) => {
    const before = testCase.before()
    const after = removeEntryKeepingLive(before, testCase.removed)

    expect(after.queue.map((entry) => entry.id)).not.toContain(testCase.removed)
    expect(after.live).toEqual(before.live)
  })

  it('keeps the removed content on air and moves only the selection to the neighbour', () => {
    const playing = present(select(threeRowSession(), { kind: 'queue', index: 1 }))
    const after = removeEntryKeepingLive(playing, 'queue:plain')

    expect(after.live).toMatchObject({ contentId: 'quran:2:255' })
    expect(after.live?.queueEntryId).toBeUndefined()
    expect(after.selectedContentId).toBe('quran:36:1')
    expect(isSelectionOnAir(after)).toBe(false)
  })

  it.each([
    ['selected and on air', 0],
    ['on air while another row is selected', 1],
  ])(
    'keeps the resolved look of a row with its own look when it is %s',
    (_, selected) => {
      const onAir = present(
        select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 0 }),
      )
      const before = select(onAir, { kind: 'queue', index: selected })
      const after = removeEntryKeepingLive(before, 'queue:parking')

      expect(resolveOnAirOutputLook(before)).toEqual({
        look: 'alert-banner',
        source: 'playlist-entry',
      })
      expect(resolveOnAirOutputLook(after).look).toBe('alert-banner')
      expect(getOnAirPresenterState(after).display.outputLook).toBe('alert-banner')
      expect(after.live?.queueEntryId).toBeUndefined()
      expect(after.display.outputLook).toBe(before.display.outputLook)
    },
  )

  it('points the follow strip at the detached item, not the neighbour row', () => {
    const onAir = present(
      select(withQueue(createPresenterSessionState()), { kind: 'queue', index: 0 }),
    )
    const after = removeEntryKeepingLive(onAir, 'queue:parking')
    const view = getLivePresenterView(after)

    expect(view.mode).toBe('source-browse')
    expect(view.selectedContentId).toBe(announcement.id)
  })

  it('ignores an unknown row id', () => {
    const before = playingRowOneThenSelecting(0)

    expect(removeEntryKeepingLive(before, 'queue:missing')).toBe(before)
  })

  it('leaves a session with nothing on air without a live pointer', () => {
    const nothingLive = { ...threeRowSession(), live: null }

    expect(removeEntryKeepingLive(nothingLive, 'queue:plain').live).toBeNull()
  })
})

describe('blank', () => {
  it('blanks the output without touching what is on air or selected', () => {
    const onAir = select(onAirAt('quran:36:1'), {
      kind: 'source',
      contentId: 'quran:2:1',
    })
    const blanked = blank(onAir)

    expect(blanked.blanked).toBe(true)
    expect(blanked.live).toEqual(onAir.live)
    expect(blanked.selectedContentId).toBe('quran:2:1')
  })

  it('is not the same as having nothing on air', () => {
    const nothingOnAir = { ...createPresenterSessionState(), live: null }

    expect(nothingOnAir.blanked).toBe(false)
    expect(blank(nothingOnAir)).toMatchObject({ blanked: true, live: null })
    expect(blank(onAirAt('quran:36:1')).live).not.toBeNull()
  })

  it('starts unblanked and returns the same session when already in that state', () => {
    const state = onAirAt('quran:36:1')

    expect(state.blanked).toBe(false)
    expect(unblank(state)).toBe(state)
    const blanked = blank(state)

    expect(blank(blanked)).toBe(blanked)
  })

  it('unblanks back to the same item that was on air', () => {
    const onAir = onAirAt('quran:36:1')
    const unblanked = unblank(blank(onAir))

    expect(unblanked.blanked).toBe(false)
    expect(unblanked.live).toEqual(onAir.live)
  })

  it('toggles', () => {
    const onAir = onAirAt('quran:36:1')

    expect(toggleBlank(onAir).blanked).toBe(true)
    expect(toggleBlank(toggleBlank(onAir)).blanked).toBe(false)
  })

  it('keeps a blank, and what is on air, when only the selection moves', () => {
    const blanked = blank(onAirAt('quran:36:1'))
    const selected = select(blanked, { kind: 'source', contentId: 'quran:2:255' })

    expect(selected.blanked).toBe(true)
    expect(selected.selectedContentId).toBe('quran:2:255')
    expect(selected.live).toEqual(blanked.live)
  })

  it('unblanks when something is presented, whatever the selection was', () => {
    const blanked = blank(onAirAt('quran:36:1'))
    const presented = present(
      select(blanked, { kind: 'source', contentId: 'quran:2:255' }),
    )

    expect(presented.blanked).toBe(false)
    expect(presented.live?.contentId).toBe('quran:2:255')
  })

  it('unblanks when the blanked item itself is presented again', () => {
    expect(present(blank(onAirAt('quran:36:1'))).blanked).toBe(false)
  })

  it.each(['next', 'previous'] as const)(
    'unblanks when stepping %s while something is on air',
    (direction) => {
      const stepped = step(blank(onAirAt('quran:36:1')), direction, navigation)

      expect(stepped.blanked).toBe(false)
      expect(stepped.live?.contentId).toBe(stepped.selectedContentId)
    },
  )

  it('keeps a blank when selecting, which never changes the output', () => {
    const blanked = blank(onAirAt('quran:36:1'))
    const selected = select(blanked, { kind: 'source', contentId: 'quran:2:255' })

    expect(selected.blanked).toBe(true)
    expect(selected.live).toEqual(blanked.live)
  })

  it('keeps a blank and the content when removing the on-air selected row', () => {
    const queued = withQueue(createPresenterSessionState())
    const playing = present(select(queued, { kind: 'queue', index: 0 }))
    const blanked = blank(playing)
    const removed = removeEntryKeepingLive(blanked, 'queue:parking')

    expect(removed.blanked).toBe(true)
    expect(removed.live?.contentId).toBe(playing.live?.contentId)
    expect(removed.live?.queueEntryId).toBeUndefined()
  })
})

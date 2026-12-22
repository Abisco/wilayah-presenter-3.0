import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getLiveReference,
  present,
  presentContent,
  resolveOnAirOutputLook,
  select,
} from './index'
import type {
  PresenterSessionAction,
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

const quranItems = quranFixtureVerses
  .slice(0, 3)
  .map((verse) => quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }))
const library = new Map<string, ContentItem>(
  [...quranItems, announcement].map((item) => [item.id, item]),
)

function apply(
  state: PresenterSessionState,
  action: PresenterSessionAction,
): PresenterSessionState {
  return applyPresenterSessionAction(
    state,
    action,
    (contentId, snapshot) =>
      (snapshot?.id === contentId ? snapshot : library.get(contentId)) ?? null,
  )
}

function playlistSession(): PresenterSessionState {
  const queue = [...quranItems, announcement].map((item, index) =>
    createQueueEntryFromContent(item, { id: `queue:${index}` }),
  )
  const empty = createPresenterSessionState()

  return queue.reduce(addQueueEntry, empty)
}

function expectLiveFollowsSelection(state: PresenterSessionState) {
  expect(state.live).not.toBeNull()
  expect(state.live?.contentId).toBe(state.selectedContentId)
  expect(state.live?.mode).toBe(state.mode)

  if (state.mode === 'playlist') {
    expect(state.live?.queueEntryId).toBe(state.queue[state.activeIndex]?.id)
  }
}

describe('applyPresenterSessionAction carries live onto the selection', () => {
  const followingActions: readonly [string, () => PresenterSessionState][] = [
    [
      'present-selection after a set-mode',
      () =>
        apply(apply(playlistSession(), { type: 'set-mode', mode: 'playlist' }), {
          type: 'present-selection',
        }),
    ],
    [
      'present-content for source content',
      () =>
        apply(createPresenterSessionState(), {
          type: 'present-content',
          content: quranItems[1] as ContentItem,
        }),
    ],
    [
      'present-content for temporary content',
      () =>
        apply(createPresenterSessionState(), {
          type: 'present-content',
          content: announcement,
          options: { outputLookOverride: 'full' },
        }),
    ],
    [
      'present-selection after a select-entry',
      () =>
        apply(apply(playlistSession(), { type: 'select-entry', index: 2 }), {
          type: 'present-selection',
        }),
    ],
    [
      'step next in source browse',
      () =>
        apply(createPresenterSessionState(), {
          type: 'step',
          direction: 'next',
          navigation,
        }),
    ],
    [
      'step previous in the playlist',
      () =>
        apply(
          apply(apply(playlistSession(), { type: 'select-entry', index: 2 }), {
            type: 'present-selection',
          }),
          { type: 'step', direction: 'previous', navigation },
        ),
    ],
    [
      'step-to-hydrated-source while still on the starting item',
      () =>
        apply(createPresenterSessionState(), {
          type: 'step-to-hydrated-source',
          fromContentId: 'quran:1:1',
          contentId: 'quran:1:2',
          blankedAtRequest: false,
          liveAtRequest: getLiveReference(createPresenterSessionState()),
        }),
    ],
  ]

  it.each(followingActions)('live equals the selection after %s', (_, run) => {
    expectLiveFollowsSelection(run())
  })

  it('keeps the on-air snapshot of custom content after present-content', () => {
    const state = apply(createPresenterSessionState(), {
      type: 'present-content',
      content: announcement,
    })

    expect(state.live?.contentSnapshot?.id).toBe(announcement.id)
    expect(state.activeContentSnapshot?.id).toBe(announcement.id)
  })

  it('drops a stale step-to-hydrated-source once the operator moved elsewhere', () => {
    const moved = select(createPresenterSessionState(), {
      kind: 'source',
      contentId: 'quran:36:1',
    })

    expect(
      apply(moved, {
        type: 'step-to-hydrated-source',
        fromContentId: 'quran:1:1',
        contentId: 'quran:1:2',
        blankedAtRequest: false,
        liveAtRequest: getLiveReference(moved),
      }),
    ).toBe(moved)
  })

  it('leaves nothing on air when stepping a session that had nothing on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(
      apply(nothingLive, { type: 'step', direction: 'next', navigation }).live,
    ).toBeNull()
    expect(
      apply(nothingLive, {
        type: 'step-to-hydrated-source',
        fromContentId: 'quran:1:1',
        contentId: 'quran:1:2',
        blankedAtRequest: false,
        liveAtRequest: null,
      }).live,
    ).toBeNull()
  })
})

describe('applyPresenterSessionAction selecting never changes the hall', () => {
  const quranTwo = quranItems[1] as ContentItem
  const onAirOne = present(
    select(createPresenterSessionState(), {
      kind: 'source',
      contentId: quranItems[0]!.id,
    }),
  )
  const selectOnly: readonly [string, PresenterSessionAction][] = [
    ['select-content for library content', { type: 'select-content', content: quranTwo }],
    [
      'select-content for content the library cannot rebuild',
      { type: 'select-content', content: announcement },
    ],
    ['select-entry', { type: 'select-entry', index: 2 }],
    ['set-mode to playlist', { type: 'set-mode', mode: 'playlist' }],
    ['set-mode to source-browse', { type: 'set-mode', mode: 'source-browse' }],
  ]

  function withQueue(state: PresenterSessionState): PresenterSessionState {
    return { ...playlistSession(), live: state.live, blanked: state.blanked }
  }

  it.each(selectOnly)('%s leaves live exactly as it was', (_, action) => {
    const before = withQueue(onAirOne)
    const after = apply(before, action)

    expect(after.live).toEqual(before.live)
    expect(after.blanked).toBe(false)
  })

  it.each(selectOnly)('%s keeps a blank', (_, action) => {
    const blanked = withQueue({ ...onAirOne, blanked: true })

    expect(apply(blanked, action).blanked).toBe(true)
    expect(apply(blanked, action).live).toEqual(blanked.live)
  })

  it.each(selectOnly)('%s leaves nothing on air when nothing was', (_, action) => {
    const nothingLive = { ...playlistSession(), live: null }

    expect(apply(nothingLive, action).live).toBeNull()
  })

  it('select-content moves only the selection, with an idle copy of custom content', () => {
    const after = apply(onAirOne, { type: 'select-content', content: announcement })

    expect(after.selectedContentId).toBe(announcement.id)
    expect(after.activeContentSnapshot?.id).toBe(announcement.id)
    expect(after.live).toEqual(onAirOne.live)
  })

  it('present-selection puts exactly the selection on air and unblanks', () => {
    const browsing = apply(
      { ...onAirOne, blanked: true },
      { type: 'select-content', content: quranTwo },
    )
    const after = apply(browsing, { type: 'present-selection' })

    expect(after.live).toMatchObject({ contentId: quranTwo.id, mode: 'source-browse' })
    expect(after.selectedContentId).toBe(quranTwo.id)
    expect(after.blanked).toBe(false)
  })

  it('present-selection is a no-op while the selection is already on air', () => {
    expect(apply(onAirOne, { type: 'present-selection' })).toBe(onAirOne)
  })

  it('present-selection unblanks a blanked hall showing the selection', () => {
    const blanked = apply(onAirOne, { type: 'toggle-blank' })
    const after = apply(blanked, { type: 'present-selection' })

    expect(after.blanked).toBe(false)
    expect(after.live).toEqual(onAirOne.live)
  })

  it('present-selection from a session with nothing on air puts the selection on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(apply(nothingLive, { type: 'present-selection' }).live?.contentId).toBe(
      nothingLive.selectedContentId,
    )
  })

  it('present-selection records the queue row that went on air', () => {
    const after = apply(apply(playlistSession(), { type: 'select-entry', index: 1 }), {
      type: 'present-selection',
    })

    expect(after.live).toMatchObject({ mode: 'playlist', queueEntryId: 'queue:1' })
  })
})

describe('applyPresenterSessionAction keeps live off the selection when it should', () => {
  function browsingElsewhere(): PresenterSessionState {
    const onAir = present(
      select(createPresenterSessionState(), { kind: 'source', contentId: firstId() }),
    )

    return select(onAir, { kind: 'source', contentId: 'quran:36:1' })
  }

  function firstId() {
    return quranItems[0]?.id ?? ''
  }

  it('does not move live when the display hotkeys change the display', () => {
    const before = browsingElsewhere()
    const after = apply(before, { type: 'display-hotkey', action: 'toggle-arabic' })

    expect(after.live).toEqual(before.live)
    expect(after.display.showArabic).toBe(false)
  })

  it('moves live with the selection when stepping while something is on air', () => {
    const after = apply(browsingElsewhere(), {
      type: 'step',
      direction: 'next',
      navigation,
    })

    expect(after.live?.contentId).toBe(after.selectedContentId)
    expect(after.selectedContentId).toBe('quran:36:1+1')
  })

  it('never changes what is on air when removing a row that is not the on-air selection', () => {
    const onAir = apply(apply(playlistSession(), { type: 'select-entry', index: 2 }), {
      type: 'present-selection',
    })
    const browsing = select(onAir, { kind: 'queue', index: 0 })
    const after = apply(browsing, { type: 'remove-entry', entryId: 'queue:0' })

    expect(after.live).toEqual(onAir.live)
  })

  it('returns the same state for a remove-entry that matches nothing', () => {
    const state = playlistSession()

    expect(apply(state, { type: 'remove-entry', entryId: 'queue:missing' })).toBe(state)
  })
})

describe('applyPresenterSessionAction blanking', () => {
  const onAir = present(
    select(createPresenterSessionState(), {
      kind: 'source',
      contentId: quranItems[0]!.id,
    }),
  )

  it('toggles blank and back without changing what is on air', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })

    expect(blanked.blanked).toBe(true)
    expect(blanked.live).toEqual(onAir.live)
    expect(apply(blanked, { type: 'toggle-blank' })).toEqual(onAir)
  })

  it('unblanks when presenting content or stepping, but not when only selecting', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })
    const unblanking: PresenterSessionAction[] = [
      { type: 'present-content', content: announcement },
      { type: 'present-selection' },
      { type: 'step', direction: 'next', navigation },
    ]

    for (const action of unblanking) {
      expect(apply(blanked, action).blanked).toBe(false)
    }

    const blankedQueue = apply(present(playlistSession()), { type: 'toggle-blank' })

    expect(apply(blankedQueue, { type: 'select-entry', index: 1 }).blanked).toBe(true)
    expect(apply(blanked, { type: 'set-mode', mode: 'source-browse' }).blanked).toBe(true)
  })

  it('keeps a blank through display hotkeys', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })

    expect(
      apply(blanked, { type: 'display-hotkey', action: 'toggle-arabic' }).blanked,
    ).toBe(true)
  })

  it('keeps a blank when removing a row nobody is following or the row on air', () => {
    const onAirRow = apply(apply(playlistSession(), { type: 'select-entry', index: 2 }), {
      type: 'present-selection',
    })
    const blanked = apply(onAirRow, { type: 'toggle-blank' })
    const browsing = select(blanked, { kind: 'queue', index: 0 })

    const otherRowGone = apply(browsing, { type: 'remove-entry', entryId: 'queue:0' })
    const onAirRowGone = apply(blanked, { type: 'remove-entry', entryId: 'queue:2' })

    expect(otherRowGone.queue.map((entry) => entry.id)).not.toContain('queue:0')
    expect(otherRowGone.blanked).toBe(true)
    expect(onAirRowGone.queue.map((entry) => entry.id)).not.toContain('queue:2')
    expect(onAirRowGone.blanked).toBe(true)
  })

  it('unblanks when a hydrated step lands for a Next pressed while blanked', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })
    const hydrated = apply(blanked, {
      type: 'step-to-hydrated-source',
      fromContentId: quranItems[0]!.id,
      contentId: quranItems[1]!.id,
      blankedAtRequest: true,
      liveAtRequest: getLiveReference(onAir),
    })

    expect(hydrated.selectedContentId).toBe(quranItems[1]!.id)
    expect(hydrated.live?.contentId).toBe(quranItems[1]!.id)
    expect(hydrated.blanked).toBe(false)
  })

  it('stays blanked when the operator blanked during the fetch', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })
    const hydrated = apply(blanked, {
      type: 'step-to-hydrated-source',
      fromContentId: quranItems[0]!.id,
      contentId: quranItems[1]!.id,
      blankedAtRequest: false,
      liveAtRequest: getLiveReference(onAir),
    })

    expect(hydrated.live?.contentId).toBe(quranItems[1]!.id)
    expect(hydrated.blanked).toBe(true)
  })

  it('stays unblanked when a hydrated step lands on an unblanked hall', () => {
    const hydrated = apply(onAir, {
      type: 'step-to-hydrated-source',
      fromContentId: quranItems[0]!.id,
      contentId: quranItems[1]!.id,
      blankedAtRequest: false,
      liveAtRequest: getLiveReference(onAir),
    })

    expect(hydrated.live?.contentId).toBe(quranItems[1]!.id)
    expect(hydrated.blanked).toBe(false)
  })

  it('stays blanked, and does not re-present, when a step has nowhere to go', () => {
    const atEnd: PresenterSourceNavigation = {
      getNextContentId: (contentId) => contentId,
      getPreviousContentId: (contentId) => contentId,
    }
    const blanked = apply(onAir, { type: 'toggle-blank' })

    expect(apply(blanked, { type: 'step', direction: 'next', navigation: atEnd })).toBe(
      blanked,
    )

    const lastRow = apply(apply(playlistSession(), { type: 'select-entry', index: 3 }), {
      type: 'present-selection',
    })
    const blankedLast = apply(lastRow, { type: 'toggle-blank' })

    expect(apply(blankedLast, { type: 'step', direction: 'next', navigation })).toBe(
      blankedLast,
    )
    expect(
      apply(blankedLast, { type: 'step', direction: 'previous', navigation }).blanked,
    ).toBe(false)
  })
})

describe('applyPresenterSessionAction present while blanked', () => {
  it('only unblanks a present-now item, keeping the look it went on air with', () => {
    const live = presentContent(createPresenterSessionState(), announcement, {
      outputLookOverride: 'alert-banner',
    })
    const blanked = apply(live, { type: 'toggle-blank' })
    const after = apply(blanked, { type: 'present-selection' })

    expect(after.blanked).toBe(false)
    expect(after.live).toEqual(live.live)
    expect(after.live?.outputLook).toBe('alert-banner')
    expect(resolveOnAirOutputLook(after)).toEqual({
      look: 'alert-banner',
      source: 'present-now',
    })
  })

  it('unblanks a playlist row without rebuilding its live pointer', () => {
    const onAirRow = apply(apply(playlistSession(), { type: 'select-entry', index: 1 }), {
      type: 'present-selection',
    })
    const blanked = apply(onAirRow, { type: 'toggle-blank' })
    const after = apply(blanked, { type: 'present-selection' })

    expect(after.blanked).toBe(false)
    expect(after.live).toBe(onAirRow.live)
  })

  it('still puts a different selection on air when blanked', () => {
    const onAirRow = apply(apply(playlistSession(), { type: 'select-entry', index: 1 }), {
      type: 'present-selection',
    })
    const blanked = apply(onAirRow, { type: 'toggle-blank' })
    const after = apply(apply(blanked, { type: 'select-entry', index: 2 }), {
      type: 'present-selection',
    })

    expect(after.blanked).toBe(false)
    expect(after.live?.queueEntryId).toBe('queue:2')
  })
})

describe('applyPresenterSessionAction removing the selected, on-air row', () => {
  it('keeps its content on air, detached, and moves only the selection', () => {
    const onAirRow = apply(apply(playlistSession(), { type: 'select-entry', index: 1 }), {
      type: 'present-selection',
    })
    const after = apply(onAirRow, { type: 'remove-entry', entryId: 'queue:1' })

    expect(after.live?.contentId).toBe(onAirRow.live?.contentId)
    expect(after.live?.queueEntryId).toBeUndefined()
    expect(after.selectedContentId).toBe(after.queue[after.activeIndex]?.contentId)
    expect(after.selectedContentId).not.toBe(onAirRow.live?.contentId)
    expect(after.blanked).toBe(false)
    expect(after.display).toEqual(onAirRow.display)
  })
})

describe('applyPresenterSessionAction hydrated steps that land late', () => {
  const landing = (
    state: PresenterSessionState,
    liveAtRequest: ReturnType<typeof getLiveReference>,
  ) =>
    apply(state, {
      type: 'step-to-hydrated-source',
      fromContentId: quranItems[0]!.id,
      contentId: quranItems[1]!.id,
      blankedAtRequest: false,
      liveAtRequest,
    })
  const onAir = present(
    select(createPresenterSessionState(), {
      kind: 'source',
      contentId: quranItems[0]!.id,
    }),
  )

  it('does not put anything on air when nothing was on air at request time', () => {
    const nothingLive = { ...onAir, live: null }
    const landed = landing(nothingLive, null)

    expect(landed.selectedContentId).toBe(quranItems[1]!.id)
    expect(landed.live).toBeNull()
  })

  it('leaves the hall alone when the operator presented the same item meanwhile', () => {
    const nothingLive = { ...onAir, live: null }
    const request = getLiveReference(nothingLive)
    const presentedMeanwhile = apply(nothingLive, { type: 'present-selection' })
    const landed = landing(presentedMeanwhile, request)

    expect(landed.selectedContentId).toBe(quranItems[1]!.id)
    expect(landed.live).toEqual(presentedMeanwhile.live)
    expect(landed.live?.contentId).toBe(quranItems[0]!.id)
  })

  it('leaves the hall alone when something else went on air meanwhile', () => {
    const request = getLiveReference(onAir)
    const otherOnAir = apply(onAir, { type: 'present-content', content: announcement })
    const reselected = select(otherOnAir, {
      kind: 'source',
      contentId: quranItems[0]!.id,
    })
    const landed = landing(reselected, request)

    expect(landed.live?.contentId).toBe(announcement.id)
  })

  it('still carries live when the same item stayed on air', () => {
    const landed = landing(onAir, getLiveReference(onAir))

    expect(landed.live?.contentId).toBe(quranItems[1]!.id)
  })
})

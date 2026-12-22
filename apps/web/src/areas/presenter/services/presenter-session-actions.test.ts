import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  present,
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

describe('applyPresenterSessionAction keeps live on the selection', () => {
  const followingActions: readonly [string, () => PresenterSessionState][] = [
    [
      'set-mode to playlist',
      () => apply(playlistSession(), { type: 'set-mode', mode: 'playlist' }),
    ],
    [
      'set-mode back to source-browse',
      () =>
        apply(apply(playlistSession(), { type: 'set-mode', mode: 'playlist' }), {
          type: 'set-mode',
          mode: 'source-browse',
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
    ['select-entry', () => apply(playlistSession(), { type: 'select-entry', index: 2 })],
    [
      'remove-entry of the selected, on-air row',
      () =>
        apply(apply(playlistSession(), { type: 'select-entry', index: 1 }), {
          type: 'remove-entry',
          entryId: 'queue:1',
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
        apply(apply(playlistSession(), { type: 'select-entry', index: 2 }), {
          type: 'step',
          direction: 'previous',
          navigation,
        }),
    ],
    [
      'step-to-hydrated-source while still on the starting item',
      () =>
        apply(createPresenterSessionState(), {
          type: 'step-to-hydrated-source',
          fromContentId: 'quran:1:1',
          contentId: 'quran:1:2',
          blankedAtRequest: false,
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
      }).live,
    ).toBeNull()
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
    const onAir = apply(playlistSession(), { type: 'select-entry', index: 2 })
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

  it('unblanks when presenting content, selecting a queue row or stepping', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })
    const actions: PresenterSessionAction[] = [
      { type: 'present-content', content: announcement },
      { type: 'step', direction: 'next', navigation },
      { type: 'set-mode', mode: 'source-browse' },
    ]

    for (const action of actions) {
      expect(apply(blanked, action).blanked).toBe(false)
    }

    const queued = playlistSession()
    const blankedQueue = apply(present(queued), { type: 'toggle-blank' })

    expect(apply(blankedQueue, { type: 'select-entry', index: 1 }).blanked).toBe(false)
  })

  it('keeps a blank through display hotkeys', () => {
    const blanked = apply(onAir, { type: 'toggle-blank' })

    expect(
      apply(blanked, { type: 'display-hotkey', action: 'toggle-arabic' }).blanked,
    ).toBe(true)
  })

  it('keeps a blank when removing a row nobody is following or the row on air', () => {
    const onAirRow = apply(playlistSession(), { type: 'select-entry', index: 2 })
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

    const lastRow = apply(playlistSession(), { type: 'select-entry', index: 3 })
    const blankedLast = apply(lastRow, { type: 'toggle-blank' })

    expect(apply(blankedLast, { type: 'step', direction: 'next', navigation })).toBe(
      blankedLast,
    )
    expect(
      apply(blankedLast, { type: 'step', direction: 'previous', navigation }).blanked,
    ).toBe(false)
  })
})

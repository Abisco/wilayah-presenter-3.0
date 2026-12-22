import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  isSelectionOnAir,
  present,
  resolveOnAirOutputLook,
} from './index'
import type {
  PresenterSessionAction,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './index'

const notice: ContentItem = {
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

const [verseOne, verseTwo, verseThree] = quranFixtureVerses
  .slice(0, 3)
  .map((verse) =>
    quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }),
  ) as [ContentItem, ContentItem, ContentItem]
const libraryOrder = [verseOne.id, verseTwo.id, verseThree.id]
const library = new Map<string, ContentItem>(
  [verseOne, verseTwo, verseThree, notice].map((item) => [item.id, item]),
)

const navigation: PresenterSourceNavigation = {
  getNextContentId: (contentId) =>
    libraryOrder[
      Math.min(libraryOrder.indexOf(contentId) + 1, libraryOrder.length - 1)
    ] ?? contentId,
  getPreviousContentId: (contentId) =>
    libraryOrder[Math.max(libraryOrder.indexOf(contentId) - 1, 0)] ?? contentId,
}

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

const next = (state: PresenterSessionState) =>
  apply(state, { type: 'step', direction: 'next', navigation })
const previous = (state: PresenterSessionState) =>
  apply(state, { type: 'step', direction: 'previous', navigation })

/**
 * The Queue is deliberately in a different order from the Library, across kinds, so a
 * step that follows the wrong list lands somewhere different.
 */
const queueContent = [notice, verseThree, verseOne] as const

function withQueue(state = createPresenterSessionState()): PresenterSessionState {
  return queueContent.reduce(
    (current, item, index) =>
      addQueueEntry(current, createQueueEntryFromContent(item, { id: `queue:${index}` })),
    state,
  )
}

function libraryAt(contentId: string): PresenterSessionState {
  return apply(withQueue(), { type: 'select-content', content: library.get(contentId)! })
}

describe('the arrows follow the list the last selection came from', () => {
  it('follows the Library after a Library pick, whatever the Queue holds', () => {
    const state = libraryAt(verseOne.id)

    expect(state.mode).toBe('source-browse')
    expect(next(state).selectedContentId).toBe(verseTwo.id)
    expect(previous(next(state)).selectedContentId).toBe(verseOne.id)
  })

  it('follows the Queue after a Queue pick, whatever the Library holds', () => {
    const state = apply(libraryAt(verseOne.id), { type: 'select-entry', index: 0 })

    expect(state.mode).toBe('playlist')
    expect(state.selectedContentId).toBe(notice.id)
    expect(next(state).selectedContentId).toBe(verseThree.id)
    expect(next(next(state)).selectedContentId).toBe(verseOne.id)
    expect(previous(next(state)).selectedContentId).toBe(notice.id)
  })

  it('switches back and forth with every pick, keeping each list where it was', () => {
    const inQueue = apply(libraryAt(verseTwo.id), { type: 'select-entry', index: 1 })
    const backInLibrary = apply(inQueue, {
      type: 'select-content',
      content: verseOne,
    })
    const backInQueue = apply(backInLibrary, { type: 'select-entry', index: 1 })

    expect(inQueue.mode).toBe('playlist')
    expect(backInLibrary.mode).toBe('source-browse')
    expect(next(backInLibrary).selectedContentId).toBe(verseTwo.id)
    expect(backInQueue.mode).toBe('playlist')
    expect(next(backInQueue).selectedContentId).toBe(verseOne.id)
  })

  it('never falls through to the other list at the end of the one it follows', () => {
    const lastRow = apply(libraryAt(verseOne.id), { type: 'select-entry', index: 2 })
    const firstRow = apply(lastRow, { type: 'select-entry', index: 0 })

    expect(next(lastRow)).toBe(lastRow)
    expect(previous(firstRow)).toBe(firstRow)
  })

  it('keeps a Library anchor through a Queue visit', () => {
    const visited = apply(libraryAt(verseTwo.id), { type: 'select-entry', index: 0 })

    expect(visited.browseContentId).toBe(verseTwo.id)
    expect(visited.activeIndex).toBe(0)
  })

  it('follows the Library from the last Library position after a notice pick', () => {
    const picked = apply(libraryAt(verseTwo.id), {
      type: 'select-content',
      content: notice,
    })

    expect(picked.mode).toBe('source-browse')
    expect(picked.selectedContentId).toBe(notice.id)
    expect(picked.browseContentId).toBe(verseTwo.id)
    expect(next(picked).selectedContentId).toBe(verseThree.id)
  })

  it('carries what is on air along whichever list it follows', () => {
    const onAir = present(
      apply(libraryAt(verseOne.id), { type: 'select-entry', index: 1 }),
    )
    const carried = next(onAir)

    expect(carried.live).toMatchObject({
      contentId: verseOne.id,
      mode: 'playlist',
      queueEntryId: 'queue:2',
    })
  })

  it('does not put a Queue pick on air', () => {
    const live = present(libraryAt(verseTwo.id))
    const picked = apply(live, { type: 'select-entry', index: 0 })

    expect(picked.live).toEqual(live.live)
    expect(isSelectionOnAir(picked)).toBe(false)
  })
})

describe('removing a Queue row', () => {
  const inQueueAt = (index: number) =>
    apply(libraryAt(verseOne.id), { type: 'select-entry', index })

  it('keeps the selection and the Queue when a row above it goes', () => {
    const removed = apply(inQueueAt(2), { type: 'remove-entry', entryId: 'queue:0' })

    expect(removed.mode).toBe('playlist')
    expect(removed.selectedContentId).toBe(verseOne.id)
    expect(removed.activeIndex).toBe(1)
    expect(previous(removed).selectedContentId).toBe(verseThree.id)
  })

  it('moves the selection to the row that took its place, still following the Queue', () => {
    const removed = apply(inQueueAt(1), { type: 'remove-entry', entryId: 'queue:1' })

    expect(removed.mode).toBe('playlist')
    expect(removed.selectedContentId).toBe(verseOne.id)
    expect(previous(removed).selectedContentId).toBe(notice.id)
  })

  it('moves the selection up when the last row goes', () => {
    const removed = apply(inQueueAt(2), { type: 'remove-entry', entryId: 'queue:2' })

    expect(removed.mode).toBe('playlist')
    expect(removed.selectedContentId).toBe(verseThree.id)
    expect(next(removed)).toBe(removed)
  })

  it('hands the arrows to the Library when the last row goes, without touching the hall', () => {
    const single = apply(
      apply(apply(inQueueAt(0), { type: 'remove-entry', entryId: 'queue:1' }), {
        type: 'remove-entry',
        entryId: 'queue:2',
      }),
      { type: 'present-selection' },
    )
    const emptied = apply(single, { type: 'remove-entry', entryId: 'queue:0' })

    expect(emptied.queue).toHaveLength(0)
    expect(emptied.mode).toBe('source-browse')
    expect(emptied.selectedContentId).toBe(emptied.browseContentId)
    expect(emptied.live).toMatchObject({ contentId: notice.id })
    expect(emptied.live?.queueEntryId).toBeUndefined()
    expect(emptied.selectedContentId).toBe(notice.id)
  })

  it('anchors the Library at the on-air slide when the Queue empties, so Next never goes backwards', () => {
    const onAir = present(
      apply(libraryAt(verseOne.id), { type: 'select-entry', index: 1 }),
    )
    const emptied = ['queue:0', 'queue:2', 'queue:1'].reduce<PresenterSessionState>(
      (current, entryId) => apply(current, { type: 'remove-entry', entryId }),
      onAir,
    )

    expect(emptied.mode).toBe('source-browse')
    expect(emptied.live?.contentId).toBe(verseThree.id)
    expect(emptied.selectedContentId).toBe(verseThree.id)
    expect(emptied.browseContentId).toBe(verseThree.id)
    expect(isSelectionOnAir(emptied)).toBe(true)
    expect(previous(emptied).selectedContentId).toBe(verseTwo.id)
    expect(previous(emptied).live?.contentId).toBe(verseTwo.id)
  })

  it('keeps the last Library pick when nothing is on air as the Queue empties', () => {
    const picked: PresenterSessionState = {
      ...apply(libraryAt(verseOne.id), { type: 'select-entry', index: 1 }),
      live: null,
    }
    const emptied = ['queue:0', 'queue:2', 'queue:1'].reduce<PresenterSessionState>(
      (current, entryId) => apply(current, { type: 'remove-entry', entryId }),
      picked,
    )

    expect(emptied.live).toBeNull()
    expect(emptied.selectedContentId).toBe(verseOne.id)
    expect(next(emptied).selectedContentId).toBe(verseTwo.id)
  })

  it('leaves the selection where it is when the Queue empties while the Library is followed', () => {
    const emptied = ['queue:0', 'queue:2', 'queue:1'].reduce<PresenterSessionState>(
      (current, entryId) => apply(current, { type: 'remove-entry', entryId }),
      present(libraryAt(verseOne.id)),
    )

    expect(emptied.selectedContentId).toBe(verseOne.id)
    expect(next(emptied).selectedContentId).toBe(verseTwo.id)
  })

  it('leaves the selection and the Library arrows alone when the Library was last picked', () => {
    const before = libraryAt(verseTwo.id)
    const removed = apply(before, { type: 'remove-entry', entryId: 'queue:1' })

    expect(removed.mode).toBe('source-browse')
    expect(removed.selectedContentId).toBe(verseTwo.id)
    expect(removed.queue).toHaveLength(2)
    expect(next(removed).selectedContentId).toBe(verseThree.id)
  })

  it('keeps the on-air row on air, detached, while the selection moves on', () => {
    const live = present(inQueueAt(1))
    const removed = apply(live, { type: 'remove-entry', entryId: 'queue:1' })

    expect(removed.live?.contentId).toBe(verseThree.id)
    expect(removed.live?.queueEntryId).toBeUndefined()
    expect(removed.selectedContentId).toBe(verseOne.id)
    expect(removed.mode).toBe('playlist')
    expect(isSelectionOnAir(removed)).toBe(false)
  })
})

describe('Start', () => {
  it('does nothing with an empty Queue, from the Library or anywhere else', () => {
    const state = present(
      apply(createPresenterSessionState(), { type: 'select-content', content: verseTwo }),
    )

    expect(apply(state, { type: 'start-queue' })).toBe(state)
  })

  it('selects and presents row one, and makes the arrows follow the Queue', () => {
    const started = apply(libraryAt(verseTwo.id), { type: 'start-queue' })

    expect(started.mode).toBe('playlist')
    expect(started.activeIndex).toBe(0)
    expect(started.selectedContentId).toBe(notice.id)
    expect(started.live).toMatchObject({ contentId: notice.id, queueEntryId: 'queue:0' })
    expect(isSelectionOnAir(started)).toBe(true)
    expect(next(started).live).toMatchObject({
      contentId: verseThree.id,
      queueEntryId: 'queue:1',
    })
  })

  it('replaces what was on air, and unblanks', () => {
    const blanked = apply(present(libraryAt(verseTwo.id)), { type: 'toggle-blank' })
    const started = apply(blanked, { type: 'start-queue' })

    expect(blanked.blanked).toBe(true)
    expect(started.blanked).toBe(false)
    expect(started.live?.contentId).toBe(notice.id)
  })

  it('starts from row one even when the Queue was picked from further down', () => {
    const lower = apply(libraryAt(verseOne.id), { type: 'select-entry', index: 2 })

    expect(apply(lower, { type: 'start-queue' }).live?.queueEntryId).toBe('queue:0')
  })

  it('is a no-op when row one is already on air and selected', () => {
    const started = apply(libraryAt(verseOne.id), { type: 'start-queue' })

    expect(apply(started, { type: 'start-queue' })).toBe(started)
  })

  it('does nothing while the Queue is already running, so a stray Start never restarts it', () => {
    const started = apply(libraryAt(verseOne.id), { type: 'start-queue' })
    const stepped = next(started)
    const blanked = apply(stepped, { type: 'toggle-blank' })

    expect(apply(stepped, { type: 'start-queue' })).toBe(stepped)
    expect(apply(blanked, { type: 'start-queue' })).toBe(blanked)
    expect(stepped.live?.queueEntryId).toBe('queue:1')
  })

  it('runs again once the Library has been picked, because the Queue is no longer followed', () => {
    const picked = apply(next(apply(libraryAt(verseOne.id), { type: 'start-queue' })), {
      type: 'select-content',
      content: verseTwo,
    })

    expect(apply(picked, { type: 'start-queue' }).live?.queueEntryId).toBe('queue:0')
  })

  it('binds content already on air from the Library to the row, so its own look applies', () => {
    const wide = createQueueEntryFromContent(notice, {
      id: 'queue:wide',
      outputLookOverride: 'full',
    })
    const queued = addQueueEntry(createPresenterSessionState(), wide)
    const onAirFromLibrary = apply(queued, { type: 'present-content', content: notice })
    const started = apply(onAirFromLibrary, { type: 'start-queue' })

    expect(onAirFromLibrary.live?.queueEntryId).toBeUndefined()
    expect(started.live?.queueEntryId).toBe('queue:wide')
    expect(resolveOnAirOutputLook(started)).toEqual({
      look: 'full',
      source: 'playlist-entry',
    })
  })
})

import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getStartBlock,
  startBlockReasons,
} from './index'
import type {
  PresenterLiveGuard,
  PresenterSessionAction,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './index'

function setSlide(number: number): ContentItem {
  const id = `deck:blocked:slide:0${number}`

  return {
    id,
    kind: 'noha',
    title: `Blocked set · Verse ${number}`,
    segments: [
      createTextSegment({ id: `${id}:p`, role: 'primary', text: id, language: 'en' }),
    ],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T18:00:00.000Z',
    updatedAt: '2026-06-26T18:00:00.000Z',
  }
}

const [verseOne, verseTwo] = quranFixtureVerses
  .slice(0, 2)
  .map((verse) =>
    quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }),
  ) as [ContentItem, ContentItem]
const slideOne = setSlide(1)
const slideTwo = setSlide(2)
const library = new Map([verseOne, verseTwo, slideOne, slideTwo].map((i) => [i.id, i]))
const blockedReason = 'The output cannot load this set. Preview only.'
const guard: PresenterLiveGuard = (content) =>
  content.id.startsWith('deck:blocked:') ? blockedReason : null
const navigation: PresenterSourceNavigation = {
  getNextContentId: (id) => (id === slideOne.id ? slideTwo.id : verseTwo.id),
  getPreviousContentId: (id) => (id === slideTwo.id ? slideOne.id : verseOne.id),
}
const resolve = (id: string, snapshot?: ContentItem) =>
  (snapshot?.id === id ? snapshot : library.get(id)) ?? null

function apply(state: PresenterSessionState, action: PresenterSessionAction) {
  return applyPresenterSessionAction(state, action, resolve, guard)
}

function verseOnAir(blanked = false): PresenterSessionState {
  const live = apply(createPresenterSessionState(), {
    type: 'present-content',
    content: verseOne,
  })

  return blanked ? { ...live, blanked: true } : live
}

function previewSlideOne(state = verseOnAir()): PresenterSessionState {
  return apply(state, { type: 'select-content', content: slideOne })
}

function expectLiveUntouched(
  after: PresenterSessionState,
  before: PresenterSessionState,
) {
  expect(after.live).toEqual(before.live)
  expect(after.blanked).toBe(before.blanked)
}

describe('no action moves live onto content the output cannot show', () => {
  it('step: Next from a previewed blocked slide moves the selection and leaves the hall alone', () => {
    const previewing = previewSlideOne()
    const stepped = apply(previewing, { type: 'step', direction: 'next', navigation })

    expect(stepped.selectedContentId).toBe(slideTwo.id)
    expect(stepped.live?.contentId).toBe(verseOne.id)
    expectLiveUntouched(stepped, previewing)
  })

  it('step: Previous onto a blocked slide, and a blanked hall stays blanked', () => {
    const previewing = apply(previewSlideOne(verseOnAir(true)), {
      type: 'select-content',
      content: slideTwo,
    })
    const stepped = apply(previewing, { type: 'step', direction: 'previous', navigation })

    expect(stepped.selectedContentId).toBe(slideOne.id)
    expectLiveUntouched(stepped, previewing)
    expect(stepped.blanked).toBe(true)
  })

  it('step: an unblocked step still carries live, so the guard changes nothing else', () => {
    const stepped = apply(verseOnAir(), { type: 'step', direction: 'next', navigation })

    expect(stepped.live?.contentId).toBe(verseTwo.id)
  })

  it('step-to-hydrated-source: a fetched blocked neighbour is only selected', () => {
    const before = verseOnAir()
    const browsing = { ...before, browseContentId: verseOne.id }
    const landed = apply(browsing, {
      type: 'step-to-hydrated-source',
      blankedAtRequest: false,
      contentId: slideOne.id,
      fromContentId: verseOne.id,
      liveAtRequest: { contentId: verseOne.id },
    })

    expect(landed.selectedContentId).toBe(slideOne.id)
    expectLiveUntouched(landed, browsing)
  })

  it('present-selection and present-content refuse it and keep the selection to preview', () => {
    const previewing = previewSlideOne()

    expectLiveUntouched(apply(previewing, { type: 'present-selection' }), previewing)

    const presented = apply(verseOnAir(), { type: 'present-content', content: slideTwo })

    expect(presented.live?.contentId).toBe(verseOne.id)
    expect(presented.selectedContentId).toBe(slideTwo.id)
  })

  it('start-queue: a blocked first row is not started, and Start says why', () => {
    const queued = addQueueEntry(
      verseOnAir(),
      createQueueEntryFromContent(slideOne, { id: 'queue:0' }),
    )
    const started = apply(queued, { type: 'start-queue' })

    expectLiveUntouched(started, queued)
    expect(getStartBlock(queued, resolve, guard)).toBe('blocked')
    expect(startBlockReasons.blocked).toMatch(/cannot load/i)
    expect(getStartBlock(queued, resolve)).toBeNull()
  })

  it('select-entry: picking a blocked queue row only previews it', () => {
    const queued = addQueueEntry(
      addQueueEntry(
        verseOnAir(),
        createQueueEntryFromContent(verseTwo, { id: 'queue:0' }),
      ),
      createQueueEntryFromContent(slideOne, { id: 'queue:1' }),
    )
    const picked = apply(queued, { type: 'select-entry', index: 1 })

    expect(picked.selectedContentId).toBe(slideOne.id)
    expectLiveUntouched(picked, queued)
  })

  it('Next from a running queue onto a blocked row leaves the hall on the row it shows', () => {
    const queue = [verseOne, slideOne].reduce(
      (state, item, index) =>
        addQueueEntry(state, createQueueEntryFromContent(item, { id: `queue:${index}` })),
      createPresenterSessionState(),
    )
    const running = apply(queue, { type: 'start-queue' })
    const stepped = apply(running, { type: 'step', direction: 'next', navigation })

    expect(running.live?.contentId).toBe(verseOne.id)
    expect(stepped.selectedContentId).toBe(slideOne.id)
    expectLiveUntouched(stepped, running)
  })
})

import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import {
  createManualCountdownTimerSpec,
  createPresentationTextDocument,
  createTextSegment,
} from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  applyContentEdit,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getStartBlock,
  startBlockReasons,
} from './index'
import type { PresenterSessionAction, PresenterSessionState } from './index'

function custom(
  kind: ContentItem['kind'],
  id: string,
  timerSeconds?: number,
): ContentItem {
  return {
    id,
    kind,
    title: id,
    segments: [
      createTextSegment({ id: `${id}:p`, role: 'primary', text: id, language: 'en' }),
    ],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T18:00:00.000Z',
    updatedAt: '2026-06-26T18:00:00.000Z',
    ...(timerSeconds
      ? {
          announcementTimer: createManualCountdownTimerSpec({
            label: 'Maghrib in:',
            durationSeconds: timerSeconds,
          }),
        }
      : {}),
  }
}

const [verseOne, verseTwo] = quranFixtureVerses
  .slice(0, 2)
  .map((verse) =>
    quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }),
  ) as [ContentItem, ContentItem]
const timer = custom('announcement', 'announcement:timer', 600)
const notice = custom('announcement', 'announcement:notice')
const deck = custom('saved_deck', 'deck:set:1')
const library = new Map([verseOne, verseTwo, deck].map((item) => [item.id, item]))

const resolve = (contentId: string, snapshot?: ContentItem) =>
  (snapshot?.id === contentId ? snapshot : library.get(contentId)) ?? null

function apply(state: PresenterSessionState, action: PresenterSessionAction) {
  return applyPresenterSessionAction(state, action, resolve)
}

function queueOf(...items: ContentItem[]) {
  return items.reduce<PresenterSessionState>(
    (state, item, index) =>
      addQueueEntry(state, createQueueEntryFromContent(item, { id: `queue:${index}` })),
    { ...createPresenterSessionState(), live: null },
  )
}

const hasStarted = (content: ContentItem | undefined) =>
  Boolean(content?.announcementTimer && 'startedAt' in content.announcementTimer)

describe('why Start would do nothing', () => {
  it('names an empty Queue, a running Queue and an unloaded first row, in that order', () => {
    const empty = createPresenterSessionState()
    const running = apply(queueOf(verseOne, verseTwo), { type: 'start-queue' })
    const unloaded = addQueueEntry(empty, {
      id: 'queue:x',
      contentId: 'quran:99:9',
      contentKind: 'quran_verse',
      title: 'Not loaded yet',
    })

    expect(getStartBlock(empty, resolve)).toBe('empty')
    expect(getStartBlock(running, resolve)).toBe('running')
    expect(getStartBlock(unloaded, resolve)).toBe('loading')
    expect(getStartBlock(queueOf(verseOne), resolve)).toBeNull()
    expect(startBlockReasons.loading).toContain('Loading the first slide')
  })

  it('does not put an unloaded first row on air, so the hall never goes background-only', () => {
    const unloaded = addQueueEntry(createPresenterSessionState(), {
      id: 'queue:x',
      contentId: 'quran:99:9',
      contentKind: 'quran_verse',
      title: 'Not loaded yet',
    })

    expect(apply(unloaded, { type: 'start-queue' })).toBe(unloaded)
  })

  it('is ready once the first row has loaded', () => {
    const state = addQueueEntry(createPresenterSessionState(), {
      id: 'queue:x',
      contentId: verseTwo.id,
      contentKind: 'quran_verse',
      title: 'Loaded',
    })

    expect(getStartBlock(state, resolve)).toBeNull()
    expect(getStartBlock(state, () => null)).toBe('loading')
  })
})

describe('Start presents row one as stored', () => {
  it('starts a timer in row one, and shows it running in the preview and the hall', () => {
    const started = apply(queueOf(timer, notice), { type: 'start-queue' })

    expect(hasStarted(started.live?.contentSnapshot)).toBe(true)
    expect(started.activeContentSnapshot).toBe(started.live?.contentSnapshot)
  })

  it('puts a plain notice on air from the row own copy', () => {
    const started = apply(queueOf(notice, verseOne), { type: 'start-queue' })

    expect(started.live).toMatchObject({ contentId: notice.id, queueEntryId: 'queue:0' })
    expect(started.live?.contentSnapshot?.id).toBe(notice.id)
  })

  it('puts a deck slide on air by id, from the library like any prepared set', () => {
    const started = apply(queueOf(deck, verseOne), { type: 'start-queue' })

    expect(started.live).toMatchObject({ contentId: deck.id, queueEntryId: 'queue:0' })
    expect(started.live?.contentSnapshot).toBeUndefined()
  })

  it('uses the library text for religious row one when nothing was held', () => {
    const started = apply(queueOf(verseOne), { type: 'start-queue' })

    expect(started.live?.contentSnapshot).toBeUndefined()
    expect(started.activeContentSnapshot).toBeUndefined()
  })

  describe('a held edit on religious text', () => {
    const document = createPresentationTextDocument({ plainText: 'Edited for the room' })
    const first = verseOne.segments[0]!
    const edited: ContentItem = {
      ...verseOne,
      segments: [
        { ...first, presentationText: document.document! },
        ...verseOne.segments.slice(1),
      ],
    }
    const editedText = (content: ContentItem | undefined) =>
      content?.segments[0]?.presentationText?.plainText

    it('is kept when it belongs to the selection Start selects, as click and Enter would', () => {
      const editing = applyContentEdit(
        apply(queueOf(verseOne), { type: 'select-content', content: verseOne }),
        edited,
      )
      const started = apply(editing, { type: 'start-queue' })

      expect(editedText(started.live?.contentSnapshot)).toBe('Edited for the room')
      expect(editedText(started.activeContentSnapshot)).toBe('Edited for the room')
    })

    it('is dropped when it belongs to another selection, leaving the library text', () => {
      const editing = applyContentEdit(
        apply(queueOf(verseTwo), { type: 'select-content', content: verseOne }),
        edited,
      )
      const started = apply(editing, { type: 'start-queue' })

      expect(started.live?.contentId).toBe(verseTwo.id)
      expect(editedText(started.live?.contentSnapshot)).toBeUndefined()
      expect(editedText(started.activeContentSnapshot)).toBeUndefined()
    })
  })
})

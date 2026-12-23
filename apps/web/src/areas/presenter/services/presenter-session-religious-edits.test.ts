import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createPresentationTextDocument } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  applyContentEdit,
  applyPresenterSessionAction,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getPresenterContentItem,
  getPresenterNavigationItems,
  mergeHydratedPresenterContentItems,
} from './index'
import type { PresenterSessionAction, PresenterSessionState } from './index'
import { phaseOneFallbackQuranLibrary } from './phase-one-content'

const quranItems = quranFixtureVerses
  .slice(0, 3)
  .map((verse) => quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }))
const library = new Map<string, ContentItem>(quranItems.map((item) => [item.id, item]))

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

/** What Prepared text does: puts a presentationText document on the first segment. */
function edit(content: ContentItem, plainText: string): ContentItem {
  const document = createPresentationTextDocument({ plainText }).document!
  const [firstSegment, ...rest] = content.segments

  return {
    ...content,
    segments: [{ ...firstSegment!, presentationText: document }, ...rest],
  }
}

const editedText = (content: ContentItem | undefined | null) =>
  content?.segments[0]?.presentationText?.plainText

describe('applyPresenterSessionAction prepared edits to religious text', () => {
  const [first, second] = quranItems as [ContentItem, ContentItem]
  const edited = edit(first, 'Edited for the room')
  const selecting = (content: ContentItem) =>
    apply(
      { ...createPresenterSessionState({ selectedContentId: content.id }), live: null },
      { type: 'select-content', content },
    )
  const withEdit = (state: PresenterSessionState) => applyContentEdit(state, edited)

  it('keeps an edit on the selected verse through Present', () => {
    const presented = apply(withEdit(selecting(first)), { type: 'present-selection' })

    expect(editedText(presented.live?.contentSnapshot)).toBe('Edited for the room')
    expect(editedText(presented.activeContentSnapshot)).toBe('Edited for the room')
  })

  it('keeps what the hall shows when another slide is selected while the edit is live', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const browsing = apply(live, { type: 'select-content', content: second })

    expect(editedText(browsing.live?.contentSnapshot)).toBe('Edited for the room')
    expect(browsing.activeContentSnapshot).toBeUndefined()
  })

  it('shows the edit again when the live verse is selected back', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const away = apply(live, { type: 'select-content', content: second })
    const back = apply(away, { type: 'select-content', content: first })

    expect(editedText(back.activeContentSnapshot)).toBe('Edited for the room')
  })

  it('keeps an unpresented edit when the same verse is selected again', () => {
    const again = apply(withEdit(selecting(first)), {
      type: 'select-content',
      content: first,
    })

    expect(editedText(again.activeContentSnapshot)).toBe('Edited for the room')
    expect(again.live?.contentSnapshot).toBeUndefined()
  })

  it('drops an unpresented edit once the selection moves on, and the next verse is the library text', () => {
    const away = apply(withEdit(selecting(first)), {
      type: 'select-content',
      content: second,
    })
    const presented = apply(away, { type: 'present-selection' })

    expect(away.activeContentSnapshot).toBeUndefined()
    expect(presented.live?.contentSnapshot).toBeUndefined()
  })

  it('never copies unedited library text', () => {
    const presented = apply(selecting(first), { type: 'present-selection' })

    expect(presented.live?.contentSnapshot).toBeUndefined()
    expect(presented.activeContentSnapshot).toBeUndefined()
  })

  it('drops the held copy when the edit is reset to the original', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const reset = applyContentEdit(live, first)

    expect(reset.activeContentSnapshot).toBeUndefined()
    expect(reset.live?.contentSnapshot).toBeUndefined()
  })

  it('presents the library text, and clears the edit, when presented from a library card', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const away = apply(live, { type: 'select-content', content: second })
    const fromCard = apply(away, { type: 'present-content', content: first, options: {} })

    expect(editedText(fromCard.live?.contentSnapshot)).toBeUndefined()
    expect(editedText(fromCard.activeContentSnapshot)).toBeUndefined()
    const reselected = apply(fromCard, { type: 'select-content', content: first })
    expect(editedText(reselected.activeContentSnapshot)).toBeUndefined()
  })

  it('clears an unpresented edit when the same verse is presented from a library card', () => {
    const fromCard = apply(withEdit(selecting(first)), {
      type: 'present-content',
      content: first,
      options: {},
    })

    expect(editedText(fromCard.live?.contentSnapshot)).toBeUndefined()
    expect(editedText(fromCard.activeContentSnapshot)).toBeUndefined()
  })

  it('never writes an edit onto a queue row for religious text', () => {
    const queued = {
      ...selecting(first),
      queue: [createQueueEntryFromContent(first)],
      mode: 'playlist' as const,
      activeIndex: 0,
    }
    const result = withEdit(queued)

    expect(result.queue[0]?.contentSnapshot).toBeUndefined()
    expect(editedText(result.activeContentSnapshot)).toBe('Edited for the room')
  })
})

describe('the fetched-content cache never holds an edit', () => {
  const [first] = quranItems as [ContentItem]
  const hadith: ContentItem = { ...first, id: 'hadith:test:1', kind: 'hadith' }
  const edited = edit(hadith, 'Edited for the room')

  it('skips an edited religious item and keeps the library copy', () => {
    const cache = mergeHydratedPresenterContentItems([hadith], [edited])

    expect(cache).toEqual([hadith])
  })

  it('still caches content that is not religious text, edited or not', () => {
    const note: ContentItem = { ...first, id: 'announcement:x', kind: 'announcement' }
    const editedNote = edit(note, 'Edited')

    expect(mergeHydratedPresenterContentItems([], [editedNote])).toEqual([editedNote])
  })

  it('resolves the library text after the edit is dropped and the item is selected again', () => {
    const cache = mergeHydratedPresenterContentItems([hadith], [edited])
    const byId = new Map(cache.map((item) => [item.id, item]))
    const resolved = getPresenterContentItem(
      hadith.id,
      { quran: phaseOneFallbackQuranLibrary },
      byId,
    )

    expect(editedText(resolved)).toBeUndefined()
  })
})

describe('a hadith that resolves only through the fetched-content map', () => {
  const [verse] = quranItems as [ContentItem]
  const hadith: ContentItem = { ...verse, id: 'hadith:test:1', kind: 'hadith' }
  const byId = new Map<string, ContentItem>([
    [hadith.id, hadith],
    [verse.id, verse],
  ])
  const applyViaMap = (state: PresenterSessionState, action: PresenterSessionAction) =>
    applyPresenterSessionAction(state, action, (contentId, snapshot) =>
      snapshot?.id === contentId ? snapshot : (byId.get(contentId) ?? null),
    )
  const selecting = (content: ContentItem) =>
    applyViaMap(
      { ...createPresenterSessionState({ selectedContentId: content.id }), live: null },
      { type: 'select-content', content },
    )

  it('keeps the edit while selected or on air, and returns library text once neither', () => {
    const edited = applyContentEdit(
      selecting(hadith),
      edit(hadith, 'Edited for the room'),
    )
    const live = applyViaMap(edited, { type: 'present-selection' })
    const away = applyViaMap(live, { type: 'select-content', content: verse })
    const back = applyViaMap(away, { type: 'select-content', content: hadith })

    expect(editedText(live.live?.contentSnapshot)).toBe('Edited for the room')
    expect(editedText(away.live?.contentSnapshot)).toBe('Edited for the room')
    expect(editedText(back.activeContentSnapshot)).toBe('Edited for the room')

    const gone = applyViaMap(
      applyViaMap(back, { type: 'select-content', content: verse }),
      { type: 'present-content', content: verse, options: {} },
    )
    const reselected = applyViaMap(gone, { type: 'select-content', content: hadith })

    expect(gone.live?.contentSnapshot).toBeUndefined()
    expect(reselected.activeContentSnapshot).toBeUndefined()
    expect(
      editedText(
        getPresenterContentItem(
          hadith.id,
          { quran: phaseOneFallbackQuranLibrary },
          byId,
          reselected.activeContentSnapshot,
        ),
      ),
    ).toBeUndefined()
  })
})

describe('getPresenterNavigationItems', () => {
  it('lists an item once when it is in the library and the fetched cache', () => {
    const [a, b] = quranItems as [ContentItem, ContentItem]
    const twin = { ...a }

    const items = getPresenterNavigationItems([a, b], [twin])

    expect(items.map((item) => item.id)).toEqual([a.id, b.id])
    expect(items[0]).toBe(twin)
  })

  it('keeps fetched items that are not in the library after it', () => {
    const [a, b] = quranItems as [ContentItem, ContentItem]

    expect(getPresenterNavigationItems([a], [b]).map((item) => item.id)).toEqual([
      a.id,
      b.id,
    ])
  })
})

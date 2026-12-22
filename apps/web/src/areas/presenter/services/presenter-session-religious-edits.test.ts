import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

import {
  applyContentEdit,
  applyPresenterSessionAction,
  createPresenterSessionState,
} from './index'
import type { PresenterSessionAction, PresenterSessionState } from './index'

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

describe('applyPresenterSessionAction prepared edits to religious text', () => {
  const [first, second] = quranItems as [ContentItem, ContentItem]
  const edited = { ...first, title: 'Edited for the room' }
  const selecting = (content: ContentItem) =>
    apply(
      { ...createPresenterSessionState({ selectedContentId: content.id }), live: null },
      {
        type: 'select-content',
        content,
      },
    )
  const withEdit = (state: PresenterSessionState) => applyContentEdit(state, edited)

  it('keeps an edit on the selected verse through Present', () => {
    const presented = apply(withEdit(selecting(first)), { type: 'present-selection' })

    expect(presented.live?.contentSnapshot?.title).toBe('Edited for the room')
    expect(presented.activeContentSnapshot?.title).toBe('Edited for the room')
  })

  it('keeps what the hall shows when another slide is selected while the edit is live', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const browsing = apply(live, { type: 'select-content', content: second })

    expect(browsing.live?.contentSnapshot?.title).toBe('Edited for the room')
    expect(browsing.activeContentSnapshot).toBeUndefined()
  })

  it('shows the edit again when the live verse is selected back', () => {
    const live = apply(withEdit(selecting(first)), { type: 'present-selection' })
    const away = apply(live, { type: 'select-content', content: second })
    const back = apply(away, { type: 'select-content', content: first })

    expect(back.activeContentSnapshot?.title).toBe('Edited for the room')
  })

  it('keeps an unpresented edit when the same verse is selected again', () => {
    const again = apply(withEdit(selecting(first)), {
      type: 'select-content',
      content: first,
    })

    expect(again.activeContentSnapshot?.title).toBe('Edited for the room')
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
})

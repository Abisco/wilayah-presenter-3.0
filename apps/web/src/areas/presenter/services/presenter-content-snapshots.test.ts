import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  applyContentEdit,
  applyContentSnapshots,
  createPresenterSessionState,
  present,
  presentContent,
  select,
} from './index'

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

const resolveNothing = () => null

describe('presentContent', () => {
  it('puts content the library cannot rebuild on air with its own snapshot', () => {
    const state = presentContent(createPresenterSessionState(), announcement, {
      outputLookOverride: 'full',
    })

    expect(state.selectedContentId).toBe(announcement.id)
    expect(state.live).toMatchObject({
      contentId: announcement.id,
      contentSnapshot: { id: announcement.id },
      outputLook: 'full',
    })
  })

  it('keeps library content free of snapshots', () => {
    const verse = { ...announcement, id: 'quran:2:255', kind: 'quran_verse' as const }
    const state = presentContent(createPresenterSessionState(), verse)

    expect(state.live).toEqual({ contentId: 'quran:2:255', mode: 'source-browse' })
    expect(state.activeContentSnapshot).toBeUndefined()
  })
})

describe('applyContentSnapshots', () => {
  it('keeps the on-air snapshot when the operator only selects other content', () => {
    const onAir = presentContent(createPresenterSessionState(), announcement)
    const browsing = select(onAir, { kind: 'source', contentId: 'quran:36:1' })
    const patched = applyContentSnapshots(browsing, onAir, (contentId, snapshot) =>
      snapshot?.id === contentId ? snapshot : null,
    )

    expect(patched.live?.contentSnapshot).toBe(onAir.live?.contentSnapshot)
    expect(patched.activeContentSnapshot).toBeUndefined()
  })

  it('gives the selection and the live item the same snapshot when they are the same item', () => {
    const state = present(
      select(createPresenterSessionState(), {
        kind: 'temporary',
        contentId: announcement.id,
      }),
    )
    const patched = applyContentSnapshots(state, state, (contentId) =>
      contentId === announcement.id ? announcement : null,
    )

    expect(patched.live?.contentSnapshot).toBe(patched.activeContentSnapshot)
    expect(patched.live?.contentSnapshot?.id).toBe(announcement.id)
  })

  it('leaves nothing on air when nothing was on air', () => {
    const nothingLive = { ...createPresenterSessionState(), live: null }

    expect(
      applyContentSnapshots(nothingLive, nothingLive, resolveNothing).live,
    ).toBeNull()
  })
})

describe('applyContentEdit', () => {
  it('updates the live snapshot when the edited content is on air', () => {
    const onAir = presentContent(createPresenterSessionState(), announcement)
    const edited = { ...announcement, title: 'Parking notice (edited)' }
    const state = applyContentEdit(onAir, edited)

    expect(state.live?.contentSnapshot?.title).toBe('Parking notice (edited)')
    expect(state.activeContentSnapshot?.title).toBe('Parking notice (edited)')
  })

  it('ignores content that is neither selected nor on air', () => {
    const state = createPresenterSessionState()

    expect(applyContentEdit(state, announcement)).toBe(state)
  })

  it('edits only the selection when the live item is something else', () => {
    const onAir = presentContent(createPresenterSessionState(), announcement)
    const selectedOther = select(onAir, {
      kind: 'temporary',
      contentId: 'announcement:other',
    })
    const state = applyContentEdit(selectedOther, {
      ...announcement,
      id: 'announcement:other',
    })

    expect(state.live?.contentSnapshot?.id).toBe(announcement.id)
    expect(state.activeContentSnapshot?.id).toBe('announcement:other')
  })
})

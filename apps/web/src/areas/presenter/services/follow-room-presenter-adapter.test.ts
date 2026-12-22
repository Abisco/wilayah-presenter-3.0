import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'
import { createFollowRoomSnapshot } from '@wilayah/domain'

import {
  createFollowRoomPublishKey,
  createFollowRoomPublishInput,
  generateFollowRoomJoinCode,
  resolveFollowRoomPublishContent,
} from './follow-room-presenter-adapter'
import { buildPresenterContentPreviewText } from './presenter-preview-text'
import type { PresenterPreviewStrip } from './presenter-preview-strip'
import {
  createPresenterSessionState,
  createQueueEntryFromContent,
} from './presenter-state'
import { blank, present, select } from './presenter-live'

describe('follow room presenter adapter', () => {
  it('generates non-ambiguous follow room join codes', () => {
    expect(
      generateFollowRoomJoinCode({
        crypto: createDeterministicCrypto([0, 1, 2, 21, 22, 23]),
      }),
    ).toBe('ABCXYZ')
  })

  it('maps presenter state and preview strip into a follow room publish input', () => {
    const content = createContentItem({ id: 'quran:1:1' })
    const queueEntry = createQueueEntryFromContent(content, { id: 'queue_1' })
    const presenterState = createPresenterSessionState({
      activeIndex: 0,
      mode: 'playlist',
      queue: [queueEntry],
      selectedContentId: content.id,
    })

    expect(
      createFollowRoomPublishInput({
        audienceNavigationMode: 'browse_allowed',
        content,
        presenterState,
        previewStrip: createPreviewStrip(),
        revision: 3,
        roomExpiresAt: '2026-06-27T19:00:00.000Z',
        roomId: 'room_1',
        updatedAt: '2026-06-27T15:00:00.000Z',
        updatedByUserId: 'user_1',
      }),
    ).toEqual({
      roomExpiresAt: '2026-06-27T19:00:00.000Z',
      state: {
        roomId: 'room_1',
        revision: 3,
        currentContentId: 'quran:1:1',
        presenterMode: 'playlist',
        currentPlaylistEntryId: 'queue_1',
        updatedAt: '2026-06-27T15:00:00.000Z',
        updatedByUserId: 'user_1',
      },
      snapshot: createFollowRoomSnapshot({
        audienceNavigationMode: 'browse_allowed',
        currentItem: {
          contentId: 'quran:1:1',
          kind: 'quran_verse',
          sourceLabel: 'Quran 1:1',
          title: 'Al-Fatihah 1:1',
          segments: [
            {
              id: 'segment_1',
              role: 'primary',
              text: 'In the Name of Allah, the All-beneficent.',
              language: 'en',
              direction: 'ltr',
            },
          ],
        },
        generatedAt: '2026-06-27T15:00:00.000Z',
        revision: 3,
        roomId: 'room_1',
        stripItems: [
          {
            id: 'strip:quran:1:1',
            contentId: 'quran:1:1',
            current: true,
            item: {
              contentId: 'quran:1:1',
              kind: 'quran_verse',
              sourceLabel: 'Quran 1:1',
              title: 'Al-Fatihah 1:1',
              segments: [
                {
                  id: 'segment_1',
                  role: 'primary',
                  text: 'In the Name of Allah, the All-beneficent.',
                  language: 'en',
                  direction: 'ltr',
                },
              ],
            },
            sourceLabel: 'Quran 1:1',
            summary: 'In the Name of Allah...',
            title: 'Al-Fatihah 1:1',
          },
        ],
      }),
    })
  })

  it('keeps live-only snapshots from exposing preview strip items', () => {
    const content = createContentItem({ id: 'quran:1:1' })

    expect(
      createFollowRoomPublishInput({
        audienceNavigationMode: 'live_only',
        content,
        presenterState: createPresenterSessionState({
          selectedContentId: content.id,
        }),
        previewStrip: createPreviewStrip(),
        revision: 1,
        roomId: 'room_1',
        updatedAt: '2026-06-27T15:00:00.000Z',
        updatedByUserId: 'user_1',
      }).snapshot.stripItems,
    ).toEqual([])
  })

  it('creates a stable publish key from the audience-visible room payload', () => {
    const content = createContentItem({
      id: 'quran:1:1',
      updatedAt: '2026-06-27T14:00:00.000Z',
    })
    const presenterState = createPresenterSessionState({
      selectedContentId: content.id,
    })
    const previewStrip = createPreviewStrip()

    expect(
      createFollowRoomPublishKey({
        audienceNavigationMode: 'browse_allowed',
        content,
        presenterState,
        previewStrip,
      }),
    ).toBe(
      createFollowRoomPublishKey({
        audienceNavigationMode: 'browse_allowed',
        content,
        presenterState,
        previewStrip,
      }),
    )
    expect(
      createFollowRoomPublishKey({
        audienceNavigationMode: 'live_only',
        content,
        presenterState,
        previewStrip,
      }),
    ).not.toBe(
      createFollowRoomPublishKey({
        audienceNavigationMode: 'browse_allowed',
        content,
        presenterState,
        previewStrip,
      }),
    )
  })
})

describe('follow room publishing while blanked', () => {
  const content = createContentItem({ id: 'quran:1:1' })
  const onAir = present(
    select(createPresenterSessionState(), { kind: 'source', contentId: content.id }),
  )
  const publish = (presenterState: ReturnType<typeof createPresenterSessionState>) =>
    createFollowRoomPublishInput({
      audienceNavigationMode: 'browse_allowed',
      content,
      presenterState,
      previewStrip: createPreviewStrip(),
      revision: 4,
      roomId: 'room_1',
      updatedAt: '2026-06-27T15:00:00.000Z',
      updatedByUserId: 'user_1',
    })

  it('publishes a blank current item with no text, so a device shows blank', () => {
    const published = publish(blank(onAir))

    expect(published.state.currentContentId).toBe('quran:1:1')
    expect(published.snapshot.currentItem).toMatchObject({
      contentId: 'quran:1:1',
      blanked: true,
      segments: [],
      title: '',
    })
    expect(JSON.stringify(published.snapshot)).not.toContain('In the Name of Allah')
  })

  it('publishes the normal item once unblanked', () => {
    const published = publish(onAir)

    expect(published.snapshot.currentItem.blanked).toBeUndefined()
    expect(published.snapshot.currentItem.segments.length).toBeGreaterThan(0)
  })

  it('strips every text field from rows of the live content, duplicates included', () => {
    const base = createPreviewStrip()
    const live = base.items[0]
    if (!live) throw new Error('fixture strip is empty')
    const other = createContentItem({ id: 'quran:1:2', title: 'Al-Fatihah 1:2' })
    const previewStrip: PresenterPreviewStrip = {
      ...base,
      items: [
        live,
        { ...live, id: 'strip:duplicate', current: false },
        {
          ...live,
          id: 'strip:quran:1:2',
          contentId: 'quran:1:2',
          current: false,
          content: other,
          title: 'Al-Fatihah 1:2',
          summary: 'The All-beneficent, the All-merciful.',
        },
      ],
    }
    const published = createFollowRoomPublishInput({
      audienceNavigationMode: 'browse_allowed',
      content,
      presenterState: blank(onAir),
      previewStrip,
      revision: 4,
      roomId: 'room_1',
      updatedAt: '2026-06-27T15:00:00.000Z',
      updatedByUserId: 'user_1',
    })
    const [current, duplicate, next] = published.snapshot.stripItems

    expect(current).toEqual({
      id: 'strip:quran:1:1',
      contentId: 'quran:1:1',
      title: '',
      sourceLabel: '',
      summary: '',
      current: true,
      blanked: true,
    })
    expect(duplicate).toEqual({
      id: 'strip:duplicate',
      contentId: 'quran:1:1',
      title: '',
      sourceLabel: '',
      summary: '',
      current: false,
      blanked: true,
    })
    expect(JSON.stringify([current, duplicate])).not.toContain('In the Name of Allah')
    expect(next).toMatchObject({ title: 'Al-Fatihah 1:2', current: false })
    expect(next?.item).toBeDefined()
    expect(next?.blanked).toBeUndefined()
  })

  it('still publishes a blank when the on-air item cannot be resolved', () => {
    const state = blank(onAir)
    const standIn = resolveFollowRoomPublishContent(null, state)

    expect(standIn?.id).toBe('quran:1:1')
    expect(resolveFollowRoomPublishContent(content, state)).toBe(content)
    expect(resolveFollowRoomPublishContent(null, onAir)).toBeNull()

    const published = createFollowRoomPublishInput({
      audienceNavigationMode: 'browse_allowed',
      content: standIn as ContentItem,
      presenterState: state,
      previewStrip: createPreviewStrip(),
      revision: 5,
      roomId: 'room_1',
      updatedAt: '2026-06-27T15:00:00.000Z',
      updatedByUserId: 'user_1',
    })

    expect(published.state.currentContentId).toBe('quran:1:1')
    expect(published.snapshot.currentItem).toMatchObject({
      blanked: true,
      segments: [],
    })
  })

  it('starts a room while blanked by publishing a text-free first snapshot', () => {
    const started = createFollowRoomPublishInput({
      audienceNavigationMode: 'live_only',
      content,
      presenterState: blank(onAir),
      previewStrip: createPreviewStrip(),
      revision: 1,
      roomId: 'room_1',
      updatedAt: '2026-06-27T15:00:00.000Z',
      updatedByUserId: 'user_1',
    })

    expect(started.snapshot.currentItem).toEqual({
      contentId: content.id,
      kind: content.kind,
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    })
  })

  it('falls back to the selection for the stand-in when nothing was ever on air', () => {
    const state = blank({
      ...select(createPresenterSessionState(), {
        kind: 'source',
        contentId: 'quran:36:1',
      }),
      live: null,
    })

    expect(resolveFollowRoomPublishContent(null, state)?.id).toBe('quran:36:1')
  })

  it('republishes when the operator blanks or unblanks', () => {
    const key = (state: typeof onAir) =>
      createFollowRoomPublishKey({
        audienceNavigationMode: 'live_only',
        content,
        presenterState: state,
        previewStrip: createPreviewStrip(),
      })

    expect(key(blank(onAir))).not.toBe(key(onAir))
  })
})

function createDeterministicCrypto(values: readonly number[]): Crypto {
  return {
    getRandomValues<TArray extends ArrayBufferView | null>(array: TArray): TArray {
      if (!array || !(array instanceof Uint32Array)) {
        return array
      }

      values.forEach((value, index) => {
        array[index] = value
      })

      return array
    },
  } as Crypto
}

describe('follow room publishing reads what is on air', () => {
  const content = createContentItem({ id: 'quran:1:1' })
  const publishInput = (presenterState: ReturnType<typeof createPresenterSessionState>) =>
    createFollowRoomPublishInput({
      audienceNavigationMode: 'browse_allowed',
      content,
      presenterState,
      previewStrip: createPreviewStrip(),
      revision: 1,
      roomId: 'room_1',
      updatedAt: '2026-06-27T15:00:00.000Z',
      updatedByUserId: 'user_1',
    })
  const publishKey = (presenterState: ReturnType<typeof createPresenterSessionState>) =>
    createFollowRoomPublishKey({
      audienceNavigationMode: 'browse_allowed',
      content,
      presenterState,
      previewStrip: createPreviewStrip(),
    })

  it('does not republish when the operator only selects something else', () => {
    const queueEntry = createQueueEntryFromContent(content, { id: 'queue_1' })
    const onAir = present(
      select(createPresenterSessionState({ queue: [queueEntry] }), {
        kind: 'queue',
        index: 0,
      }),
    )
    const browsing = select(onAir, { kind: 'source', contentId: 'quran:36:1' })

    expect(publishKey(browsing)).toBe(publishKey(onAir))
    expect(publishInput(browsing)).toEqual(publishInput(onAir))
    expect(publishInput(browsing).state).toMatchObject({
      presenterMode: 'playlist',
      currentPlaylistEntryId: 'queue_1',
    })
  })

  it('republishes when what is on air changes', () => {
    const first = present(createPresenterSessionState())
    const second = present(select(first, { kind: 'source', contentId: 'quran:36:1' }))

    expect(publishKey(second)).not.toBe(publishKey(first))
  })
})

function createPreviewStrip(): PresenterPreviewStrip {
  const content = createContentItem({ id: 'quran:1:1' })

  return {
    hasEarlier: false,
    hasLater: true,
    items: [
      {
        id: 'strip:quran:1:1',
        contentId: 'quran:1:1',
        current: true,
        sourceLabel: 'Quran 1:1',
        summary: 'In the Name of Allah...',
        title: 'Al-Fatihah 1:1',
        type: 'playlist',
        queueIndex: 0,
        content,
        previewText: buildPresenterContentPreviewText(content),
      },
    ],
  }
}

function createContentItem(overrides: Partial<ContentItem> = {}): ContentItem {
  return {
    id: 'quran:1:1',
    kind: 'quran_verse',
    title: 'Al-Fatihah 1:1',
    source: {
      sourceKind: 'quran',
      label: 'Quran 1:1',
    },
    segments: [
      {
        id: 'segment_1',
        role: 'primary',
        text: 'In the Name of Allah, the All-beneficent.',
        language: 'en',
        direction: 'ltr',
      },
    ],
    tags: [],
    moderationState: 'approved_public',
    createdAt: '2026-06-27T14:00:00.000Z',
    updatedAt: '2026-06-27T14:00:00.000Z',
    ...overrides,
  }
}

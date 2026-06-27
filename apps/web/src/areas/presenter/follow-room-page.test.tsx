import type { FormEvent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createFollowRoomSnapshot } from '@wilayah/domain'
import type {
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
} from '@wilayah/domain'

import { FollowRoomView } from './follow-room-page'
import type { FollowRoomAudiencePageState } from './follow-room-page'

describe('FollowRoomView', () => {
  it('renders a room-code join form before a follower joins', () => {
    const html = renderView({
      codeInput: '',
      state: { status: 'entry' },
    })

    expect(html).toContain('Follow room')
    expect(html).toContain('Join a room')
    expect(html).toContain('Room code')
    expect(html).toContain('Join room')
  })

  it('renders denied room-code states clearly', () => {
    const html = renderView({
      codeInput: 'AB7KM9',
      state: {
        status: 'denied',
        code: 'AB7KM9',
        readStatus: 'not_found',
        message: 'No active follow room was found for that code.',
      },
    })

    expect(html).toContain('No active follow room was found for that code.')
    expect(html).not.toContain('Revision')
  })

  it('renders live-only rooms without a browse strip or go-live action', () => {
    const html = renderView({
      codeInput: 'AB7KM9',
      state: {
        status: 'ready',
        code: 'AB7KM9',
        roomId: 'room_1',
        snapshot: createSnapshot({
          audienceNavigationMode: 'live_only',
          stripItems: [
            createStripItem({
              contentId: 'quran:1:2',
              item: createSnapshotItem({ contentId: 'quran:1:2' }),
            }),
          ],
        }),
        syncStatus: 'live',
      },
    })

    expect(html).toContain('Al-Fatihah 1:1')
    expect(html).toContain('بِسْمِ اللَّهِ')
    expect(html).toContain('Live-only room')
    expect(html).not.toContain('Go live')
    expect(html).not.toContain('Al-Fatihah 1:2')
  })

  it('renders browse-allowed rooms and detached content with a go-live action', () => {
    const html = renderView({
      codeInput: 'AB7KM9',
      state: {
        status: 'ready',
        code: 'AB7KM9',
        detachedContentId: 'quran:1:2',
        roomId: 'room_1',
        snapshot: createSnapshot({
          audienceNavigationMode: 'browse_allowed',
          stripItems: [
            createStripItem({
              contentId: 'quran:1:1',
              current: true,
              item: createSnapshotItem({ contentId: 'quran:1:1' }),
            }),
            createStripItem({
              contentId: 'quran:1:2',
              item: createSnapshotItem({
                contentId: 'quran:1:2',
                title: 'Al-Fatihah 1:2',
              }),
              title: 'Al-Fatihah 1:2',
            }),
          ],
        }),
        syncStatus: 'live',
      },
    })

    expect(html).toContain('Browsing')
    expect(html).toContain('Go live')
    expect(html).toContain('Al-Fatihah 1:2')
    expect(html).toContain('Visible room items')
  })
})

function renderView({
  codeInput,
  state,
}: {
  codeInput: string
  state: FollowRoomAudiencePageState
}): string {
  return renderToStaticMarkup(
    <FollowRoomView
      codeInput={codeInput}
      onCodeInputChange={() => undefined}
      onDetach={() => undefined}
      onGoLive={() => undefined}
      onRefresh={() => undefined}
      onSubmit={(event: FormEvent<HTMLFormElement>) => event.preventDefault()}
      state={state}
    />,
  )
}

function createSnapshot(overrides: Partial<FollowRoomSnapshot> = {}): FollowRoomSnapshot {
  return createFollowRoomSnapshot({
    roomId: 'room_1',
    revision: 3,
    audienceNavigationMode: 'browse_allowed',
    currentItem: createSnapshotItem({ contentId: 'quran:1:1' }),
    generatedAt: '2026-06-27T16:00:00.000Z',
    stripItems: [],
    ...overrides,
  })
}

function createSnapshotItem(
  overrides: Partial<FollowRoomSnapshotItem> = {},
): FollowRoomSnapshotItem {
  return {
    contentId: 'quran:1:1',
    kind: 'quran_verse',
    sourceLabel: 'Quran 1:1',
    title: 'Al-Fatihah 1:1',
    segments: [
      {
        id: 'segment_1',
        role: 'primary',
        text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        language: 'ar',
        direction: 'rtl',
      },
      {
        id: 'segment_2',
        role: 'translation',
        text: 'In the Name of Allah, the All-beneficent, the All-merciful.',
        language: 'en',
        direction: 'ltr',
      },
    ],
    ...overrides,
  }
}

function createStripItem(
  overrides: Partial<FollowRoomSnapshotStripItem> = {},
): FollowRoomSnapshotStripItem {
  const contentId = overrides.contentId ?? 'quran:1:1'

  return {
    id: `strip:${contentId}`,
    contentId,
    current: false,
    sourceLabel: 'Quran 1:1',
    summary: 'In the Name of Allah, the All-beneficent, the All-merciful.',
    title: 'Al-Fatihah 1:1',
    ...overrides,
  }
}

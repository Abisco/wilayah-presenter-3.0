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
import { getFollowRoomStripLabel } from './services'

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

  describe('a blanked output', () => {
    // Built by hand, as a hostile or older payload would reach the page, bypassing the data boundary.
    function hostileBlankedSnapshot(): FollowRoomSnapshot {
      return {
        roomId: 'room_1',
        revision: 4,
        audienceNavigationMode: 'browse_allowed',
        generatedAt: '2026-06-27T16:00:00.000Z',
        currentItem: createSnapshotItem({ title: 'Secret title', blanked: true }),
        stripItems: [
          createStripItem({
            contentId: 'quran:1:1',
            current: false,
            title: 'Secret title',
            summary: 'Secret summary',
            blanked: true,
            item: createSnapshotItem({ title: 'Secret title' }),
          }),
          createStripItem({
            contentId: 'quran:1:2',
            current: false,
            title: 'Al-Fatihah 1:2',
            sourceLabel: 'Quran 1:2',
            item: createSnapshotItem({ contentId: 'quran:1:2' }),
          }),
        ],
      }
    }

    function renderBlanked(detachedContentId?: string): string {
      return renderView({
        codeInput: 'AB7KM9',
        state: {
          status: 'ready',
          code: 'AB7KM9',
          roomId: 'room_1',
          snapshot: hostileBlankedSnapshot(),
          syncStatus: 'live',
          ...(detachedContentId ? { detachedContentId } : {}),
        },
      })
    }

    it('renders no text from a blanked item or row, even from a hostile payload', () => {
      const html = renderBlanked()

      expect(html).not.toContain('Secret title')
      expect(html).not.toContain('Secret summary')
      expect(html).not.toContain('Quran 1:1')
      expect(html).not.toContain('الرَّحِيمِ')
      expect(html).toContain('The screen is blank.')
      expect(html).toContain('>Blank</h2>')
    })

    it('labels the blank strip row Blank for a viewer detached to the same content', () => {
      const html = renderBlanked('quran:1:1')

      expect(html).toContain('>Blank</span>')
      expect(html).not.toContain('Reading')
      expect(html).not.toContain(
        '<h2 class="text-xl font-bold leading-tight sm:text-2xl"></h2>',
      )
    })

    it('gives a blank row a deterministic label in every state', () => {
      const row = createStripItem({ blanked: true, title: '', sourceLabel: '' })

      expect(getFollowRoomStripLabel(row, false)).toBe('Blank')
      expect(getFollowRoomStripLabel(row, true)).toBe('Blank')
      expect(getFollowRoomStripLabel({ ...row, current: true }, true)).toBe('Blank')
      expect(getFollowRoomStripLabel(createStripItem({ current: false }), true)).toBe(
        'Reading',
      )
    })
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

import { describe, expect, it } from 'vitest'

import {
  createFollowRoomQaHarness,
  createInMemoryFollowRoomRealtimeRepository,
} from './follow-room-qa-clients'

describe('follow room QA clients', () => {
  it('drives an operator-to-follower browse-allowed room flow', async () => {
    const harness = createFollowRoomQaHarness()
    const operator = harness.createOperator()
    const follower = harness.createFollower()

    await operator.startRoom({
      audienceNavigationMode: 'browse_allowed',
      currentItem: createQaItem('quran:1:1', 'Al-Fatihah 1:1'),
      joinCode: 'AB7KM9',
      stripItems: [
        createQaItem('quran:1:1', 'Al-Fatihah 1:1'),
        createQaItem('quran:1:2', 'Al-Fatihah 1:2'),
      ],
    })

    await expect(
      follower.join({
        joinCode: 'ab7-km9',
        nowIso: '2026-06-27T20:10:00.000Z',
      }),
    ).resolves.toMatchObject({
      roomId: 'follow_room_1',
      snapshot: {
        currentItem: { contentId: 'quran:1:1' },
        stripItems: [{ contentId: 'quran:1:1' }, { contentId: 'quran:1:2' }],
      },
      status: 'found',
    })

    await operator.publishSnapshot({
      currentItem: createQaItem('quran:1:2', 'Al-Fatihah 1:2'),
      stripItems: [
        createQaItem('quran:1:1', 'Al-Fatihah 1:1'),
        createQaItem('quran:1:2', 'Al-Fatihah 1:2'),
      ],
      updatedAt: '2026-06-27T20:11:00.000Z',
    })

    expect(follower.receivedSnapshots).toHaveLength(1)
    expect(follower.receivedSnapshots[0]?.snapshot).toMatchObject({
      currentItem: { contentId: 'quran:1:2' },
      revision: 2,
    })
  })

  it('keeps live-only QA flows from exposing strip items', async () => {
    const harness = createFollowRoomQaHarness()
    const operator = harness.createOperator()
    const follower = harness.createFollower()

    await operator.startRoom({
      audienceNavigationMode: 'live_only',
      currentItem: createQaItem('quran:1:1', 'Al-Fatihah 1:1'),
      joinCode: 'LVE772',
      stripItems: [createQaItem('quran:1:2', 'Al-Fatihah 1:2')],
    })

    await expect(
      follower.join({
        joinCode: 'LVE772',
        nowIso: '2026-06-27T20:10:00.000Z',
      }),
    ).resolves.toMatchObject({
      snapshot: {
        audienceNavigationMode: 'live_only',
        stripItems: [],
      },
      status: 'found',
    })

    await operator.publishSnapshot({
      currentItem: createQaItem('quran:1:2', 'Al-Fatihah 1:2'),
      stripItems: [createQaItem('quran:1:3', 'Al-Fatihah 1:3')],
      updatedAt: '2026-06-27T20:11:00.000Z',
    })

    expect(follower.receivedSnapshots[0]?.snapshot.stripItems).toEqual([])
  })

  it('stops delivering realtime snapshots after a follower unsubscribes', async () => {
    const harness = createFollowRoomQaHarness()
    const operator = harness.createOperator()
    const follower = harness.createFollower()

    await operator.startRoom({
      audienceNavigationMode: 'browse_allowed',
      joinCode: 'AB7KM9',
    })
    await follower.join({
      joinCode: 'AB7KM9',
      nowIso: '2026-06-27T20:10:00.000Z',
    })
    follower.unsubscribe()

    await operator.publishSnapshot({
      currentItem: createQaItem('quran:1:2', 'Al-Fatihah 1:2'),
      updatedAt: '2026-06-27T20:11:00.000Z',
    })

    expect(follower.receivedSnapshots).toEqual([])
    expect(harness.realtimeRepository.listenerCount('follow_room_1')).toBe(0)
  })

  it('refreshes room expiry through the QA publish flow', async () => {
    const harness = createFollowRoomQaHarness()
    const operator = harness.createOperator()
    const follower = harness.createFollower()

    await operator.startRoom({
      audienceNavigationMode: 'browse_allowed',
      expiresAt: '2026-06-27T20:30:00.000Z',
      joinCode: 'AB7KM9',
      roomExpiresAt: '2026-06-27T21:05:00.000Z',
      updatedAt: '2026-06-27T20:05:00.000Z',
    })

    await expect(
      follower.join({
        joinCode: 'AB7KM9',
        nowIso: '2026-06-27T20:45:00.000Z',
      }),
    ).resolves.toMatchObject({ status: 'found' })
  })

  it('lets tests inject a shared in-memory realtime bus', async () => {
    const realtimeRepository = createInMemoryFollowRoomRealtimeRepository()
    const harness = createFollowRoomQaHarness({ realtimeRepository })
    const operator = harness.createOperator()
    const follower = harness.createFollower()

    await operator.startRoom({
      audienceNavigationMode: 'browse_allowed',
      joinCode: 'AB7KM9',
    })
    await follower.join({
      joinCode: 'AB7KM9',
      nowIso: '2026-06-27T20:10:00.000Z',
    })

    expect(realtimeRepository.listenerCount('follow_room_1')).toBe(1)
  })
})

function createQaItem(contentId: string, title: string) {
  return {
    contentId,
    summary: title,
    title,
  }
}

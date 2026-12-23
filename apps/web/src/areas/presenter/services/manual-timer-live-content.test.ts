import { describe, expect, it } from 'vitest'

import { createManualCountdownTimerSpec } from '@wilayah/domain'
import type { ContentItem, RenderBlock } from '@wilayah/domain'

import {
  countdownCompleteLabel,
  createLiveContentSnapshot,
  getCountdownTimerDisplay,
} from './manual-timer-live-content'

describe('manual timer live content', () => {
  it('activates reusable timer specs with stable start and end timestamps', () => {
    const content = createTimerAnnouncement(31 * 60)
    const liveContent = createLiveContentSnapshot(content, {
      now: new Date('2026-06-26T18:00:00.000Z'),
    })

    expect(liveContent.announcementTimer).toMatchObject({
      type: 'manual_countdown',
      label: 'Maghrib in:',
      durationSeconds: 1860,
      startedAt: '2026-06-26T18:00:00.000Z',
      endsAt: '2026-06-26T18:31:00.000Z',
    })
    expect(content.announcementTimer).not.toHaveProperty('startedAt')
  })

  it('formats countdown timers and switches to Starting Soon at zero', () => {
    const timer = createCountdownBlock({
      endsAt: '2026-06-26T18:31:00.000Z',
      startedAt: '2026-06-26T18:00:00.000Z',
    })

    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T18:00:00.000Z'))).toBe(
      '31:00',
    )
    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T18:30:59.100Z'))).toBe(
      '0:01',
    )
    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T18:31:00.000Z'))).toBe(
      countdownCompleteLabel,
    )
    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T18:31:10.000Z'))).toBe(
      countdownCompleteLabel,
    )
  })

  it('never reads longer than the timer, whatever clock it is given', () => {
    const timer = createCountdownBlock({
      endsAt: '2026-06-26T18:31:00.000Z',
      startedAt: '2026-06-26T18:00:00.000Z',
    })

    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T17:59:54.000Z'))).toBe(
      '31:00',
    )
  })

  it('formats timers at one hour or more with hours', () => {
    const timer = createCountdownBlock({
      endsAt: '2026-06-26T20:05:06.000Z',
      startedAt: '2026-06-26T18:00:00.000Z',
    })

    expect(getCountdownTimerDisplay(timer, new Date('2026-06-26T18:00:00.000Z'))).toBe(
      '2:05:06',
    )
  })
})

function createTimerAnnouncement(durationSeconds: number): ContentItem {
  return {
    id: 'announcement:maghrib-timer',
    kind: 'announcement',
    title: 'Maghrib timer',
    segments: [],
    source: {
      sourceKind: 'manual',
      label: 'Manual local entry',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T17:59:00.000Z',
    updatedAt: '2026-06-26T17:59:00.000Z',
    announcementTimer: createManualCountdownTimerSpec({
      label: 'Maghrib in:',
      durationSeconds,
      language: 'en',
      supportingText: 'Please prepare for salah.',
    }),
  }
}

function createCountdownBlock(input: {
  endsAt: string
  startedAt: string
}): Extract<RenderBlock, { type: 'countdownTimer' }> {
  return {
    type: 'countdownTimer',
    id: 'announcement:maghrib-timer:timer',
    label: 'Maghrib in:',
    durationSeconds: (Date.parse(input.endsAt) - Date.parse(input.startedAt)) / 1000,
    language: 'en',
    direction: 'ltr',
    supportingText: 'Please prepare for salah.',
    startedAt: input.startedAt,
    endsAt: input.endsAt,
  }
}

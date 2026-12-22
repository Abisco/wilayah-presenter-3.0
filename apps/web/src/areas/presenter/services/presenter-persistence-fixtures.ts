import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
} from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

export function createActiveTimerAnnouncement(): ContentItem {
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
    announcementTimer: activateManualCountdownTimer(
      createManualCountdownTimerSpec({
        label: 'Maghrib in:',
        durationSeconds: 31 * 60,
        language: 'en',
      }),
      {
        startedAt: '2026-06-26T18:00:00.000Z',
        endsAt: '2026-06-26T18:31:00.000Z',
      },
    ),
  }
}

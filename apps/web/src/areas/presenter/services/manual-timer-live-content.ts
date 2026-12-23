import {
  activateManualCountdownTimer,
  isActiveManualCountdownTimer,
} from '@wilayah/domain'
import type { ContentItem, ManualCountdownTimerSpec, RenderBlock } from '@wilayah/domain'

export const countdownCompleteLabel = 'Starting Soon'

export function createLiveContentSnapshot(
  content: ContentItem,
  input: { now?: Date } = {},
): ContentItem {
  const timer = content.kind === 'announcement' ? content.announcementTimer : undefined

  if (!timer || isActiveManualCountdownTimer(timer)) {
    return content
  }

  const now = input.now ?? new Date()
  const startedAt = now.toISOString()
  const endsAt = new Date(now.getTime() + timer.durationSeconds * 1000).toISOString()

  return {
    ...content,
    announcementTimer: activateManualCountdownTimer(timer, {
      startedAt,
      endsAt,
    }),
  }
}

/** What a selection holds: a timer is only started by presenting it, never by selecting it. */
export function createSelectionContentSnapshot(content: ContentItem): ContentItem {
  const timer = content.kind === 'announcement' ? content.announcementTimer : undefined

  if (!timer || !isActiveManualCountdownTimer(timer)) {
    return content
  }

  const idleTimer: ManualCountdownTimerSpec = {
    type: timer.type,
    label: timer.label,
    durationSeconds: timer.durationSeconds,
    language: timer.language,
    direction: timer.direction,
    ...(timer.supportingText ? { supportingText: timer.supportingText } : {}),
    ...(timer.style ? { style: timer.style } : {}),
  }

  return { ...content, announcementTimer: idleTimer }
}

export function hasRunningTimer(content: ContentItem | undefined): boolean {
  return Boolean(
    content?.kind === 'announcement' &&
    isActiveManualCountdownTimer(content.announcementTimer),
  )
}

export function getCountdownTimerDisplay(
  timer: Extract<RenderBlock, { type: 'countdownTimer' }>,
  now: Date,
): string {
  // A clock that is a few seconds behind the moment the timer started would read more than
  // the time that was set. Never show a time longer than the timer.
  const remainingSeconds = Math.min(
    getRemainingCountdownSeconds(timer.endsAt, now),
    timer.durationSeconds,
  )

  if (remainingSeconds <= 0) {
    return countdownCompleteLabel
  }

  return formatRemainingSeconds(remainingSeconds)
}

export function getRemainingCountdownSeconds(endsAt: string, now: Date): number {
  const endTime = Date.parse(endsAt)

  if (!Number.isFinite(endTime)) {
    return 0
  }

  return Math.max(0, Math.ceil((endTime - now.getTime()) / 1000))
}

function formatRemainingSeconds(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours}:${padClockPart(minutes)}:${padClockPart(seconds)}`
  }

  return `${minutes}:${padClockPart(seconds)}`
}

function padClockPart(value: number): string {
  return value.toString().padStart(2, '0')
}

import {
  createSalaatTimerDraftFromOption,
  maxSalaatCountdownDurationSeconds,
} from './salaat-countdown'
import type { CustomContentManualTimerDraft } from './custom-content-library'
import type { SalaatCountdownOption, SalaatTimerDraftResult } from './salaat-countdown'

/** The prayer time a countdown draft counts to. */
export type SalaatTimerTarget = Pick<
  SalaatCountdownOption,
  'label' | 'localTime' | 'targetAt'
>

/** The countdown for `target` as of `now`, so a draft that waited does not end late. */
export function createSalaatTimerDraftAt(
  target: SalaatTimerTarget,
  now: Date,
): SalaatTimerDraftResult {
  const targetTime = Date.parse(target.targetAt)
  const remainingSeconds = Number.isFinite(targetTime)
    ? Math.ceil((targetTime - now.getTime()) / 1000)
    : 0

  return createSalaatTimerDraftFromOption({
    ...target,
    id: '',
    isCurrentCandidate: false,
    remainingSeconds: Math.max(remainingSeconds, 0),
    sourceField: '',
    status:
      remainingSeconds <= 0
        ? 'past'
        : remainingSeconds > maxSalaatCountdownDurationSeconds
          ? 'too_far'
          : 'upcoming',
  })
}

export type SalaatActionTimer =
  | { ok: true; timer: CustomContentManualTimerDraft }
  | { ok: false; error: string }

/** The timer Present now carries, redone for the click. A salaat countdown cannot be queued. */
export function createSalaatActionTimer(
  action: 'present' | 'add',
  target: SalaatTimerTarget,
  now: Date,
): SalaatActionTimer {
  if (action === 'add') {
    return {
      ok: false,
      error:
        'A salaat countdown ends at a fixed time, so it cannot wait in the Queue. Use Present now.',
    }
  }

  const refreshed = createSalaatTimerDraftAt(target, now)

  return refreshed.ok
    ? refreshed
    : { ok: false, error: `${refreshed.error} Pick the salaat timing again.` }
}

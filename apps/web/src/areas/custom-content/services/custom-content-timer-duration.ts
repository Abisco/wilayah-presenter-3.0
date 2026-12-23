export interface TimerDurationParts {
  hours: number
  minutes: number
}

export function getTimerDurationParts(durationSeconds: number): TimerDurationParts {
  const normalizedSeconds =
    Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.floor(durationSeconds)
      : 0
  const normalizedMinutes = Math.ceil(normalizedSeconds / 60)

  return {
    hours: Math.floor(normalizedMinutes / 60),
    minutes: normalizedMinutes % 60,
  }
}

export function getTimerDurationSeconds(parts: TimerDurationParts): number {
  return parts.hours * 3600 + parts.minutes * 60
}

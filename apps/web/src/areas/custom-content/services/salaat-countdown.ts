import type { KeyValueStorage } from '../../../lib/browser-storage'
import type { CustomContentManualTimerDraft } from './custom-content-library'

export interface SalaatCountdownLocation {
  label?: string
  latitude: number
  longitude: number
}

export interface SalaatPrayerTimesDay {
  location: string | null
  localDateTimeNow: SalaatPrayerTimesLocalDateTime
  provider: 'nojumi'
  query: {
    date: string
    latitude: number
    longitude: number
  }
  timings: readonly SalaatPrayerTimeEntry[]
}

export interface SalaatPrayerTimesLocalDateTime {
  date: string
  daylightSavingsTime: boolean | null
  gmtOffsetMinutes: number
  hijriDate?: string
  hijriDateString?: string
  localTime: string
  weekday?: string
}

export interface SalaatPrayerTimeEntry {
  id: string
  label: string
  localTime: string
  sourceField: string
}

export interface SalaatCountdownOption extends SalaatPrayerTimeEntry {
  isCurrentCandidate: boolean
  remainingSeconds: number
  status: SalaatCountdownStatus
  targetAt: string
  unavailableReason?: string
}

export type SalaatCountdownStatus = 'past' | 'too_far' | 'upcoming'

export type SalaatPrayerTimesLoadResult =
  | {
      ok: true
      day: SalaatPrayerTimesDay
    }
  | {
      ok: false
      error: string
    }

export type SalaatTimerDraftResult =
  | {
      ok: true
      timer: CustomContentManualTimerDraft
    }
  | {
      ok: false
      error: string
    }

type SalaatPrayerTimesFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

export const salaatCountdownLocationStorageKey =
  'wilayah-presenter:v3:salaat-countdown-location'

const maxSalaatCountdownDurationSeconds = 12 * 60 * 60
const defaultPrayerTimesEndpoint = '/api/prayer-times'
const salaatCountdownTimingLabels: Record<string, string | undefined> = {
  dhuhr: 'Zuhr',
  fajr: 'Fajr',
  maghreb: 'Maghrib',
}

export async function loadSalaatPrayerTimesDay(input: {
  date: string
  endpoint?: string
  fetchImpl?: SalaatPrayerTimesFetch
  latitude: number
  longitude: number
}): Promise<SalaatPrayerTimesLoadResult> {
  const coordinates = normalizeSalaatCountdownLocation({
    latitude: input.latitude,
    longitude: input.longitude,
  })

  if (!coordinates) {
    return { ok: false, error: 'Enter a valid latitude and longitude.' }
  }

  if (!isIsoDate(input.date)) {
    return { ok: false, error: 'Choose a valid date.' }
  }

  const params = new URLSearchParams({
    date: input.date,
    lat: String(coordinates.latitude),
    lng: String(coordinates.longitude),
  })
  const endpoint = input.endpoint ?? defaultPrayerTimesEndpoint
  let response: Response

  try {
    response = await (input.fetchImpl ?? fetch)(`${endpoint}?${params.toString()}`)
  } catch {
    return { ok: false, error: 'Could not load salaat timings.' }
  }

  if (!response.ok) {
    return { ok: false, error: 'Could not load salaat timings.' }
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    return { ok: false, error: 'Salaat timing response was not valid JSON.' }
  }

  const day = readSalaatPrayerTimesDay(payload)

  if (!day) {
    return { ok: false, error: 'Salaat timing response was not recognized.' }
  }

  return { ok: true, day }
}

export function createSalaatCountdownOptions(
  day: SalaatPrayerTimesDay,
  input: { now: Date },
): readonly SalaatCountdownOption[] {
  const options = day.timings.flatMap((timing) => {
    const salaatTiming = createSalaatCountdownTiming(timing)

    return salaatTiming ? [createSalaatCountdownOption(day, salaatTiming, input.now)] : []
  })
  const currentCandidate = options
    .filter((option) => option.status === 'upcoming')
    .toSorted((first, second) => first.remainingSeconds - second.remainingSeconds)[0]

  return options.map((option) => ({
    ...option,
    isCurrentCandidate: option.id === currentCandidate?.id,
  }))
}

export function createSalaatTimerDraftFromOption(
  option: SalaatCountdownOption,
): SalaatTimerDraftResult {
  if (option.status === 'past') {
    return { ok: false, error: `${option.label} has already passed.` }
  }

  if (option.status === 'too_far') {
    return { ok: false, error: `${option.label} is more than 12 hours away.` }
  }

  return {
    ok: true,
    timer: {
      durationSeconds: option.remainingSeconds,
      label: `${option.label} in:`,
      supportingText: `Salaat time: ${formatTwelveHourClock(option.localTime)}`,
    },
  }
}

export function readStoredSalaatCountdownLocation(
  storage: KeyValueStorage,
): SalaatCountdownLocation | null {
  const rawValue = storage.getItem(salaatCountdownLocationStorageKey)

  if (!rawValue) {
    return null
  }

  try {
    const value: unknown = JSON.parse(rawValue)

    return normalizeSalaatCountdownLocation(value)
  } catch {
    return null
  }
}

export function writeStoredSalaatCountdownLocation(
  storage: KeyValueStorage,
  location: SalaatCountdownLocation,
): void {
  const normalizedLocation = normalizeSalaatCountdownLocation(location)

  if (!normalizedLocation) {
    storage.removeItem(salaatCountdownLocationStorageKey)
    return
  }

  storage.setItem(
    salaatCountdownLocationStorageKey,
    JSON.stringify({
      schemaVersion: 1,
      ...normalizedLocation,
    }),
  )
}

export function normalizeSalaatCountdownLocation(
  value: unknown,
): SalaatCountdownLocation | null {
  if (!isRecord(value)) {
    return null
  }

  const latitude = readCoordinate(value.latitude, { max: 90, min: -90 })
  const longitude = readCoordinate(value.longitude, { max: 180, min: -180 })
  const label = typeof value.label === 'string' ? value.label.trim() : ''

  if (latitude === null || longitude === null) {
    return null
  }

  return {
    ...(label ? { label } : {}),
    latitude,
    longitude,
  }
}

function createSalaatCountdownTiming(
  timing: SalaatPrayerTimeEntry,
): SalaatPrayerTimeEntry | null {
  const label = salaatCountdownTimingLabels[timing.id]

  return label
    ? {
        ...timing,
        label,
      }
    : null
}

function createSalaatCountdownOption(
  day: SalaatPrayerTimesDay,
  timing: SalaatPrayerTimeEntry,
  now: Date,
): SalaatCountdownOption {
  const targetAt = createTimingTargetAt({
    gmtOffsetMinutes: day.localDateTimeNow.gmtOffsetMinutes,
    prayerDate: day.query.date,
    timing,
  })
  const targetTime = Date.parse(targetAt)
  const remainingSeconds = Number.isFinite(targetTime)
    ? Math.ceil((targetTime - now.getTime()) / 1000)
    : 0

  if (remainingSeconds <= 0) {
    return {
      ...timing,
      isCurrentCandidate: false,
      remainingSeconds: 0,
      status: 'past',
      targetAt,
      unavailableReason: `${timing.label} has already passed.`,
    }
  }

  if (remainingSeconds > maxSalaatCountdownDurationSeconds) {
    return {
      ...timing,
      isCurrentCandidate: false,
      remainingSeconds,
      status: 'too_far',
      targetAt,
      unavailableReason: `${timing.label} is more than 12 hours away.`,
    }
  }

  return {
    ...timing,
    isCurrentCandidate: false,
    remainingSeconds,
    status: 'upcoming',
    targetAt,
  }
}

function createTimingTargetAt(input: {
  gmtOffsetMinutes: number
  prayerDate: string
  timing: SalaatPrayerTimeEntry
}): string {
  const targetDate = isAfterMidnightTiming(input.timing)
    ? addDaysToIsoDate(input.prayerDate, 1)
    : input.prayerDate

  return `${targetDate}T${input.timing.localTime}:00${formatGmtOffset(
    input.gmtOffsetMinutes,
  )}`
}

function isAfterMidnightTiming(timing: SalaatPrayerTimeEntry): boolean {
  return (
    (timing.id === 'midnight' || timing.id === 'astronomical_midnight') &&
    timing.localTime < '12:00'
  )
}

function addDaysToIsoDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`)

  value.setUTCDate(value.getUTCDate() + days)

  return value.toISOString().slice(0, 10)
}

function formatGmtOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+'
  const absoluteMinutes = Math.abs(offsetMinutes)
  const hours = Math.floor(absoluteMinutes / 60)
  const minutes = absoluteMinutes % 60

  return `${sign}${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}`
}

function formatTwelveHourClock(localTime: string): string {
  const [hoursValue = '0', minutes = '00'] = localTime.split(':')
  const hours = Number(hoursValue)
  const period = hours >= 12 ? 'PM' : 'AM'
  const twelveHour = hours % 12 || 12

  return `${twelveHour}:${minutes} ${period}`
}

function readSalaatPrayerTimesDay(value: unknown): SalaatPrayerTimesDay | null {
  if (!isRecord(value) || value.provider !== 'nojumi') {
    return null
  }

  if (!isRecord(value.query)) {
    return null
  }

  const queryDate = typeof value.query.date === 'string' ? value.query.date : ''
  const queryLatitude = readCoordinate(value.query.latitude, { max: 90, min: -90 })
  const queryLongitude = readCoordinate(value.query.longitude, { max: 180, min: -180 })

  if (!isIsoDate(queryDate) || queryLatitude === null || queryLongitude === null) {
    return null
  }

  if (!isSalaatPrayerTimesLocalDateTime(value.localDateTimeNow)) {
    return null
  }

  if (!Array.isArray(value.timings)) {
    return null
  }

  const timings = value.timings.flatMap((timing) => {
    const parsedTiming = readSalaatPrayerTimeEntry(timing)

    return parsedTiming ? [parsedTiming] : []
  })

  if (timings.length === 0) {
    return null
  }

  return {
    location: typeof value.location === 'string' ? value.location : null,
    localDateTimeNow: value.localDateTimeNow,
    provider: 'nojumi',
    query: {
      date: queryDate,
      latitude: queryLatitude,
      longitude: queryLongitude,
    },
    timings,
  }
}

function isSalaatPrayerTimesLocalDateTime(
  value: unknown,
): value is SalaatPrayerTimesLocalDateTime {
  return (
    isRecord(value) &&
    typeof value.date === 'string' &&
    isIsoDate(value.date) &&
    typeof value.localTime === 'string' &&
    typeof value.gmtOffsetMinutes === 'number' &&
    Number.isFinite(value.gmtOffsetMinutes) &&
    (typeof value.daylightSavingsTime === 'boolean' || value.daylightSavingsTime === null)
  )
}

function readSalaatPrayerTimeEntry(value: unknown): SalaatPrayerTimeEntry | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.label !== 'string' ||
    typeof value.localTime !== 'string' ||
    !isClockTime(value.localTime) ||
    typeof value.sourceField !== 'string'
  ) {
    return null
  }

  return {
    id: value.id,
    label: value.label,
    localTime: value.localTime,
    sourceField: value.sourceField,
  }
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

function isClockTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function readCoordinate(
  value: unknown,
  input: { max: number; min: number },
): number | null {
  const numberValue = typeof value === 'number' ? value : Number(value)

  if (
    !Number.isFinite(numberValue) ||
    numberValue < input.min ||
    numberValue > input.max
  ) {
    return null
  }

  return numberValue
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

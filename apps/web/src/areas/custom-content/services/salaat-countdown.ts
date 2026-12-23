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

export interface SalaatPrayerTimesRange {
  days: readonly SalaatPrayerTimesDay[]
  provider: 'nojumi'
  query: {
    endDate: string
    latitude: number
    longitude: number
    startDate: string
  }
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
export type SalaatPrayerTimesLoadSource = 'cache' | 'network'

export type SalaatPrayerTimesLoadResult =
  | {
      ok: true
      day: SalaatPrayerTimesDay
      source: SalaatPrayerTimesLoadSource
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
export const salaatPrayerTimesCacheStorageKey =
  'wilayah-presenter:v3:salaat-prayer-times-cache'

const salaatPrayerTimesCacheSchemaVersion = 1
const defaultSalaatPrayerTimesPrefetchDays = 183
const maxCachedSalaatDaysPerLocation = 190
const maxCachedSalaatLocations = 8
export const maxSalaatCountdownDurationSeconds = 12 * 60 * 60
const defaultPrayerTimesEndpoint = '/api/prayer-times'
const salaatCountdownTimingLabels: Record<string, string | undefined> = {
  dhuhr: 'Zuhr',
  fajr: 'Fajr',
  maghreb: 'Maghrib',
}

export async function loadSalaatPrayerTimesDay(input: {
  cacheStorage?: KeyValueStorage | null
  date: string
  endpoint?: string
  fetchImpl?: SalaatPrayerTimesFetch
  latitude: number
  longitude: number
  prefetchDays?: number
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

  const cachedDay = input.cacheStorage
    ? readCachedSalaatPrayerTimesDay(input.cacheStorage, {
        date: input.date,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      })
    : null

  if (cachedDay) {
    return { ok: true, day: cachedDay, source: 'cache' }
  }

  const prefetchDays = input.cacheStorage ? readPrefetchDayCount(input.prefetchDays) : 1
  const params = createSalaatPrayerTimesSearchParams({
    date: input.date,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    prefetchDays,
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

  const range = readSalaatPrayerTimesRange(payload)
  const day =
    range?.days.find((item) => item.query.date === input.date) ??
    readSalaatPrayerTimesDay(payload)

  if (!day) {
    return { ok: false, error: 'Salaat timing response was not recognized.' }
  }

  if (input.cacheStorage) {
    writeCachedSalaatPrayerTimesDays(input.cacheStorage, {
      days: range?.days ?? [day],
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    })
  }

  return { ok: true, day, source: 'network' }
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

function createSalaatPrayerTimesSearchParams(input: {
  date: string
  latitude: number
  longitude: number
  prefetchDays: number
}): URLSearchParams {
  if (input.prefetchDays > 1) {
    const params = new URLSearchParams({
      lat: String(input.latitude),
      lng: String(input.longitude),
    })

    params.set('startDate', input.date)
    params.set('endDate', addDaysToIsoDate(input.date, input.prefetchDays - 1))

    return params
  }

  return new URLSearchParams({
    date: input.date,
    lat: String(input.latitude),
    lng: String(input.longitude),
  })
}

function readPrefetchDayCount(value: number | undefined): number {
  if (!value) {
    return defaultSalaatPrayerTimesPrefetchDays
  }

  if (!Number.isFinite(value)) {
    return defaultSalaatPrayerTimesPrefetchDays
  }

  return Math.min(Math.max(1, Math.floor(value)), maxCachedSalaatDaysPerLocation)
}

function readCachedSalaatPrayerTimesDay(
  storage: KeyValueStorage,
  input: { date: string; latitude: number; longitude: number },
): SalaatPrayerTimesDay | null {
  const cache = readSalaatPrayerTimesCache(storage)
  const location = cache.locations.find(
    (entry) => entry.key === createSalaatPrayerTimesLocationCacheKey(input),
  )
  const day = location?.days[input.date]

  if (!day || !hasSalaatPrayerTimesCoordinates(day.query, input)) {
    return null
  }

  return day
}

function writeCachedSalaatPrayerTimesDays(
  storage: KeyValueStorage,
  input: {
    days: readonly SalaatPrayerTimesDay[]
    latitude: number
    longitude: number
  },
): void {
  try {
    const days = input.days.filter((day) =>
      hasSalaatPrayerTimesCoordinates(day.query, input),
    )

    if (days.length === 0) {
      return
    }

    const cache = readSalaatPrayerTimesCache(storage)
    const key = createSalaatPrayerTimesLocationCacheKey(input)
    const existingLocation = cache.locations.find((entry) => entry.key === key)
    const nextDays = new Map(Object.entries(existingLocation?.days ?? {}))

    for (const day of days) {
      nextDays.set(day.query.date, day)
    }

    const prunedDays = Object.fromEntries(
      [...nextDays.entries()]
        .sort(([firstDate], [secondDate]) => firstDate.localeCompare(secondDate))
        .slice(-maxCachedSalaatDaysPerLocation),
    )
    const nextLocation: SalaatPrayerTimesCacheLocation = {
      days: prunedDays,
      key,
      latitude: input.latitude,
      longitude: input.longitude,
      updatedAt: new Date().toISOString(),
    }
    const nextCache: SalaatPrayerTimesCache = {
      locations: [
        nextLocation,
        ...cache.locations.filter((entry) => entry.key !== key),
      ].slice(0, maxCachedSalaatLocations),
      schemaVersion: salaatPrayerTimesCacheSchemaVersion,
    }

    storage.setItem(salaatPrayerTimesCacheStorageKey, JSON.stringify(nextCache))
  } catch {
    // Local storage quota or privacy-mode failures should not block countdown use.
  }
}

interface SalaatPrayerTimesCache {
  locations: SalaatPrayerTimesCacheLocation[]
  schemaVersion: typeof salaatPrayerTimesCacheSchemaVersion
}

interface SalaatPrayerTimesCacheLocation {
  days: Record<string, SalaatPrayerTimesDay>
  key: string
  latitude: number
  longitude: number
  updatedAt: string
}

function readSalaatPrayerTimesCache(storage: KeyValueStorage): SalaatPrayerTimesCache {
  const rawValue = storage.getItem(salaatPrayerTimesCacheStorageKey)

  if (!rawValue) {
    return createEmptySalaatPrayerTimesCache()
  }

  try {
    const value: unknown = JSON.parse(rawValue)

    if (
      !isRecord(value) ||
      value.schemaVersion !== salaatPrayerTimesCacheSchemaVersion ||
      !Array.isArray(value.locations)
    ) {
      return createEmptySalaatPrayerTimesCache()
    }

    return {
      locations: value.locations.flatMap((entry) => {
        const location = readSalaatPrayerTimesCacheLocation(entry)

        return location ? [location] : []
      }),
      schemaVersion: salaatPrayerTimesCacheSchemaVersion,
    }
  } catch {
    return createEmptySalaatPrayerTimesCache()
  }
}

function readSalaatPrayerTimesCacheLocation(
  value: unknown,
): SalaatPrayerTimesCacheLocation | null {
  if (!isRecord(value) || !isRecord(value.days)) {
    return null
  }

  const latitude = readCoordinate(value.latitude, { max: 90, min: -90 })
  const longitude = readCoordinate(value.longitude, { max: 180, min: -180 })

  if (latitude === null || longitude === null) {
    return null
  }

  const days = Object.fromEntries(
    Object.entries(value.days).flatMap(([date, dayValue]) => {
      const day = readSalaatPrayerTimesDay(dayValue)

      return day && day.query.date === date ? [[date, day]] : []
    }),
  )

  return {
    days,
    key: createSalaatPrayerTimesLocationCacheKey({ latitude, longitude }),
    latitude,
    longitude,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
  }
}

function createEmptySalaatPrayerTimesCache(): SalaatPrayerTimesCache {
  return {
    locations: [],
    schemaVersion: salaatPrayerTimesCacheSchemaVersion,
  }
}

function createSalaatPrayerTimesLocationCacheKey(input: {
  latitude: number
  longitude: number
}): string {
  return `${input.latitude},${input.longitude}`
}

function hasSalaatPrayerTimesCoordinates(
  value: { latitude: number; longitude: number },
  input: { latitude: number; longitude: number },
): boolean {
  return value.latitude === input.latitude && value.longitude === input.longitude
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

function readSalaatPrayerTimesRange(value: unknown): SalaatPrayerTimesRange | null {
  if (!isRecord(value) || value.provider !== 'nojumi' || !isRecord(value.query)) {
    return null
  }

  const startDate = typeof value.query.startDate === 'string' ? value.query.startDate : ''
  const endDate = typeof value.query.endDate === 'string' ? value.query.endDate : ''
  const latitude = readCoordinate(value.query.latitude, { max: 90, min: -90 })
  const longitude = readCoordinate(value.query.longitude, { max: 180, min: -180 })

  if (
    !isIsoDate(startDate) ||
    !isIsoDate(endDate) ||
    latitude === null ||
    longitude === null ||
    !Array.isArray(value.days)
  ) {
    return null
  }

  const days = value.days.flatMap((dayValue) => {
    const day = readSalaatPrayerTimesDay(dayValue)

    return day ? [day] : []
  })

  if (days.length === 0) {
    return null
  }

  return {
    days,
    provider: 'nojumi',
    query: {
      endDate,
      latitude,
      longitude,
      startDate,
    },
  }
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

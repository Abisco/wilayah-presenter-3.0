import { errorResponse, jsonResponse } from './background-assets'

export interface PrayerTimesEnv {
  NOJUMI_PRAYER_TIMES_ENDPOINT?: string
  NOJUMI_PRAYER_TIMES_KEY?: string
}

export interface PrayerTimesQuery {
  date: string
  latitude: number
  longitude: number
}

export interface PrayerTimesRangeQuery {
  endDate: string
  latitude: number
  longitude: number
  startDate: string
}

export interface PrayerTimesDay {
  location: string | null
  localDateTimeNow: PrayerTimesLocalDateTime
  provider: 'nojumi'
  query: PrayerTimesQuery
  timings: readonly PrayerTimeEntry[]
}

export interface PrayerTimesRange {
  days: readonly PrayerTimesDay[]
  provider: 'nojumi'
  query: PrayerTimesRangeQuery
}

export interface PrayerTimesLocalDateTime {
  date: string
  daylightSavingsTime: boolean | null
  gmtOffsetMinutes: number
  hijriDate?: string
  hijriDateString?: string
  localTime: string
  weekday?: string
}

export interface PrayerTimeEntry {
  id: PrayerTimeId
  label: string
  localTime: string
  sourceField: NojumiPrayerTimeField
}

export type PrayerTimeId =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'sunset'
  | 'maghreb'
  | 'midnight'
  | 'astronomical_midnight'

type NojumiPrayerTimeField =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'sunset'
  | 'maghreb'
  | 'midnight'
  | 'astronomicalMidnight'

type PrayerTimesFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

type PrayerTimesRequestQuery =
  | { mode: 'day'; value: PrayerTimesQuery }
  | { mode: 'range'; value: PrayerTimesRangeQuery }

const defaultNojumiEndpoint = 'https://english.nojumi.org/api/api_prayertimes.aspx'
const maxPrayerTimesRangeDays = 190

const prayerTimeFields: ReadonlyArray<{
  field: NojumiPrayerTimeField
  id: PrayerTimeId
  label: string
}> = [
  { field: 'fajr', id: 'fajr', label: 'Fajr' },
  { field: 'sunrise', id: 'sunrise', label: 'Sunrise' },
  { field: 'dhuhr', id: 'dhuhr', label: 'Dhuhr' },
  { field: 'sunset', id: 'sunset', label: 'Sunset' },
  { field: 'maghreb', id: 'maghreb', label: 'Maghreb' },
  { field: 'midnight', id: 'midnight', label: 'Midnight' },
  {
    field: 'astronomicalMidnight',
    id: 'astronomical_midnight',
    label: 'Astronomical midnight',
  },
]

export async function handlePrayerTimesRequest(
  request: Request,
  env: PrayerTimesEnv,
  fetchImpl: PrayerTimesFetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET') {
    return errorResponse('Method not allowed.', 405)
  }

  const config = readPrayerTimesConfig(env)

  if (!config.ok) {
    return errorResponse(config.error, 503)
  }

  const query = readPrayerTimesRequestQuery(new URL(request.url))

  if (!query.ok) {
    return errorResponse(query.error, 400)
  }

  const providerResponse = await fetchNojumiPrayerTimes({
    config,
    fetchImpl,
    query: query.value,
  })

  if (!providerResponse.ok) {
    return errorResponse(providerResponse.error, providerResponse.status)
  }

  return jsonResponse(
    query.value.mode === 'day' ? providerResponse.day : providerResponse.range,
  )
}

export function parseNojumiPrayerTimesPayload(
  value: unknown,
  query: PrayerTimesQuery,
): { ok: true; day: PrayerTimesDay } | { ok: false; error: string } {
  const range = parseNojumiPrayerTimesRangePayload(value, {
    endDate: query.date,
    latitude: query.latitude,
    longitude: query.longitude,
    startDate: query.date,
  })

  if (!range.ok) {
    return range
  }

  const day = range.range.days.find((item) => item.query.date === query.date)

  if (!day) {
    return {
      ok: false,
      error: 'Prayer-time provider did not return the requested day.',
    }
  }

  return { ok: true, day }
}

export function parseNojumiPrayerTimesRangePayload(
  value: unknown,
  query: PrayerTimesRangeQuery,
): { ok: true; range: PrayerTimesRange } | { ok: false; error: string } {
  if (!isRecord(value) || value.status !== '200' || !isRecord(value.data)) {
    return {
      ok: false,
      error: 'Prayer-time provider returned an unsuccessful status.',
    }
  }

  const localDateTimeNow = parseNojumiLocalDateTimeNow(value.data.localDateTimeNow)

  if (!localDateTimeNow.ok) {
    return localDateTimeNow
  }

  const prayerTimesValue = value.data.prayerTimes

  if (!Array.isArray(prayerTimesValue) || prayerTimesValue.length === 0) {
    return { ok: false, error: 'Prayer-time provider returned no day timings.' }
  }

  const location = typeof value.data.location === 'string' ? value.data.location : null
  const days: PrayerTimesDay[] = []

  for (const item of prayerTimesValue) {
    if (!isRecord(item)) {
      continue
    }

    const date = normalizeProviderDate(item.prayerDate)

    if (!date || date < query.startDate || date > query.endDate) {
      continue
    }

    const timings = parseNojumiPrayerTimeEntries(item)

    if (!timings.ok) {
      return timings
    }

    days.push({
      location,
      localDateTimeNow: localDateTimeNow.value,
      provider: 'nojumi',
      query: {
        date,
        latitude: query.latitude,
        longitude: query.longitude,
      },
      timings: timings.value,
    })
  }

  if (days.length === 0) {
    return {
      ok: false,
      error: 'Prayer-time provider did not return timings for the requested range.',
    }
  }

  return {
    ok: true,
    range: {
      days,
      provider: 'nojumi',
      query,
    },
  }
}

function readPrayerTimesConfig(env: PrayerTimesEnv):
  | {
      ok: true
      apiKey: string
      endpoint: string
    }
  | { ok: false; error: string } {
  const apiKey = env.NOJUMI_PRAYER_TIMES_KEY?.trim()
  const endpoint = env.NOJUMI_PRAYER_TIMES_ENDPOINT?.trim() || defaultNojumiEndpoint

  if (!apiKey) {
    return { ok: false, error: 'Prayer-time lookup is missing NOJUMI_PRAYER_TIMES_KEY.' }
  }

  try {
    new URL(endpoint)
  } catch {
    return { ok: false, error: 'Prayer-time provider endpoint is invalid.' }
  }

  return {
    ok: true,
    apiKey,
    endpoint,
  }
}

function readPrayerTimesRequestQuery(
  url: URL,
): { ok: true; value: PrayerTimesRequestQuery } | { ok: false; error: string } {
  const latitude = readCoordinate(url.searchParams.get('lat'), {
    label: 'latitude',
    max: 90,
    min: -90,
  })
  const longitude = readCoordinate(url.searchParams.get('lng'), {
    label: 'longitude',
    max: 180,
    min: -180,
  })
  const date = url.searchParams.get('date')?.trim() ?? ''
  const startDate = url.searchParams.get('startDate')?.trim() ?? ''
  const endDate = url.searchParams.get('endDate')?.trim() ?? ''

  if (!latitude.ok) {
    return latitude
  }

  if (!longitude.ok) {
    return longitude
  }

  if (date && (startDate || endDate)) {
    return {
      ok: false,
      error: 'Prayer-time lookup must use either date or startDate/endDate.',
    }
  }

  if (startDate || endDate) {
    if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
      return {
        ok: false,
        error: 'Prayer-time lookup range dates must be YYYY-MM-DD.',
      }
    }

    if (endDate < startDate) {
      return {
        ok: false,
        error: 'Prayer-time lookup endDate must be on or after startDate.',
      }
    }

    if (getInclusiveIsoDateSpanDays(startDate, endDate) > maxPrayerTimesRangeDays) {
      return {
        ok: false,
        error: `Prayer-time lookup range cannot exceed ${maxPrayerTimesRangeDays} days.`,
      }
    }

    return {
      ok: true,
      value: {
        mode: 'range',
        value: {
          endDate,
          latitude: latitude.value,
          longitude: longitude.value,
          startDate,
        },
      },
    }
  }

  if (!isIsoDate(date)) {
    return { ok: false, error: 'Prayer-time lookup date must be YYYY-MM-DD.' }
  }

  return {
    ok: true,
    value: {
      mode: 'day',
      value: {
        date,
        latitude: latitude.value,
        longitude: longitude.value,
      },
    },
  }
}

function readCoordinate(
  rawValue: string | null,
  input: { label: 'latitude' | 'longitude'; max: number; min: number },
): { ok: true; value: number } | { ok: false; error: string } {
  const value = Number(rawValue)

  if (!Number.isFinite(value) || value < input.min || value > input.max) {
    return {
      ok: false,
      error: `Prayer-time lookup ${input.label} is invalid.`,
    }
  }

  return { ok: true, value }
}

async function fetchNojumiPrayerTimes(input: {
  config: { apiKey: string; endpoint: string }
  fetchImpl: PrayerTimesFetch
  query: PrayerTimesRequestQuery
}): Promise<
  | { ok: true; day: PrayerTimesDay; range?: never }
  | { ok: true; day?: never; range: PrayerTimesRange }
  | { ok: false; error: string; status: number }
> {
  const rangeQuery =
    input.query.mode === 'day'
      ? {
          endDate: input.query.value.date,
          latitude: input.query.value.latitude,
          longitude: input.query.value.longitude,
          startDate: input.query.value.date,
        }
      : input.query.value
  const url = createNojumiPrayerTimesUrl(input.config, rangeQuery)
  const response = await input.fetchImpl(url)

  if (!response.ok) {
    return {
      ok: false,
      error: 'Prayer-time provider request failed.',
      status: 502,
    }
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    return {
      ok: false,
      error: 'Prayer-time provider returned invalid JSON.',
      status: 502,
    }
  }

  const parsed =
    input.query.mode === 'day'
      ? parseNojumiPrayerTimesPayload(payload, input.query.value)
      : parseNojumiPrayerTimesRangePayload(payload, input.query.value)

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      status: 502,
    }
  }

  return parsed
}

function createNojumiPrayerTimesUrl(
  config: { apiKey: string; endpoint: string },
  query: PrayerTimesRangeQuery,
): URL {
  const url = new URL(config.endpoint)

  url.searchParams.set('key', config.apiKey)
  url.searchParams.set('lat', String(query.latitude))
  url.searchParams.set('lng', String(query.longitude))
  url.searchParams.set('startdate', query.startDate)
  url.searchParams.set('enddate', query.endDate)
  url.searchParams.set('lang', 'en')
  url.searchParams.set('loc', '0')
  url.searchParams.set('ldt', '1')

  return url
}

function parseNojumiLocalDateTimeNow(
  value: unknown,
): { ok: true; value: PrayerTimesLocalDateTime } | { ok: false; error: string } {
  if (
    !isRecord(value) ||
    typeof value.localTime !== 'string' ||
    !isClockTimeWithOptionalSeconds(value.localTime)
  ) {
    return { ok: false, error: 'Prayer-time provider local time is invalid.' }
  }

  const date = normalizeProviderDate(value.date)
  const gmtOffsetMinutes =
    typeof value.gmt === 'string' ? parseGmtOffsetMinutes(value.gmt) : Number.NaN

  if (!date) {
    return { ok: false, error: 'Prayer-time provider local date is invalid.' }
  }

  if (!Number.isFinite(gmtOffsetMinutes)) {
    return { ok: false, error: 'Prayer-time provider GMT offset is invalid.' }
  }

  return {
    ok: true,
    value: {
      date,
      daylightSavingsTime:
        typeof value.daylightSavingsTime === 'string'
          ? value.daylightSavingsTime.toLowerCase() === 'true'
          : null,
      gmtOffsetMinutes,
      ...(typeof value.hijriDate === 'string' ? { hijriDate: value.hijriDate } : {}),
      ...(typeof value.hijriDateString === 'string'
        ? { hijriDateString: value.hijriDateString }
        : {}),
      localTime: value.localTime,
      ...(typeof value.weekday === 'string' ? { weekday: value.weekday } : {}),
    },
  }
}

function parseNojumiPrayerTimeEntries(
  dayRow: Record<string, unknown>,
): { ok: true; value: readonly PrayerTimeEntry[] } | { ok: false; error: string } {
  const timings: PrayerTimeEntry[] = []

  for (const timing of prayerTimeFields) {
    const value = dayRow[timing.field]

    if (value === undefined || value === null || value === '') {
      continue
    }

    if (typeof value !== 'string' || !isClockTime(value)) {
      return {
        ok: false,
        error: `Prayer-time provider returned invalid ${timing.label} time.`,
      }
    }

    timings.push({
      id: timing.id,
      label: timing.label,
      localTime: value,
      sourceField: timing.field,
    })
  }

  if (timings.length === 0) {
    return { ok: false, error: 'Prayer-time provider returned no supported timings.' }
  }

  return { ok: true, value: timings }
}

function normalizeProviderDate(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const match = value.trim().match(/^(\d{4})[/-](\d{2})[/-](\d{2})$/)

  if (!match) {
    return null
  }

  const [, year, month, day] = match
  const date = `${year}-${month}-${day}`

  return isIsoDate(date) ? date : null
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

function getInclusiveIsoDateSpanDays(startDate: string, endDate: string): number {
  const startTime = Date.parse(`${startDate}T00:00:00.000Z`)
  const endTime = Date.parse(`${endDate}T00:00:00.000Z`)
  const millisecondsPerDay = 24 * 60 * 60 * 1000

  return Math.floor((endTime - startTime) / millisecondsPerDay) + 1
}

function isClockTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim())
}

function isClockTimeWithOptionalSeconds(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value.trim())
}

function parseGmtOffsetMinutes(value: string): number {
  const parsedValue = Number.parseFloat(value.trim())

  if (!Number.isFinite(parsedValue)) {
    return Number.NaN
  }

  return parsedValue * 60
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

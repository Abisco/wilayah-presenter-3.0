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

export interface PrayerTimesDay {
  location: string | null
  localDateTimeNow: PrayerTimesLocalDateTime
  provider: 'nojumi'
  query: PrayerTimesQuery
  timings: readonly PrayerTimeEntry[]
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

const defaultNojumiEndpoint = 'https://english.nojumi.org/api/api_prayertimes.aspx'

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

  const query = readPrayerTimesQuery(new URL(request.url))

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

  return jsonResponse(providerResponse.day)
}

export function parseNojumiPrayerTimesPayload(
  value: unknown,
  query: PrayerTimesQuery,
): { ok: true; day: PrayerTimesDay } | { ok: false; error: string } {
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

  const prayerTimes: unknown[] = prayerTimesValue
  const dayRow = prayerTimes.find(
    (item) => isRecord(item) && normalizeProviderDate(item.prayerDate) === query.date,
  )

  if (!isRecord(dayRow)) {
    return {
      ok: false,
      error: 'Prayer-time provider did not return the requested day.',
    }
  }

  const timings = parseNojumiPrayerTimeEntries(dayRow)

  if (!timings.ok) {
    return timings
  }

  return {
    ok: true,
    day: {
      location: typeof value.data.location === 'string' ? value.data.location : null,
      localDateTimeNow: localDateTimeNow.value,
      provider: 'nojumi',
      query,
      timings: timings.value,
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

function readPrayerTimesQuery(
  url: URL,
): { ok: true; value: PrayerTimesQuery } | { ok: false; error: string } {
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

  if (!latitude.ok) {
    return latitude
  }

  if (!longitude.ok) {
    return longitude
  }

  if (!isIsoDate(date)) {
    return { ok: false, error: 'Prayer-time lookup date must be YYYY-MM-DD.' }
  }

  return {
    ok: true,
    value: {
      date,
      latitude: latitude.value,
      longitude: longitude.value,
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
  query: PrayerTimesQuery
}): Promise<
  { ok: true; day: PrayerTimesDay } | { ok: false; error: string; status: number }
> {
  const url = createNojumiPrayerTimesUrl(input.config, input.query)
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

  const parsed = parseNojumiPrayerTimesPayload(payload, input.query)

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
  query: PrayerTimesQuery,
): URL {
  const url = new URL(config.endpoint)

  url.searchParams.set('key', config.apiKey)
  url.searchParams.set('lat', String(query.latitude))
  url.searchParams.set('lng', String(query.longitude))
  url.searchParams.set('startdate', query.date)
  url.searchParams.set('enddate', query.date)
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

import { describe, expect, it } from 'vitest'

import {
  handlePrayerTimesRequest,
  parseNojumiPrayerTimesPayload,
  parseNojumiPrayerTimesRangePayload,
  type PrayerTimesQuery,
  type PrayerTimesRangeQuery,
} from './prayer-times'

const query: PrayerTimesQuery = {
  date: '2026-06-26',
  latitude: 43.8417281,
  longitude: -79.4607315,
}
const rangeQuery: PrayerTimesRangeQuery = {
  endDate: '2026-06-27',
  latitude: 43.8417281,
  longitude: -79.4607315,
  startDate: '2026-06-26',
}

const sampleNojumiPayload = {
  status: '200',
  message: 'OK',
  latitude: 43.8417281,
  longitude: -79.4607315,
  data: {
    location: null,
    localDateTimeNow: {
      date: '2026/06/27',
      gmt: '-4',
      localTime: '16:25:13',
      hijriDate: '1448/01/11',
      hijriDateString: '1448  محرم  11',
      weekday: 'Saturday',
      daylightSavingsTime: 'True',
    },
    prayerTimes: [
      {
        prayerDate: '2026/06/26',
        fajr: '03:13',
        sunrise: '05:37',
        dhuhr: '13:22',
        sunset: '21:04',
        maghreb: '21:24',
        midnight: '00:09',
        astronomicalMidnight: '01:22',
      },
      {
        prayerDate: '2026/06/27',
        fajr: '03:14',
        sunrise: '05:38',
        dhuhr: '13:22',
        sunset: '21:04',
        maghreb: '21:24',
        midnight: '00:09',
        astronomicalMidnight: '01:22',
      },
    ],
  },
}

describe('prayer times Pages Function helpers', () => {
  it('reports missing Nojumi configuration without calling fetch', async () => {
    const calls: unknown[] = []
    const response = await handlePrayerTimesRequest(createRequest(), {}, (...args) => {
      calls.push(args)

      return Promise.resolve(jsonResponse(sampleNojumiPayload))
    })

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({
      error: 'Prayer-time lookup is missing NOJUMI_PRAYER_TIMES_KEY.',
    })
    expect(calls).toEqual([])
  })

  it('rejects invalid coordinates before calling the provider', async () => {
    const calls: unknown[] = []
    const response = await handlePrayerTimesRequest(
      createRequest({ lat: '95' }),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      (...args) => {
        calls.push(args)

        return Promise.resolve(jsonResponse(sampleNojumiPayload))
      },
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Prayer-time lookup latitude is invalid.',
    })
    expect(calls).toEqual([])
  })

  it('maps Nojumi day payloads into app-owned timing entries', async () => {
    const providerUrls: string[] = []
    const response = await handlePrayerTimesRequest(
      createRequest(),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      (input) => {
        providerUrls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(sampleNojumiPayload))
      },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      location: null,
      localDateTimeNow: {
        date: '2026-06-27',
        daylightSavingsTime: true,
        gmtOffsetMinutes: -240,
        hijriDate: '1448/01/11',
        hijriDateString: '1448  محرم  11',
        localTime: '16:25:13',
        weekday: 'Saturday',
      },
      provider: 'nojumi',
      query,
      timings: [
        { id: 'fajr', label: 'Fajr', localTime: '03:13', sourceField: 'fajr' },
        {
          id: 'sunrise',
          label: 'Sunrise',
          localTime: '05:37',
          sourceField: 'sunrise',
        },
        {
          id: 'dhuhr',
          label: 'Dhuhr',
          localTime: '13:22',
          sourceField: 'dhuhr',
        },
        {
          id: 'sunset',
          label: 'Sunset',
          localTime: '21:04',
          sourceField: 'sunset',
        },
        {
          id: 'maghreb',
          label: 'Maghreb',
          localTime: '21:24',
          sourceField: 'maghreb',
        },
        {
          id: 'midnight',
          label: 'Midnight',
          localTime: '00:09',
          sourceField: 'midnight',
        },
        {
          id: 'astronomical_midnight',
          label: 'Astronomical midnight',
          localTime: '01:22',
          sourceField: 'astronomicalMidnight',
        },
      ],
    })
    expect(providerUrls).toHaveLength(1)
    const providerUrl = new URL(providerUrls[0]!)

    expect(providerUrl.searchParams.get('key')).toBe('nojumi_test_key')
    expect(providerUrl.searchParams.get('lat')).toBe(String(query.latitude))
    expect(providerUrl.searchParams.get('lng')).toBe(String(query.longitude))
    expect(providerUrl.searchParams.get('startdate')).toBe(query.date)
    expect(providerUrl.searchParams.get('enddate')).toBe(query.date)
  })

  it('maps range requests into one normalized response without extra provider calls', async () => {
    const providerUrls: string[] = []
    const response = await handlePrayerTimesRequest(
      createRequest({ endDate: '2026-06-27', startDate: '2026-06-26' }),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      (input) => {
        providerUrls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(sampleNojumiPayload))
      },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      days: [
        {
          provider: 'nojumi',
          query: {
            date: '2026-06-26',
            latitude: query.latitude,
            longitude: query.longitude,
          },
        },
        {
          provider: 'nojumi',
          query: {
            date: '2026-06-27',
            latitude: query.latitude,
            longitude: query.longitude,
          },
        },
      ],
      provider: 'nojumi',
      query: rangeQuery,
    })
    expect(providerUrls).toHaveLength(1)
    const providerUrl = new URL(providerUrls[0]!)

    expect(providerUrl.searchParams.get('startdate')).toBe('2026-06-26')
    expect(providerUrl.searchParams.get('enddate')).toBe('2026-06-27')
  })

  it('rejects oversized range requests before calling the provider', async () => {
    const providerUrls: string[] = []
    const response = await handlePrayerTimesRequest(
      createRequest({ endDate: '2027-01-03', startDate: '2026-06-26' }),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      (input) => {
        providerUrls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(sampleNojumiPayload))
      },
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Prayer-time lookup range cannot exceed 190 days.',
    })
    expect(providerUrls).toEqual([])
  })

  it('parses provider date ranges into app-owned days', () => {
    const parsed = parseNojumiPrayerTimesRangePayload(sampleNojumiPayload, rangeQuery)

    expect(parsed).toMatchObject({
      ok: true,
      range: {
        days: [{ query: { date: '2026-06-26' } }, { query: { date: '2026-06-27' } }],
      },
    })
  })

  it('omits unsupported or missing salaat fields instead of synthesizing them', () => {
    const parsed = parseNojumiPrayerTimesPayload(sampleNojumiPayload, query)

    expect(parsed.ok).toBe(true)
    if (!parsed.ok) {
      return
    }

    expect(parsed.day.timings.map((timing) => timing.id)).not.toContain('asr')
    expect(parsed.day.timings.map((timing) => timing.id)).not.toContain('isha')
  })

  it('rejects malformed provider timing fields', () => {
    const parsed = parseNojumiPrayerTimesPayload(
      {
        ...sampleNojumiPayload,
        data: {
          ...sampleNojumiPayload.data,
          prayerTimes: [
            {
              ...sampleNojumiPayload.data.prayerTimes[0],
              maghreb: '9:24 PM',
            },
          ],
        },
      },
      query,
    )

    expect(parsed).toEqual({
      ok: false,
      error: 'Prayer-time provider returned invalid Maghreb time.',
    })
  })

  it('returns a recoverable error when provider JSON cannot be parsed', async () => {
    const response = await handlePrayerTimesRequest(
      createRequest(),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      () =>
        Promise.resolve(
          new Response('not-json', {
            headers: { 'content-type': 'application/json' },
            status: 200,
          }),
        ),
    )

    expect(response.status).toBe(502)
    await expect(response.json()).resolves.toEqual({
      error: 'Prayer-time provider returned invalid JSON.',
    })
  })

  it('returns a recoverable error when the provider request fails', async () => {
    const response = await handlePrayerTimesRequest(
      createRequest(),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_test_key' },
      () => Promise.resolve(new Response('unavailable', { status: 503 })),
    )

    expect(response.status).toBe(502)
    await expect(response.json()).resolves.toEqual({
      error: 'Prayer-time provider request failed.',
    })
  })

  it('does not echo the provider key in response bodies', async () => {
    const response = await handlePrayerTimesRequest(
      createRequest(),
      { NOJUMI_PRAYER_TIMES_KEY: 'nojumi_secret_key' },
      () => Promise.resolve(jsonResponse(sampleNojumiPayload)),
    )
    const responseText = await response.text()

    expect(responseText).not.toContain('nojumi_secret_key')
  })
})

function createRequest(
  overrides: {
    date?: string
    endDate?: string
    lat?: string
    lng?: string
    startDate?: string
  } = {},
): Request {
  const url = new URL('https://wilayahpresenter.com/api/prayer-times')

  url.searchParams.set('lat', overrides.lat ?? String(query.latitude))
  url.searchParams.set('lng', overrides.lng ?? String(query.longitude))

  if (overrides.startDate || overrides.endDate) {
    url.searchParams.set('startDate', overrides.startDate ?? query.date)
    url.searchParams.set('endDate', overrides.endDate ?? query.date)
  } else {
    url.searchParams.set('date', overrides.date ?? query.date)
  }

  return new Request(url, { method: 'GET' })
}

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    headers: { 'content-type': 'application/json' },
    status: 200,
  })
}

function stringifyFetchInput(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input
  }

  if (input instanceof URL) {
    return input.toString()
  }

  return input.url
}

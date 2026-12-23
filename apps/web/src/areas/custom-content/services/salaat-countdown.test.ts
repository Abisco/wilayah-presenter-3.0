import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { createSalaatActionTimer, createSalaatTimerDraftAt } from './salaat-timer-target'
import {
  createSalaatCountdownOptions,
  createSalaatTimerDraftFromOption,
  loadSalaatPrayerTimesDay,
  readStoredSalaatCountdownLocation,
  salaatCountdownLocationStorageKey,
  salaatPrayerTimesCacheStorageKey,
  writeStoredSalaatCountdownLocation,
  type SalaatPrayerTimesDay,
  type SalaatPrayerTimesRange,
} from './salaat-countdown'

const prayerTimesDay: SalaatPrayerTimesDay = {
  location: null,
  localDateTimeNow: {
    date: '2026-06-26',
    daylightSavingsTime: true,
    gmtOffsetMinutes: -240,
    localTime: '20:24:00',
    weekday: 'Friday',
  },
  provider: 'nojumi',
  query: {
    date: '2026-06-26',
    latitude: 43.8417281,
    longitude: -79.4607315,
  },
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
  ],
}
const nextPrayerTimesDay: SalaatPrayerTimesDay = {
  ...prayerTimesDay,
  query: {
    ...prayerTimesDay.query,
    date: '2026-06-27',
  },
  timings: [
    { id: 'fajr', label: 'Fajr', localTime: '03:14', sourceField: 'fajr' },
    {
      id: 'dhuhr',
      label: 'Dhuhr',
      localTime: '13:22',
      sourceField: 'dhuhr',
    },
    {
      id: 'maghreb',
      label: 'Maghreb',
      localTime: '21:24',
      sourceField: 'maghreb',
    },
  ],
}
const prayerTimesRange: SalaatPrayerTimesRange = {
  days: [prayerTimesDay, nextPrayerTimesDay],
  provider: 'nojumi',
  query: {
    endDate: '2026-12-25',
    latitude: 43.8417281,
    longitude: -79.4607315,
    startDate: '2026-06-26',
  },
}

describe('salaat countdown service', () => {
  it('uses only salaat rows for countdown options with display labels', () => {
    const options = createSalaatCountdownOptions(prayerTimesDay, {
      now: new Date('2026-06-26T23:58:00.000Z'),
    })

    expect(options.map((option) => option.id)).toEqual(['fajr', 'dhuhr', 'maghreb'])
    expect(options.map((option) => option.label)).toEqual(['Fajr', 'Zuhr', 'Maghrib'])
    expect(options.map((option) => option.id)).not.toContain('sunset')
    expect(options.find((option) => option.id === 'maghreb')).toMatchObject({
      isCurrentCandidate: true,
      status: 'upcoming',
    })
  })

  it('creates a manual timer draft from an upcoming salaat timing', () => {
    const options = createSalaatCountdownOptions(prayerTimesDay, {
      now: new Date('2026-06-27T00:24:00.000Z'),
    })
    const maghreb = options.find((option) => option.id === 'maghreb')

    expect(maghreb).toMatchObject({
      id: 'maghreb',
      isCurrentCandidate: true,
      label: 'Maghrib',
      remainingSeconds: 3600,
      status: 'upcoming',
      targetAt: '2026-06-26T21:24:00-04:00',
    })

    expect(createSalaatTimerDraftFromOption(maghreb!)).toEqual({
      ok: true,
      timer: {
        durationSeconds: 3600,
        label: 'Maghrib in:',
        supportingText: 'Salaat time: 9:24 PM',
      },
    })
  })

  it('recomputes the countdown from the prayer time, not from when it was picked', () => {
    const target = {
      label: 'Maghrib',
      localTime: '21:24',
      targetAt: '2026-06-26T21:24:00-04:00',
    }
    const pickedAt = new Date('2026-06-27T00:24:00.000Z')
    const fiveMinutesLater = new Date('2026-06-27T00:29:00.000Z')

    expect(createSalaatTimerDraftAt(target, pickedAt)).toMatchObject({
      ok: true,
      timer: { durationSeconds: 3600, label: 'Maghrib in:' },
    })
    expect(createSalaatTimerDraftAt(target, fiveMinutesLater)).toMatchObject({
      ok: true,
      timer: { durationSeconds: 3300, supportingText: 'Salaat time: 9:24 PM' },
    })
  })

  it('refuses a countdown whose prayer time has passed by Present', () => {
    const target = {
      label: 'Maghrib',
      localTime: '21:24',
      targetAt: '2026-06-26T21:24:00-04:00',
    }

    expect(
      createSalaatTimerDraftAt(target, new Date('2026-06-27T01:24:00.000Z')),
    ).toEqual({
      ok: false,
      error: 'Maghrib has already passed.',
    })
    expect(
      createSalaatTimerDraftAt(target, new Date('2026-06-27T01:30:00.000Z')),
    ).toEqual({
      ok: false,
      error: 'Maghrib has already passed.',
    })
    expect(
      createSalaatTimerDraftAt(
        { ...target, targetAt: 'not a time' },
        new Date('2026-06-27T00:24:00.000Z'),
      ),
    ).toEqual({ ok: false, error: 'Maghrib has already passed.' })
  })

  it('keeps a salaat countdown out of the Queue and says why a stale one cannot present', () => {
    const target = {
      label: 'Maghrib',
      localTime: '21:24',
      targetAt: '2026-06-26T21:24:00-04:00',
    }
    const early = new Date('2026-06-27T00:24:00.000Z')

    expect(createSalaatActionTimer('add', target, early)).toMatchObject({ ok: false })
    expect(createSalaatActionTimer('present', target, early)).toMatchObject({
      ok: true,
      timer: { durationSeconds: 3600 },
    })
    expect(
      createSalaatActionTimer('present', target, new Date('2026-06-27T02:00:00.000Z')),
    ).toEqual({
      ok: false,
      error: 'Maghrib has already passed. Pick the salaat timing again.',
    })
  })

  it('marks past timings unavailable for countdown', () => {
    const options = createSalaatCountdownOptions(prayerTimesDay, {
      now: new Date('2026-06-27T00:24:00.000Z'),
    })
    const fajr = options.find((option) => option.id === 'fajr')

    expect(fajr).toMatchObject({
      id: 'fajr',
      isCurrentCandidate: false,
      remainingSeconds: 0,
      status: 'past',
      unavailableReason: 'Fajr has already passed.',
    })
    expect(createSalaatTimerDraftFromOption(fajr!)).toEqual({
      ok: false,
      error: 'Fajr has already passed.',
    })
  })

  it('uses provider-local GMT offset rather than device timezone alone', () => {
    const options = createSalaatCountdownOptions(
      {
        ...prayerTimesDay,
        localDateTimeNow: {
          ...prayerTimesDay.localDateTimeNow,
          gmtOffsetMinutes: 330,
        },
        timings: [
          {
            id: 'maghreb',
            label: 'Maghreb',
            localTime: '21:00',
            sourceField: 'maghreb',
          },
        ],
      },
      {
        now: new Date('2026-06-26T15:00:00.000Z'),
      },
    )

    expect(options[0]).toMatchObject({
      remainingSeconds: 1800,
      status: 'upcoming',
      targetAt: '2026-06-26T21:00:00+05:30',
    })
  })

  it('omits midnight-like day-boundary timings from salaat countdown options', () => {
    const options = createSalaatCountdownOptions(prayerTimesDay, {
      now: new Date('2026-06-27T03:50:00.000Z'),
    })

    expect(options.map((option) => option.id)).not.toContain('midnight')
  })

  it('marks timings over the manual timer cap unavailable', () => {
    const options = createSalaatCountdownOptions(prayerTimesDay, {
      now: new Date('2026-06-26T05:24:00.000Z'),
    })
    const maghreb = options.find((option) => option.id === 'maghreb')

    expect(maghreb).toMatchObject({
      remainingSeconds: 72000,
      status: 'too_far',
      unavailableReason: 'Maghrib is more than 12 hours away.',
    })
    expect(createSalaatTimerDraftFromOption(maghreb!)).toEqual({
      ok: false,
      error: 'Maghrib is more than 12 hours away.',
    })
  })

  it('loads normalized prayer times from the same-origin endpoint', async () => {
    const calls: string[] = []
    const result = await loadSalaatPrayerTimesDay({
      date: '2026-06-26',
      endpoint: '/api/prayer-times',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(prayerTimesDay))
      },
      latitude: 43.8417281,
      longitude: -79.4607315,
    })

    expect(result).toMatchObject({
      ok: true,
      day: prayerTimesDay,
    })
    expect(calls).toEqual([
      '/api/prayer-times?date=2026-06-26&lat=43.8417281&lng=-79.4607315',
    ])
  })

  it('loads cached prayer times before calling the same-origin endpoint', async () => {
    const storage = createMemoryStorage()
    const seedResult = await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl: () => Promise.resolve(jsonResponse(prayerTimesRange)),
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })
    const calls: string[] = []
    const cachedResult = await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(prayerTimesRange))
      },
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })

    expect(seedResult).toMatchObject({ ok: true, source: 'network' })
    expect(cachedResult).toMatchObject({
      ok: true,
      day: prayerTimesDay,
      source: 'cache',
    })
    expect(calls).toEqual([])
  })

  it('prefetches and stores a bounded range on cache miss', async () => {
    const storage = createMemoryStorage()
    const calls: string[] = []
    const result = await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(prayerTimesRange))
      },
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })
    const cachedNextDay = await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-27',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(prayerTimesRange))
      },
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })

    expect(result).toMatchObject({
      ok: true,
      day: prayerTimesDay,
      source: 'network',
    })
    expect(cachedNextDay).toMatchObject({
      ok: true,
      day: nextPrayerTimesDay,
      source: 'cache',
    })
    expect(calls).toEqual([
      '/api/prayer-times?lat=43.8417281&lng=-79.4607315&startDate=2026-06-26&endDate=2026-06-27',
    ])
    expect(storage.getItem(salaatPrayerTimesCacheStorageKey)).toContain('2026-06-27')
  })

  it('keeps exact coordinate cache entries separate', async () => {
    const storage = createMemoryStorage()
    const calls: string[] = []

    await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl: () => Promise.resolve(jsonResponse(prayerTimesRange)),
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })
    await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(
          jsonResponse({
            ...prayerTimesRange,
            days: [
              {
                ...prayerTimesDay,
                query: {
                  ...prayerTimesDay.query,
                  latitude: 43.8417282,
                },
              },
            ],
            query: {
              ...prayerTimesRange.query,
              latitude: 43.8417282,
            },
          }),
        )
      },
      latitude: 43.8417282,
      longitude: -79.4607315,
      prefetchDays: 2,
    })

    expect(calls).toEqual([
      '/api/prayer-times?lat=43.8417282&lng=-79.4607315&startDate=2026-06-26&endDate=2026-06-27',
    ])
  })

  it('ignores malformed prayer-time cache entries', async () => {
    const storage = createMemoryStorage({
      [salaatPrayerTimesCacheStorageKey]: '{not-json',
    })
    const calls: string[] = []
    const result = await loadSalaatPrayerTimesDay({
      cacheStorage: storage,
      date: '2026-06-26',
      fetchImpl(input) {
        calls.push(stringifyFetchInput(input))

        return Promise.resolve(jsonResponse(prayerTimesRange))
      },
      latitude: 43.8417281,
      longitude: -79.4607315,
      prefetchDays: 2,
    })

    expect(result).toMatchObject({ ok: true, source: 'network' })
    expect(calls).toEqual([
      '/api/prayer-times?lat=43.8417281&lng=-79.4607315&startDate=2026-06-26&endDate=2026-06-27',
    ])
  })

  it('returns recoverable load errors for invalid input and provider failures', async () => {
    await expect(
      loadSalaatPrayerTimesDay({
        date: '2026-06-26',
        fetchImpl: () => Promise.resolve(jsonResponse(prayerTimesDay)),
        latitude: 95,
        longitude: -79.4607315,
      }),
    ).resolves.toEqual({
      ok: false,
      error: 'Enter a valid latitude and longitude.',
    })

    await expect(
      loadSalaatPrayerTimesDay({
        date: '2026-06-26',
        fetchImpl: () => Promise.resolve(new Response(null, { status: 503 })),
        latitude: 43.8417281,
        longitude: -79.4607315,
      }),
    ).resolves.toEqual({
      ok: false,
      error: 'Could not load salaat timings.',
    })

    await expect(
      loadSalaatPrayerTimesDay({
        date: '2026-06-26',
        fetchImpl: () => Promise.reject(new Error('network unavailable')),
        latitude: 43.8417281,
        longitude: -79.4607315,
      }),
    ).resolves.toEqual({
      ok: false,
      error: 'Could not load salaat timings.',
    })
  })

  it('stores and restores valid local salaat countdown coordinates only', () => {
    const storage = createMemoryStorage()

    writeStoredSalaatCountdownLocation(storage, {
      label: '  Nojumi sample mosque  ',
      latitude: 43.8417281,
      longitude: -79.4607315,
    })

    expect(readStoredSalaatCountdownLocation(storage)).toEqual({
      label: 'Nojumi sample mosque',
      latitude: 43.8417281,
      longitude: -79.4607315,
    })

    storage.setItem(
      salaatCountdownLocationStorageKey,
      JSON.stringify({ latitude: 999, longitude: -79.4607315 }),
    )

    expect(readStoredSalaatCountdownLocation(storage)).toBeNull()
  })
})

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

import { handlePrayerTimesRequest, type PrayerTimesEnv } from '../_shared/prayer-times'
import type { PagesFunction } from '../_shared/background-assets'

export const onRequestOptions: PagesFunction<PrayerTimesEnv> = () =>
  new Response(null, { status: 204 })

export const onRequestGet: PagesFunction<PrayerTimesEnv> = ({ env, request }) =>
  handlePrayerTimesRequest(request, env)

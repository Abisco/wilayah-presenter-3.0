import type {
  CloudFollowRoomRealtimeRepository,
  CloudFollowRoomRepository,
} from '@wilayah/data/browser'
import {
  createSupabaseFollowRoomRealtimeRepository,
  createSupabaseFollowRoomRepository,
} from '@wilayah/data/supabase'
import type {
  SupabaseFollowRoomClient,
  SupabaseFollowRoomRealtimeClient,
} from '@wilayah/data/supabase'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'

export type FollowRoomServicesSetupResult =
  | {
      ok: true
      realtimeRepository: CloudFollowRoomRealtimeRepository
      repository: CloudFollowRoomRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface SupabaseFollowRoomServicesClient
  extends SupabaseFollowRoomClient, SupabaseFollowRoomRealtimeClient {}

export function createBrowserFollowRoomServices(
  env: ImportMetaEnv,
): FollowRoomServicesSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return createSupabaseFollowRoomServices(
    setup.client as unknown as SupabaseFollowRoomServicesClient,
  )
}

export function createSupabaseFollowRoomServices(
  client: SupabaseFollowRoomServicesClient,
): FollowRoomServicesSetupResult {
  return {
    ok: true,
    realtimeRepository: createSupabaseFollowRoomRealtimeRepository(client),
    repository: createSupabaseFollowRoomRepository(client),
  }
}

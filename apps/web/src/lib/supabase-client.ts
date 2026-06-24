import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  createWilayahSupabaseClient,
  readSupabaseClientConfig,
} from '@wilayah/data/supabase'

export type BrowserSupabaseClientSetupResult =
  | {
      ok: true
      client: SupabaseClient
    }
  | {
      ok: false
      errors: readonly string[]
    }

let cachedClient:
  | {
      cacheKey: string
      client: SupabaseClient
    }
  | undefined

export function getBrowserSupabaseClient(
  env: ImportMetaEnv,
): BrowserSupabaseClientSetupResult {
  const config = readSupabaseClientConfig(env)

  if (!config.ok) {
    return {
      ok: false,
      errors: config.errors,
    }
  }

  const cacheKey = `${config.config.url}:${config.config.publishableKey}`

  if (!cachedClient || cachedClient.cacheKey !== cacheKey) {
    cachedClient = {
      cacheKey,
      client: createWilayahSupabaseClient(createClient, config.config),
    }
  }

  return {
    ok: true,
    client: cachedClient.client,
  }
}

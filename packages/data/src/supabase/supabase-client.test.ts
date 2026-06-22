import { describe, expect, it } from 'vitest'

import {
  createWilayahSupabaseClient,
  type WilayahSupabaseClientCreator,
} from './supabase-client'
import { createWilayahSupabaseClientOptions } from './supabase-client-options'

describe('createWilayahSupabaseClient', () => {
  it('passes normalized config and Wilayah options to the injected Supabase client creator', () => {
    const createClient: WilayahSupabaseClientCreator<{ clientId: string }> = (
      url,
      publishableKey,
      options,
    ) => ({
      clientId: `${url}:${publishableKey}:${options.auth.storageKey}`,
    })

    expect(
      createWilayahSupabaseClient(createClient, {
        url: 'https://example.supabase.co',
        publishableKey: 'sb_publishable_example',
      }),
    ).toEqual({
      clientId:
        'https://example.supabase.co:sb_publishable_example:wilayah-presenter:supabase-auth',
    })
  })

  it('uses the Wilayah auth storage key and Node-safe auth defaults', () => {
    expect(createWilayahSupabaseClientOptions()).toEqual({
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
        storageKey: 'wilayah-presenter:supabase-auth',
      },
      global: {
        headers: {
          'X-Client-Info': 'wilayah-presenter-web',
        },
      },
    })
  })
})

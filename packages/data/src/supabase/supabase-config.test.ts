import { describe, expect, it } from 'vitest'

import {
  readSupabaseClientConfig,
  requireSupabaseClientConfig,
  SupabaseConfigurationError,
} from './supabase-config'

describe('readSupabaseClientConfig', () => {
  it('reports missing Supabase environment values', () => {
    const result = readSupabaseClientConfig({})

    expect(result).toEqual({
      ok: false,
      errors: [
        'Set VITE_SUPABASE_URL to the Supabase project URL.',
        'Set VITE_SUPABASE_PUBLISHABLE_KEY to the browser publishable key.',
      ],
    })
  })

  it('normalizes a REST API URL back to the project origin', () => {
    const result = readSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://example.supabase.co/rest/v1/',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
    })

    expect(result).toEqual({
      ok: true,
      config: {
        url: 'https://example.supabase.co',
        publishableKey: 'sb_publishable_example',
      },
    })
  })

  it('rejects legacy anon JWT-style keys', () => {
    const result = readSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJlegacyAnonKey',
    })

    expect(result).toEqual({
      ok: false,
      errors: ['Use a Supabase publishable key, not the legacy anon key name.'],
    })
  })

  it('throws a named configuration error when required config is invalid', () => {
    expect(() => requireSupabaseClientConfig({})).toThrow(SupabaseConfigurationError)
  })
})

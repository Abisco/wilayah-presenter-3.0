import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import { completeSupabaseAuthCallback } from './supabase-auth-repository'

describe('completeSupabaseAuthCallback', () => {
  it('exchanges PKCE code callbacks', async () => {
    const { client, exchangeCodeForSession, setSession } = createAuthClient()

    await completeSupabaseAuthCallback(
      client,
      'http://127.0.0.1:5173/auth/callback?code=abc123',
    )

    expect(exchangeCodeForSession).toHaveBeenCalledWith('abc123')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('sets implicit hash callback sessions', async () => {
    const { client, exchangeCodeForSession, setSession } = createAuthClient()

    await completeSupabaseAuthCallback(
      client,
      'http://127.0.0.1:5173/auth/callback#access_token=access-1&refresh_token=refresh-1&type=signup',
    )

    expect(setSession).toHaveBeenCalledWith({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
    })
    expect(exchangeCodeForSession).not.toHaveBeenCalled()
  })

  it('fails when the callback has no session details', async () => {
    const { client } = createAuthClient()

    await expect(
      completeSupabaseAuthCallback(client, 'http://127.0.0.1:5173/auth/callback'),
    ).rejects.toThrow('The sign-in link did not include a session.')
  })
})

function createAuthClient() {
  const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null })
  const setSession = vi.fn().mockResolvedValue({ error: null })

  return {
    client: {
      auth: {
        exchangeCodeForSession,
        getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
        setSession,
      },
    } as unknown as SupabaseClient,
    exchangeCodeForSession,
    setSession,
  }
}

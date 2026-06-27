import type { SupabaseClient, Session } from '@supabase/supabase-js'
import type {
  CloudAuthRepository,
  CloudAuthSession,
  CloudAuthSubscription,
} from '@wilayah/data/browser'
import type { SupabaseConfigResult } from '@wilayah/data/supabase'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'
import {
  getCloudAuthCallbackNextPath,
  parseCloudAuthCallbackUrl,
} from './auth-callback-url'

export type CloudAuthSetupResult =
  | {
      ok: true
      repository: CloudAuthRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export type CloudAuthCallbackResult =
  | {
      ok: true
      message: string
    }
  | {
      ok: false
      message: string
    }

export function createBrowserCloudAuthRepository(
  env: ImportMetaEnv,
): CloudAuthSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseAuthRepository(setup.client),
  }
}

export async function completeBrowserCloudAuthCallback(
  env: ImportMetaEnv,
  href = getCurrentHref(),
): Promise<CloudAuthCallbackResult> {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      message: setup.errors.join(' '),
    }
  }

  try {
    await completeSupabaseAuthCallback(setup.client, href)

    return {
      ok: true,
      message: 'Signed in. Returning to presenter.',
    }
  } catch (error) {
    return {
      ok: false,
      message: getAuthErrorMessage(error),
    }
  }
}

export async function completeSupabaseAuthCallback(
  client: SupabaseClient,
  href: string,
): Promise<void> {
  const callback = parseCloudAuthCallbackUrl(href)

  if (callback.type === 'pkce') {
    const { error } = await client.auth.exchangeCodeForSession(callback.code)

    if (error) {
      throw error
    }

    return
  }

  if (callback.type === 'implicit') {
    const { error } = await client.auth.setSession({
      access_token: callback.accessToken,
      refresh_token: callback.refreshToken,
    })

    if (error) {
      throw error
    }

    return
  }

  const { data, error } = await client.auth.getSession()

  if (error) {
    throw error
  }

  if (!data.session) {
    throw new Error('The sign-in link did not include a session.')
  }
}

export function createSupabaseAuthRepository(
  client: SupabaseClient,
): CloudAuthRepository {
  return {
    async getSession() {
      const { data, error } = await client.auth.getSession()

      if (error) {
        throw error
      }

      return mapSupabaseSession(data.session)
    },
    async sendMagicLink(input) {
      const credentials = {
        email: input.email,
        ...(input.redirectTo ? { options: { emailRedirectTo: input.redirectTo } } : {}),
      }
      const { error } = await client.auth.signInWithOtp(credentials)

      if (error) {
        throw error
      }
    },
    async signOut() {
      const { error } = await client.auth.signOut()

      if (error) {
        throw error
      }
    },
    onSessionChange(listener): CloudAuthSubscription {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        listener(mapSupabaseSession(session))
      })

      return {
        unsubscribe() {
          data.subscription.unsubscribe()
        },
      }
    },
  }
}

export function getCloudAuthRedirectUrl(
  nextPath = getCurrentPathForAuthRedirect(),
): string | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  const url = new URL('/auth/callback', window.location.origin)

  if (nextPath) {
    url.searchParams.set('next', nextPath)
  }

  return url.toString()
}

export function mapSupabaseConfigResult(result: SupabaseConfigResult): readonly string[] {
  return result.ok ? [] : result.errors
}

function mapSupabaseSession(session: Session | null): CloudAuthSession | null {
  if (!session) {
    return null
  }

  return {
    accessToken: session.access_token,
    user: {
      id: session.user.id,
      ...(session.user.email ? { email: session.user.email } : {}),
    },
    ...(session.expires_at ? { expiresAt: session.expires_at } : {}),
  }
}

function getCurrentHref(): string {
  if (typeof window === 'undefined') {
    throw new Error('A browser URL is required to complete sign-in.')
  }

  return window.location.href
}

function getCurrentPathForAuthRedirect(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  const path = `${window.location.pathname}${window.location.search}`

  if (path === '/' || path.startsWith('/auth/callback')) {
    return undefined
  }

  return (
    getCloudAuthCallbackNextPath(
      `${window.location.origin}/auth/callback?next=${encodeURIComponent(path)}`,
    ) ?? undefined
  )
}

function getAuthErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to complete sign-in.'
}

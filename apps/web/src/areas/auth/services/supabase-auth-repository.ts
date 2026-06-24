import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient, Session } from '@supabase/supabase-js'
import { createWilayahSupabaseClient, readSupabaseClientConfig } from '@wilayah/data'
import type {
  CloudAuthRepository,
  CloudAuthSession,
  CloudAuthSubscription,
  SupabaseConfigResult,
} from '@wilayah/data'

export type CloudAuthSetupResult =
  | {
      ok: true
      repository: CloudAuthRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export function createBrowserCloudAuthRepository(
  env: ImportMetaEnv,
): CloudAuthSetupResult {
  const config = readSupabaseClientConfig(env)

  if (!config.ok) {
    return {
      ok: false,
      errors: config.errors,
    }
  }

  return {
    ok: true,
    repository: createSupabaseAuthRepository(
      createWilayahSupabaseClient(createClient, config.config),
    ),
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
        ...(input.redirectTo
          ? { options: { emailRedirectTo: input.redirectTo } }
          : {}),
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

export function getCloudAuthRedirectUrl(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  return `${window.location.origin}/auth/callback`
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

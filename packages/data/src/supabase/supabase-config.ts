export interface SupabaseEnvironment {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export interface SupabaseClientConfig {
  url: string
  publishableKey: string
}

export type SupabaseConfigResult =
  | {
      ok: true
      config: SupabaseClientConfig
    }
  | {
      ok: false
      errors: readonly string[]
    }

export class SupabaseConfigurationError extends Error {
  constructor(errors: readonly string[]) {
    super(errors.join(' '))
    this.name = 'SupabaseConfigurationError'
  }
}

export function readSupabaseClientConfig(env: SupabaseEnvironment): SupabaseConfigResult {
  const errors: string[] = []
  const normalizedUrl = normalizeSupabaseUrl(env.VITE_SUPABASE_URL)
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

  if (!normalizedUrl) {
    errors.push('Set VITE_SUPABASE_URL to the Supabase project URL.')
  }

  if (!publishableKey) {
    errors.push('Set VITE_SUPABASE_PUBLISHABLE_KEY to the browser publishable key.')
  } else if (!publishableKey.startsWith('sb_publishable_')) {
    errors.push('Use a Supabase publishable key, not the legacy anon key name.')
  }

  if (errors.length > 0 || normalizedUrl === null || !publishableKey) {
    return {
      ok: false,
      errors,
    }
  }

  return {
    ok: true,
    config: {
      url: normalizedUrl,
      publishableKey,
    },
  }
}

export function requireSupabaseClientConfig(
  env: SupabaseEnvironment,
): SupabaseClientConfig {
  const result = readSupabaseClientConfig(env)

  if (!result.ok) {
    throw new SupabaseConfigurationError(result.errors)
  }

  return result.config
}

function normalizeSupabaseUrl(input: string | undefined): string | null {
  const rawUrl = input?.trim()

  if (!rawUrl) {
    return null
  }

  const match = /^(https?):\/\/([^/\s]+)(?:\/.*)?$/i.exec(rawUrl)

  if (!match) {
    return null
  }

  const protocol = match[1]?.toLowerCase()
  const hostname = match[2]?.toLowerCase()
  const isAllowedProtocol = protocol === 'https' || protocol === 'http'
  const isSupabaseHost =
    hostname?.endsWith('.supabase.co') ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1'

  if (!protocol || !hostname || !isAllowedProtocol || !isSupabaseHost) {
    return null
  }

  return `${protocol}://${hostname}`
}

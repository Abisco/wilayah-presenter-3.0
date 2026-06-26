import { errorResponse } from './background-assets'

export interface PlatformAdminAuthEnv {
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_URL?: string
}

export async function requirePlatformAdmin(input: {
  env: PlatformAdminAuthEnv
  request: Request
}): Promise<Response | null> {
  const token = readBearerToken(input.request)

  if (!token) {
    return errorResponse('Sign in before uploading processed background variants.', 401)
  }

  const supabaseUrl = normalizeSupabaseUrl(input.env.VITE_SUPABASE_URL)
  const publishableKey = input.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!supabaseUrl || !publishableKey) {
    return errorResponse('Supabase auth is not configured for background uploads.', 500)
  }

  const userId = await readSupabaseUserId({ publishableKey, supabaseUrl, token })

  if (!userId) {
    return errorResponse('Sign in before uploading processed background variants.', 401)
  }

  const hasGrant = await readPlatformAdminGrant({
    publishableKey,
    supabaseUrl,
    token,
    userId,
  })

  if (!hasGrant) {
    return errorResponse('Platform admin access is required for background uploads.', 403)
  }

  return null
}

async function readSupabaseUserId(input: {
  publishableKey: string
  supabaseUrl: string
  token: string
}): Promise<string | null> {
  const response = await fetch(`${input.supabaseUrl}/auth/v1/user`, {
    headers: createSupabaseHeaders(input),
  })

  if (!response.ok) {
    return null
  }

  const body: unknown = await response.json()

  return isRecord(body) && typeof body.id === 'string' && body.id ? body.id : null
}

async function readPlatformAdminGrant(input: {
  publishableKey: string
  supabaseUrl: string
  token: string
  userId: string
}): Promise<boolean> {
  const url = new URL(`${input.supabaseUrl}/rest/v1/platform_admin_grants`)

  url.searchParams.set('select', 'user_id,revoked_at')
  url.searchParams.set('user_id', `eq.${input.userId}`)
  url.searchParams.set('revoked_at', 'is.null')

  const response = await fetch(url, {
    headers: createSupabaseHeaders(input),
  })

  if (!response.ok) {
    return false
  }

  const body: unknown = await response.json()

  return Array.isArray(body) && body.length > 0
}

function createSupabaseHeaders(input: {
  publishableKey: string
  token: string
}): HeadersInit {
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${input.token}`,
    apikey: input.publishableKey,
  }
}

function readBearerToken(request: Request): string {
  const authorization = request.headers.get('Authorization') ?? ''
  const match = /^Bearer\s+(.+)$/i.exec(authorization)

  return match?.[1]?.trim() ?? ''
}

function normalizeSupabaseUrl(input: string | undefined): string | null {
  const value = input?.trim().replace(/\/+$/, '')

  if (!value) {
    return null
  }

  try {
    const url = new URL(value)
    const isAllowedProtocol = url.protocol === 'https:' || url.protocol === 'http:'
    const isAllowedHost =
      url.hostname.endsWith('.supabase.co') ||
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1'

    return isAllowedProtocol && isAllowedHost ? url.origin : null
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

import { errorResponse, jsonResponse } from './background-assets'

const resendEmailEndpoint = 'https://api.resend.com/emails'
const defaultFromAddress = 'Wilayah Presenter <noreply@mail.wilayahpresenter.com>'

export interface WorkspaceInvitationNotificationEnv {
  RESEND_API_KEY?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_URL?: string
  WORKSPACE_INVITATION_FROM?: string
}

export interface WorkspaceInvitationNotificationPayload {
  email: string
  expiresAt: string
  invitationId: string
  inviteUrl: string
  role: 'workspace_admin' | 'workspace_editor' | 'workspace_viewer'
  workspaceId: string
  workspaceName: string
}

type WorkspaceInvitationFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

export async function handleWorkspaceInvitationNotification(
  request: Request,
  env: WorkspaceInvitationNotificationEnv,
  fetchImpl: WorkspaceInvitationFetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405)
  }

  const config = readEmailConfig(env)

  if (!config.ok) {
    return errorResponse(config.error, 503)
  }

  const payloadResult = await parseJsonRequest(request)

  if (!payloadResult.ok) {
    return errorResponse(payloadResult.error, 400)
  }

  const validation = validateWorkspaceInvitationPayload(payloadResult.value)

  if (!validation.ok) {
    return errorResponse(validation.error, 400)
  }

  const authResult = await requireWorkspaceAdmin({
    env,
    fetchImpl,
    request,
    workspaceId: validation.payload.workspaceId,
  })

  if (authResult) {
    return authResult
  }

  const email = buildWorkspaceInvitationEmail({
    from: config.from,
    payload: validation.payload,
  })
  const response = await fetchImpl(resendEmailEndpoint, {
    body: JSON.stringify(email),
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    method: 'POST',
  })

  if (!response.ok) {
    return errorResponse('Resend invitation delivery failed.', 502)
  }

  return jsonResponse({ ok: true }, { status: 202 })
}

export function buildWorkspaceInvitationEmail({
  from,
  payload,
}: {
  from: string
  payload: WorkspaceInvitationNotificationPayload
}): Record<string, unknown> {
  return {
    from,
    headers: {
      'X-Wilayah-Workspace-Invitation-Id': payload.invitationId,
    },
    html: buildWorkspaceInvitationEmailHtml(payload),
    subject: `You're invited to ${payload.workspaceName} on Wilayah Presenter`,
    text: buildWorkspaceInvitationEmailText(payload),
    to: [payload.email],
  }
}

async function requireWorkspaceAdmin(input: {
  env: WorkspaceInvitationNotificationEnv
  fetchImpl: WorkspaceInvitationFetch
  request: Request
  workspaceId: string
}): Promise<Response | null> {
  const token = readBearerToken(input.request)

  if (!token) {
    return errorResponse('Sign in before sending workspace invitations.', 401)
  }

  const supabaseUrl = normalizeSupabaseUrl(input.env.VITE_SUPABASE_URL)
  const publishableKey = input.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!supabaseUrl || !publishableKey) {
    return errorResponse(
      'Supabase auth is not configured for workspace invitations.',
      500,
    )
  }

  const userId = await readSupabaseUserId({
    fetchImpl: input.fetchImpl,
    publishableKey,
    supabaseUrl,
    token,
  })

  if (!userId) {
    return errorResponse('Sign in before sending workspace invitations.', 401)
  }

  const hasWorkspaceAdminRole = await readWorkspaceAdminMembership({
    fetchImpl: input.fetchImpl,
    publishableKey,
    supabaseUrl,
    token,
    userId,
    workspaceId: input.workspaceId,
  })

  return hasWorkspaceAdminRole
    ? null
    : errorResponse('Workspace admin access is required for invitations.', 403)
}

async function readSupabaseUserId(input: {
  fetchImpl: WorkspaceInvitationFetch
  publishableKey: string
  supabaseUrl: string
  token: string
}): Promise<string | null> {
  const response = await input.fetchImpl(`${input.supabaseUrl}/auth/v1/user`, {
    headers: createSupabaseHeaders(input),
  })

  if (!response.ok) {
    return null
  }

  const body: unknown = await response.json()

  return isRecord(body) && typeof body.id === 'string' && body.id ? body.id : null
}

async function readWorkspaceAdminMembership(input: {
  fetchImpl: WorkspaceInvitationFetch
  publishableKey: string
  supabaseUrl: string
  token: string
  userId: string
  workspaceId: string
}): Promise<boolean> {
  const url = new URL(`${input.supabaseUrl}/rest/v1/workspace_memberships`)

  url.searchParams.set('select', 'workspace_id,user_id,role,status')
  url.searchParams.set('workspace_id', `eq.${input.workspaceId}`)
  url.searchParams.set('user_id', `eq.${input.userId}`)
  url.searchParams.set('role', 'eq.workspace_admin')
  url.searchParams.set('status', 'eq.active')

  const response = await input.fetchImpl(url, {
    headers: createSupabaseHeaders(input),
  })

  if (!response.ok) {
    return false
  }

  const body: unknown = await response.json()

  return Array.isArray(body) && body.length > 0
}

function readEmailConfig(env: WorkspaceInvitationNotificationEnv):
  | {
      ok: true
      apiKey: string
      from: string
    }
  | { ok: false; error: string } {
  const apiKey = env.RESEND_API_KEY?.trim()
  const from = env.WORKSPACE_INVITATION_FROM?.trim() || defaultFromAddress

  if (!apiKey) {
    return { ok: false, error: 'Workspace invitation email is missing RESEND_API_KEY.' }
  }

  return {
    ok: true,
    apiKey,
    from,
  }
}

async function parseJsonRequest(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await request.json() }
  } catch {
    return { ok: false, error: 'Workspace invitation payload must be JSON.' }
  }
}

function validateWorkspaceInvitationPayload(
  value: unknown,
):
  | { ok: true; payload: WorkspaceInvitationNotificationPayload }
  | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: 'Workspace invitation payload is invalid.' }
  }

  if (
    typeof value.invitationId !== 'string' ||
    typeof value.workspaceId !== 'string' ||
    typeof value.workspaceName !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.inviteUrl !== 'string' ||
    typeof value.expiresAt !== 'string' ||
    !isWorkspaceRole(value.role)
  ) {
    return { ok: false, error: 'Workspace invitation payload is invalid.' }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) {
    return { ok: false, error: 'Workspace invitation email is invalid.' }
  }

  if (!isSafeInviteUrl(value.inviteUrl)) {
    return { ok: false, error: 'Workspace invitation link is invalid.' }
  }

  return {
    ok: true,
    payload: {
      email: value.email,
      expiresAt: value.expiresAt,
      invitationId: value.invitationId,
      inviteUrl: value.inviteUrl,
      role: value.role,
      workspaceId: value.workspaceId,
      workspaceName: value.workspaceName.slice(0, 160),
    },
  }
}

function buildWorkspaceInvitationEmailHtml(
  payload: WorkspaceInvitationNotificationPayload,
): string {
  return [
    '<main>',
    `<p>You have been invited to help manage <strong>${escapeHtml(
      payload.workspaceName,
    )}</strong> in Wilayah Presenter.</p>`,
    `<p>Role: <strong>${escapeHtml(formatRole(payload.role))}</strong></p>`,
    `<p><a href="${escapeHtml(payload.inviteUrl)}">Accept workspace invitation</a></p>`,
    `<p>This invitation expires ${escapeHtml(payload.expiresAt)}.</p>`,
    '</main>',
  ].join('')
}

function buildWorkspaceInvitationEmailText(
  payload: WorkspaceInvitationNotificationPayload,
): string {
  return [
    `You have been invited to help manage ${payload.workspaceName} in Wilayah Presenter.`,
    `Role: ${formatRole(payload.role)}`,
    `Accept invitation: ${payload.inviteUrl}`,
    `This invitation expires ${payload.expiresAt}.`,
  ].join('\n\n')
}

function formatRole(role: WorkspaceInvitationNotificationPayload['role']): string {
  switch (role) {
    case 'workspace_admin':
      return 'Admin'
    case 'workspace_editor':
      return 'Editor'
    case 'workspace_viewer':
      return 'Viewer'
  }
}

function isWorkspaceRole(
  value: unknown,
): value is WorkspaceInvitationNotificationPayload['role'] {
  return (
    value === 'workspace_admin' ||
    value === 'workspace_editor' ||
    value === 'workspace_viewer'
  )
}

function isSafeInviteUrl(value: string): boolean {
  try {
    const url = new URL(value)

    return (
      (url.protocol === 'https:' || url.hostname === 'localhost') &&
      url.pathname === '/workspaces/invite' &&
      Boolean(url.searchParams.get('token'))
    )
  } catch {
    return false
  }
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

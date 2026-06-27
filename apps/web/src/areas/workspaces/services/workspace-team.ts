import type { CloudWorkspaceAccessSnapshot } from '@wilayah/data/browser'
import {
  canManageWorkspaceMembers,
  createWorkspaceAccessContext,
  type WorkspaceMembership,
  type WorkspaceRole,
} from '@wilayah/domain'

export const workspaceInvitationRoleOptions = [
  'workspace_editor',
  'workspace_viewer',
  'workspace_admin',
] as const satisfies readonly WorkspaceRole[]

export interface WorkspaceInvitationFormState {
  email: string
  role: WorkspaceRole
}

export interface WorkspaceInvitationToken {
  token: string
  tokenHash: string
}

export function createWorkspaceInvitationFormState(): WorkspaceInvitationFormState {
  return {
    email: '',
    role: 'workspace_editor',
  }
}

export function canSnapshotManageWorkspaceMembers(
  snapshot: CloudWorkspaceAccessSnapshot,
  workspaceId: string,
): boolean {
  return canManageWorkspaceMembers(
    createWorkspaceAccessContext({
      grants: snapshot.platformAdmin
        ? [
            {
              role: 'platform_super_admin',
              scope: 'platform',
            },
          ]
        : [],
      memberships: snapshot.memberships,
      userId: snapshot.userId,
    }),
    workspaceId,
  )
}

export function getWorkspaceMembershipsForWorkspace(
  memberships: readonly WorkspaceMembership[],
  workspaceId: string,
): readonly WorkspaceMembership[] {
  return memberships.filter((membership) => membership.workspaceId === workspaceId)
}

export function normalizeWorkspaceInvitationEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isWorkspaceInvitationFormReady(
  form: WorkspaceInvitationFormState,
): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeWorkspaceInvitationEmail(form.email))
}

export function createWorkspaceInvitationExpiresAt(
  now = new Date(),
  ttlDays = 14,
): string {
  const expiresAt = new Date(now)
  expiresAt.setDate(expiresAt.getDate() + ttlDays)

  return expiresAt.toISOString()
}

export async function createWorkspaceInvitationToken(): Promise<WorkspaceInvitationToken> {
  const token = `wp_invite_${randomHex(32)}`
  const tokenHash = await sha256Hex(token)

  return { token, tokenHash }
}

export function createWorkspaceInvitationAcceptUrl({
  origin,
  token,
}: {
  origin: string
  token: string
}): string {
  const url = new URL('/workspaces/invite', origin)
  url.searchParams.set('token', token)

  return url.toString()
}

export function formatWorkspaceRole(role: WorkspaceRole): string {
  switch (role) {
    case 'workspace_admin':
      return 'Admin'
    case 'workspace_editor':
      return 'Editor'
    case 'workspace_viewer':
      return 'Viewer'
  }
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount)
  globalThis.crypto.getRandomValues(bytes)

  return bytesToHex(bytes)
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  )

  return bytesToHex(new Uint8Array(digest))
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

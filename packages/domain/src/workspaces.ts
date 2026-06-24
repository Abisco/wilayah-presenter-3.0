import type { UserGrant, WorkspaceRole } from './index'

export const workspaceApprovalStatuses = [
  'requested',
  'approved',
  'rejected',
  'suspended',
  'archived',
] as const

export type WorkspaceApprovalStatus = (typeof workspaceApprovalStatuses)[number]

export const workspaceMembershipStatuses = [
  'invited',
  'active',
  'suspended',
  'removed',
] as const

export type WorkspaceMembershipStatus = (typeof workspaceMembershipStatuses)[number]

export interface WorkspaceSummary {
  id: string
  name: string
  slug: string
  approvalStatus: WorkspaceApprovalStatus
  createdAt: string
  updatedAt: string
  locationLabel?: string
}

export interface WorkspaceMembership {
  workspaceId: string
  userId: string
  role: WorkspaceRole
  status: WorkspaceMembershipStatus
  invitedByUserId?: string
  createdAt?: string
  updatedAt?: string
}

export interface WorkspaceAccessContext {
  memberships: readonly WorkspaceMembership[]
  platformAdmin: boolean
  userId: string | null
}

const workspaceRoleRank: Record<WorkspaceRole, number> = {
  workspace_viewer: 1,
  workspace_editor: 2,
  workspace_admin: 3,
}

export function createWorkspaceAccessContext({
  grants,
  memberships,
  userId,
}: {
  grants: readonly UserGrant[]
  memberships: readonly WorkspaceMembership[]
  userId: string | null
}): WorkspaceAccessContext {
  return {
    userId,
    platformAdmin: grants.some((grant) => grant.scope === 'platform'),
    memberships: memberships.filter((membership) => membership.status === 'active'),
  }
}

export function getActiveWorkspaceRole(
  context: WorkspaceAccessContext,
  workspaceId: string,
): WorkspaceRole | null {
  if (context.platformAdmin) {
    return 'workspace_admin'
  }

  const roles = context.memberships
    .filter((membership) => membership.workspaceId === workspaceId)
    .map((membership) => membership.role)
    .sort((left, right) => workspaceRoleRank[right] - workspaceRoleRank[left])

  return roles[0] ?? null
}

export function canViewWorkspace(
  context: WorkspaceAccessContext,
  workspaceId: string,
): boolean {
  return getActiveWorkspaceRole(context, workspaceId) !== null
}

export function canPrepareWorkspaceContent(
  context: WorkspaceAccessContext,
  workspaceId: string,
): boolean {
  const role = getActiveWorkspaceRole(context, workspaceId)

  return role === 'workspace_admin' || role === 'workspace_editor'
}

export function canManageWorkspaceMembers(
  context: WorkspaceAccessContext,
  workspaceId: string,
): boolean {
  return getActiveWorkspaceRole(context, workspaceId) === 'workspace_admin'
}

export function canApproveWorkspaceRequests(context: WorkspaceAccessContext): boolean {
  return context.platformAdmin
}

export function isApprovedWorkspace(workspace: WorkspaceSummary): boolean {
  return workspace.approvalStatus === 'approved'
}

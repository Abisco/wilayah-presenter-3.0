import type { WorkspaceSummary } from '@wilayah/domain'

export const workspaceSelectionStorageKey = 'wilayah.workspace.selectedWorkspaceId.v1'

export function selectWorkspaceId(
  workspaces: readonly WorkspaceSummary[],
  storedWorkspaceId: string,
): string {
  if (
    storedWorkspaceId &&
    workspaces.some(
      (workspace) =>
        workspace.id === storedWorkspaceId && workspace.approvalStatus === 'approved',
    )
  ) {
    return storedWorkspaceId
  }

  return workspaces.find((workspace) => workspace.approvalStatus === 'approved')?.id ?? ''
}

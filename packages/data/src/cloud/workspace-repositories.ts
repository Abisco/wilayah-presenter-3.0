import type {
  AuditEvent,
  AuditEventKind,
  OutputLookKind,
  Program,
  ProgramEntryContentRef,
  ProgramSection,
  ProgramSectionEntry,
  ProgramSectionKind,
  ProgramStatus,
  WorkspaceApprovalStatus,
  WorkspaceMembership,
  WorkspaceMembershipStatus,
  WorkspaceRole,
  WorkspaceSummary,
} from '@wilayah/domain'

export interface CloudWorkspaceAccessSnapshot {
  userId: string
  platformAdmin: boolean
  memberships: readonly WorkspaceMembership[]
  workspaces: readonly WorkspaceSummary[]
}

export interface CloudWorkspaceAccessRequest {
  id: string
  requesterUserId: string
  requestedWorkspaceName: string
  status: CloudWorkspaceAccessRequestStatus
  createdAt: string
  updatedAt: string
  contact?: string
  message?: string
  reviewedByUserId?: string
  reviewNote?: string
  workspaceId?: string
}

export type CloudWorkspaceAccessRequestStatus =
  | 'new'
  | 'approved'
  | 'rejected'
  | 'archived'

export interface CloudWorkspaceAccessRequestInput {
  requesterUserId: string
  requestedWorkspaceName: string
  contact?: string
  message?: string
  id?: string
  workspaceId?: string
}

export interface CloudWorkspaceAccessRequestUpdateInput {
  id: string
  status: Exclude<CloudWorkspaceAccessRequestStatus, 'new'>
  reviewedByUserId: string
  reviewNote?: string
  workspaceId?: string
}

export interface CloudWorkspaceAccessRequestApprovalInput {
  id: string
  locationLabel?: string
  reviewNote?: string
  workspaceSlug: string
}

export interface CloudWorkspaceAccessRequestRejectionInput {
  id: string
  reviewNote?: string
}

export interface CloudWorkspaceCreateInput {
  name: string
  slug: string
  approvalStatus: WorkspaceApprovalStatus
  approvedByUserId?: string
  approvalNote?: string
  id?: string
  locationLabel?: string
  requestedByUserId?: string
}

export interface CloudWorkspaceMembershipSaveInput {
  workspaceId: string
  userId: string
  role: WorkspaceRole
  status: WorkspaceMembershipStatus
  id?: string
  invitedByUserId?: string
}

export interface CloudWorkspaceInvitation {
  id: string
  workspaceId: string
  email: string
  role: WorkspaceRole
  status: CloudWorkspaceInvitationStatus
  invitedByUserId: string
  expiresAt: string
  createdAt: string
  updatedAt: string
}

export type CloudWorkspaceInvitationStatus =
  | 'pending'
  | 'accepted'
  | 'revoked'
  | 'expired'

export interface CloudWorkspaceInvitationInput {
  workspaceId: string
  email: string
  role: WorkspaceRole
  tokenHash: string
  invitedByUserId: string
  expiresAt: string
  id?: string
}

export interface CloudWorkspaceInvitationAcceptInput {
  token: string
}

export interface CloudWorkspaceAccessRequestListInput {
  limit?: number
  status?: CloudWorkspaceAccessRequestStatus | 'all'
}

export interface CloudWorkspaceRepository {
  getAccessSnapshot(userId: string): Promise<CloudWorkspaceAccessSnapshot>
  requestWorkspace(
    input: CloudWorkspaceAccessRequestInput,
  ): Promise<CloudWorkspaceAccessRequest>
  listWorkspaceAccessRequests(
    input?: CloudWorkspaceAccessRequestListInput,
  ): Promise<readonly CloudWorkspaceAccessRequest[]>
  updateWorkspaceAccessRequest(
    input: CloudWorkspaceAccessRequestUpdateInput,
  ): Promise<CloudWorkspaceAccessRequest>
  approveWorkspaceAccessRequest(
    input: CloudWorkspaceAccessRequestApprovalInput,
  ): Promise<CloudWorkspaceAccessRequest>
  rejectWorkspaceAccessRequest(
    input: CloudWorkspaceAccessRequestRejectionInput,
  ): Promise<CloudWorkspaceAccessRequest>
  createWorkspace(input: CloudWorkspaceCreateInput): Promise<WorkspaceSummary>
  listMemberships(workspaceId: string): Promise<readonly WorkspaceMembership[]>
  saveMembership(input: CloudWorkspaceMembershipSaveInput): Promise<WorkspaceMembership>
  listInvitations(workspaceId: string): Promise<readonly CloudWorkspaceInvitation[]>
  createInvitation(
    input: CloudWorkspaceInvitationInput,
  ): Promise<CloudWorkspaceInvitation>
  acceptInvitation(
    input: CloudWorkspaceInvitationAcceptInput,
  ): Promise<WorkspaceMembership>
}

export interface CloudProgramCreateInput {
  workspaceId: string
  title: string
  createdByUserId: string
  dateLabel?: string
  id?: string
  status?: ProgramStatus
}

export interface CloudProgramSectionSaveInput {
  programId: string
  kind: ProgramSectionKind
  title: string
  sortKey: string
  id?: string
}

export interface CloudProgramSectionEntrySaveInput {
  sectionId: string
  title: string
  content: ProgramEntryContentRef
  sortKey: string
  id?: string
  note?: string
  outputLookOverride?: OutputLookKind
}

export interface CloudProgramRepository {
  listPrograms(workspaceId: string): Promise<readonly Program[]>
  createProgram(input: CloudProgramCreateInput): Promise<Program>
  listProgramSections(programId: string): Promise<readonly ProgramSection[]>
  saveProgramSection(input: CloudProgramSectionSaveInput): Promise<ProgramSection>
  listProgramSectionEntries(sectionId: string): Promise<readonly ProgramSectionEntry[]>
  saveProgramSectionEntry(
    input: CloudProgramSectionEntrySaveInput,
  ): Promise<ProgramSectionEntry>
}

export interface CloudAuditEventListInput {
  kind?: AuditEventKind | 'all'
  limit?: number
  workspaceId?: string
}

export interface CloudAuditEventRepository {
  listEvents(input?: CloudAuditEventListInput): Promise<readonly AuditEvent[]>
  recordEvent(event: AuditEvent): Promise<AuditEvent>
}

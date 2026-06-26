import type {
  CloudAuditEventRepository,
  CloudProgramCreateInput,
  CloudProgramRepository,
  CloudProgramSectionEntrySaveInput,
  CloudProgramSectionSaveInput,
  CloudWorkspaceAccessRequest,
  CloudWorkspaceAccessRequestApprovalInput,
  CloudWorkspaceAccessRequestInput,
  CloudWorkspaceAccessRequestRejectionInput,
  CloudWorkspaceAccessRequestUpdateInput,
  CloudWorkspaceAccessSnapshot,
  CloudWorkspaceCreateInput,
  CloudWorkspaceInvitationAcceptInput,
  CloudWorkspaceInvitation,
  CloudWorkspaceInvitationInput,
  CloudWorkspaceMembershipSaveInput,
  CloudWorkspaceRepository,
} from '@wilayah/data/browser'
import type {
  AuditEvent,
  AuditEventKind,
  AuditEventTarget,
  Program,
  ProgramEntryContentRef,
  ProgramSection,
  ProgramSectionEntry,
  ProgramSectionKind,
  ProgramStatus,
  UserGrant,
  WorkspaceApprovalStatus,
  WorkspaceMembership,
  WorkspaceMembershipStatus,
  WorkspaceRole,
  WorkspaceSummary,
} from '@wilayah/domain'

import { getBrowserSupabaseClient } from '../../../lib/supabase-client'

export type CloudWorkspaceRepositoriesSetupResult =
  | {
      ok: true
      auditEventRepository: CloudAuditEventRepository
      programRepository: CloudProgramRepository
      workspaceRepository: CloudWorkspaceRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

type Phase7TableName =
  | 'platform_admin_grants'
  | 'workspaces'
  | 'workspace_access_requests'
  | 'workspace_invitations'
  | 'workspace_memberships'
  | 'programs'
  | 'program_sections'
  | 'program_section_entries'
  | 'audit_events'

interface SupabaseQueryResult {
  data: unknown
  error: Error | null
}

interface SupabaseSingleResult {
  data: unknown
  error: Error | null
}

interface SupabaseQuery extends PromiseLike<SupabaseQueryResult> {
  eq(column: string, value: string): SupabaseQuery
  in(column: string, values: readonly string[]): SupabaseQuery
  limit(count: number): SupabaseQuery
  order(column: string, options: { ascending: boolean }): SupabaseQuery
}

interface SupabaseSingleQuery {
  single(): Promise<SupabaseSingleResult>
}

interface SupabaseMutation {
  select(columns: string): SupabaseSingleQuery
}

interface SupabaseUpdateMutation {
  eq(column: string, value: string): SupabaseUpdateMutation
  select(columns: string): SupabaseSingleQuery
}

interface SupabaseTable {
  insert(row: Record<string, unknown>): SupabaseMutation
  select(columns: string): SupabaseQuery
  update(row: Record<string, unknown>): SupabaseUpdateMutation
  upsert(
    row: Record<string, unknown>,
    options?: { onConflict?: string },
  ): SupabaseMutation
}

interface SupabasePhase7Client {
  from(table: Phase7TableName): SupabaseTable
  rpc(
    fn:
      | 'accept_workspace_invitation'
      | 'approve_workspace_access_request'
      | 'reject_workspace_access_request',
    args: Record<string, unknown>,
  ): SupabaseSingleQuery
}

export interface PlatformAdminGrantRow {
  user_id: string
  revoked_at: string | null
}

export interface WorkspaceRow {
  id: string
  name: string
  slug: string
  approval_status: string
  created_at: string
  updated_at: string
  location_label?: string | null
}

export interface WorkspaceAccessRequestRow {
  id: string
  requester_user_id: string
  requested_workspace_name: string
  status: string
  created_at: string
  updated_at: string
  contact?: string | null
  message?: string | null
  reviewed_by_user_id?: string | null
  review_note?: string | null
  workspace_id?: string | null
}

export interface WorkspaceMembershipRow {
  id?: string
  workspace_id: string
  user_id: string
  role: string
  status: string
  created_at?: string
  updated_at?: string
  invited_by_user_id?: string | null
}

export interface WorkspaceInvitationRow {
  id: string
  workspace_id: string
  email: string
  role: string
  status: string
  invited_by_user_id: string
  expires_at: string
  created_at: string
  updated_at: string
}

export interface ProgramRow {
  id: string
  workspace_id: string
  title: string
  status: string
  created_by_user_id: string
  created_at: string
  updated_at: string
  date_label?: string | null
}

export interface ProgramSectionRow {
  id: string
  program_id: string
  kind: string
  title: string
  sort_key: string
}

export interface ProgramSectionEntryRow {
  id: string
  section_id: string
  title: string
  content_ref: unknown
  sort_key: string
  output_look_override?: string | null
  note?: string | null
}

export interface AuditEventRow {
  id: string
  actor_user_id: string
  kind: string
  target_type: string
  target_id: string
  created_at: string
  reason?: string | null
  before_data?: unknown
  after_data?: unknown
  workspace_id?: string | null
}

const workspaceColumns = [
  'id',
  'name',
  'slug',
  'approval_status',
  'location_label',
  'created_at',
  'updated_at',
].join(', ')

const workspaceAccessRequestColumns = [
  'id',
  'requester_user_id',
  'requested_workspace_name',
  'workspace_id',
  'contact',
  'message',
  'status',
  'reviewed_by_user_id',
  'review_note',
  'created_at',
  'updated_at',
].join(', ')

const membershipColumns = [
  'id',
  'workspace_id',
  'user_id',
  'role',
  'status',
  'invited_by_user_id',
  'created_at',
  'updated_at',
].join(', ')

const invitationColumns = [
  'id',
  'workspace_id',
  'email',
  'role',
  'status',
  'invited_by_user_id',
  'expires_at',
  'created_at',
  'updated_at',
].join(', ')

const programColumns = [
  'id',
  'workspace_id',
  'title',
  'status',
  'date_label',
  'created_by_user_id',
  'created_at',
  'updated_at',
].join(', ')

const programSectionColumns = ['id', 'program_id', 'kind', 'title', 'sort_key'].join(', ')

const programEntryColumns = [
  'id',
  'section_id',
  'title',
  'content_ref',
  'sort_key',
  'output_look_override',
  'note',
].join(', ')

const auditEventColumns = [
  'id',
  'actor_user_id',
  'workspace_id',
  'kind',
  'target_type',
  'target_id',
  'reason',
  'before_data',
  'after_data',
  'created_at',
].join(', ')

export function createBrowserCloudWorkspaceRepositories(
  env: ImportMetaEnv,
): CloudWorkspaceRepositoriesSetupResult {
  const setup = getBrowserSupabaseClient(env)

  if (!setup.ok) {
    return {
      ok: false,
      errors: setup.errors,
    }
  }

  const client = setup.client as unknown as SupabasePhase7Client

  return {
    ok: true,
    auditEventRepository: createSupabaseAuditEventRepository(client),
    programRepository: createSupabaseProgramRepository(client),
    workspaceRepository: createSupabaseWorkspaceRepository(client),
  }
}

export function createSupabaseWorkspaceRepository(
  client: SupabasePhase7Client,
): CloudWorkspaceRepository {
  return {
    async getAccessSnapshot(userId) {
      const [grantRows, membershipRows] = await Promise.all([
        selectRows<PlatformAdminGrantRow>(
          client
            .from('platform_admin_grants')
            .select('user_id, revoked_at')
            .eq('user_id', userId),
        ),
        selectRows<WorkspaceMembershipRow>(
          client
            .from('workspace_memberships')
            .select(membershipColumns)
            .eq('user_id', userId)
            .order('created_at', { ascending: true }),
        ),
      ])
      const memberships = membershipRows.map(workspaceMembershipRowToMembership)
      const workspaceIds = [
        ...new Set(memberships.map((membership) => membership.workspaceId)),
      ]
      const workspaces =
        workspaceIds.length === 0
          ? []
          : await selectRows<WorkspaceRow>(
              client.from('workspaces').select(workspaceColumns).in('id', workspaceIds),
            )

      return createWorkspaceAccessSnapshot({
        grantRows,
        memberships,
        userId,
        workspaceRows: workspaces,
      })
    },

    async requestWorkspace(input) {
      const row = await mutateOne<WorkspaceAccessRequestRow>(
        client
          .from('workspace_access_requests')
          .insert(workspaceAccessRequestInputToInsertRow(input))
          .select(workspaceAccessRequestColumns),
      )

      return workspaceAccessRequestRowToRequest(row)
    },

    async listWorkspaceAccessRequests(input = {}) {
      let request = client
        .from('workspace_access_requests')
        .select(workspaceAccessRequestColumns)
        .order('created_at', { ascending: false })
        .limit(input.limit ?? 50)

      if (input.status && input.status !== 'all') {
        request = request.eq('status', input.status)
      }

      return selectRows<WorkspaceAccessRequestRow>(request).then((rows) =>
        rows.map(workspaceAccessRequestRowToRequest),
      )
    },

    async updateWorkspaceAccessRequest(input) {
      const row = await mutateOne<WorkspaceAccessRequestRow>(
        client
          .from('workspace_access_requests')
          .update(workspaceAccessRequestUpdateInputToRow(input))
          .eq('id', input.id)
          .select(workspaceAccessRequestColumns),
      )

      return workspaceAccessRequestRowToRequest(row)
    },

    async approveWorkspaceAccessRequest(input) {
      const row = await mutateOne<WorkspaceAccessRequestRow>(
        client.rpc(
          'approve_workspace_access_request',
          workspaceAccessRequestApprovalInputToRpcArgs(input),
        ),
      )

      return workspaceAccessRequestRowToRequest(row)
    },

    async rejectWorkspaceAccessRequest(input) {
      const row = await mutateOne<WorkspaceAccessRequestRow>(
        client.rpc(
          'reject_workspace_access_request',
          workspaceAccessRequestRejectionInputToRpcArgs(input),
        ),
      )

      return workspaceAccessRequestRowToRequest(row)
    },

    async createWorkspace(input) {
      const row = await mutateOne<WorkspaceRow>(
        client
          .from('workspaces')
          .insert(workspaceCreateInputToInsertRow(input))
          .select(workspaceColumns),
      )

      return workspaceRowToSummary(row)
    },

    async listMemberships(workspaceId) {
      return selectRows<WorkspaceMembershipRow>(
        client
          .from('workspace_memberships')
          .select(membershipColumns)
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: true }),
      ).then((rows) => rows.map(workspaceMembershipRowToMembership))
    },

    async saveMembership(input) {
      const row = await mutateOne<WorkspaceMembershipRow>(
        client
          .from('workspace_memberships')
          .upsert(workspaceMembershipInputToUpsertRow(input), {
            onConflict: 'workspace_id,user_id',
          })
          .select(membershipColumns),
      )

      return workspaceMembershipRowToMembership(row)
    },

    async listInvitations(workspaceId) {
      return selectRows<WorkspaceInvitationRow>(
        client
          .from('workspace_invitations')
          .select(invitationColumns)
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false }),
      ).then((rows) => rows.map(workspaceInvitationRowToInvitation))
    },

    async createInvitation(input) {
      const row = await mutateOne<WorkspaceInvitationRow>(
        client
          .from('workspace_invitations')
          .insert(workspaceInvitationInputToInsertRow(input))
          .select(invitationColumns),
      )

      return workspaceInvitationRowToInvitation(row)
    },

    async acceptInvitation(input) {
      const row = await mutateOne<WorkspaceMembershipRow>(
        client.rpc(
          'accept_workspace_invitation',
          workspaceInvitationAcceptInputToRpcArgs(input),
        ),
      )

      return workspaceMembershipRowToMembership(row)
    },
  }
}

export function createSupabaseProgramRepository(
  client: SupabasePhase7Client,
): CloudProgramRepository {
  return {
    async listPrograms(workspaceId) {
      return selectRows<ProgramRow>(
        client
          .from('programs')
          .select(programColumns)
          .eq('workspace_id', workspaceId)
          .order('updated_at', { ascending: false }),
      ).then((rows) => rows.map(programRowToProgram))
    },

    async createProgram(input) {
      const row = await mutateOne<ProgramRow>(
        client
          .from('programs')
          .insert(programInputToInsertRow(input))
          .select(programColumns),
      )

      return programRowToProgram(row)
    },

    async listProgramSections(programId) {
      return selectRows<ProgramSectionRow>(
        client
          .from('program_sections')
          .select(programSectionColumns)
          .eq('program_id', programId)
          .order('sort_key', { ascending: true }),
      ).then((rows) => rows.map(programSectionRowToSection))
    },

    async saveProgramSection(input) {
      const row = await mutateOne<ProgramSectionRow>(
        client
          .from('program_sections')
          .upsert(programSectionInputToUpsertRow(input))
          .select(programSectionColumns),
      )

      return programSectionRowToSection(row)
    },

    async listProgramSectionEntries(sectionId) {
      return selectRows<ProgramSectionEntryRow>(
        client
          .from('program_section_entries')
          .select(programEntryColumns)
          .eq('section_id', sectionId)
          .order('sort_key', { ascending: true }),
      ).then((rows) => rows.map(programSectionEntryRowToEntry))
    },

    async saveProgramSectionEntry(input) {
      const row = await mutateOne<ProgramSectionEntryRow>(
        client
          .from('program_section_entries')
          .upsert(programSectionEntryInputToUpsertRow(input))
          .select(programEntryColumns),
      )

      return programSectionEntryRowToEntry(row)
    },
  }
}

export function createSupabaseAuditEventRepository(
  client: SupabasePhase7Client,
): CloudAuditEventRepository {
  return {
    async listEvents(input = {}) {
      let request = client
        .from('audit_events')
        .select(auditEventColumns)
        .order('created_at', { ascending: false })
        .limit(input.limit ?? 100)

      if (input.workspaceId) {
        request = request.eq('workspace_id', input.workspaceId)
      }

      if (input.kind && input.kind !== 'all') {
        request = request.eq('kind', input.kind)
      }

      return selectRows<AuditEventRow>(request).then((rows) =>
        rows.map(auditEventRowToAuditEvent),
      )
    },

    async recordEvent(event) {
      const row = await mutateOne<AuditEventRow>(
        client
          .from('audit_events')
          .insert(auditEventToInsertRow(event))
          .select(auditEventColumns),
      )

      return auditEventRowToAuditEvent(row)
    },
  }
}

export function createWorkspaceAccessSnapshot(input: {
  grantRows: readonly PlatformAdminGrantRow[]
  memberships: readonly WorkspaceMembership[]
  userId: string
  workspaceRows: readonly WorkspaceRow[]
}): CloudWorkspaceAccessSnapshot {
  return {
    userId: input.userId,
    platformAdmin: input.grantRows.some((row) => row.revoked_at === null),
    memberships: input.memberships,
    workspaces: input.workspaceRows.map(workspaceRowToSummary),
  }
}

export function workspaceRowToSummary(row: WorkspaceRow): WorkspaceSummary {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    approvalStatus: row.approval_status as WorkspaceApprovalStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.location_label ? { locationLabel: row.location_label } : {}),
  }
}

export function workspaceMembershipRowToMembership(
  row: WorkspaceMembershipRow,
): WorkspaceMembership {
  return {
    workspaceId: row.workspace_id,
    userId: row.user_id,
    role: row.role as WorkspaceRole,
    status: row.status as WorkspaceMembershipStatus,
    ...(row.invited_by_user_id ? { invitedByUserId: row.invited_by_user_id } : {}),
    ...(row.created_at ? { createdAt: row.created_at } : {}),
    ...(row.updated_at ? { updatedAt: row.updated_at } : {}),
  }
}

export function workspaceAccessRequestRowToRequest(
  row: WorkspaceAccessRequestRow,
): CloudWorkspaceAccessRequest {
  return {
    id: row.id,
    requesterUserId: row.requester_user_id,
    requestedWorkspaceName: row.requested_workspace_name,
    status: row.status as CloudWorkspaceAccessRequest['status'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.contact ? { contact: row.contact } : {}),
    ...(row.message ? { message: row.message } : {}),
    ...(row.reviewed_by_user_id ? { reviewedByUserId: row.reviewed_by_user_id } : {}),
    ...(row.review_note ? { reviewNote: row.review_note } : {}),
    ...(row.workspace_id ? { workspaceId: row.workspace_id } : {}),
  }
}

export function workspaceInvitationRowToInvitation(
  row: WorkspaceInvitationRow,
): CloudWorkspaceInvitation {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    email: row.email,
    role: row.role as WorkspaceRole,
    status: row.status as CloudWorkspaceInvitation['status'],
    invitedByUserId: row.invited_by_user_id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function programRowToProgram(row: ProgramRow): Program {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    title: row.title,
    status: row.status as ProgramStatus,
    createdByUserId: row.created_by_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(row.date_label ? { dateLabel: row.date_label } : {}),
  }
}

export function programSectionRowToSection(row: ProgramSectionRow): ProgramSection {
  return {
    id: row.id,
    programId: row.program_id,
    kind: row.kind as ProgramSectionKind,
    title: row.title,
    sortKey: row.sort_key,
  }
}

export function programSectionEntryRowToEntry(
  row: ProgramSectionEntryRow,
): ProgramSectionEntry {
  return {
    id: row.id,
    sectionId: row.section_id,
    title: row.title,
    content: row.content_ref as ProgramEntryContentRef,
    sortKey: row.sort_key,
    ...(row.output_look_override
      ? {
          outputLookOverride: row.output_look_override as NonNullable<
            ProgramSectionEntry['outputLookOverride']
          >,
        }
      : {}),
    ...(row.note ? { note: row.note } : {}),
  }
}

export function auditEventRowToAuditEvent(row: AuditEventRow): AuditEvent {
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    kind: row.kind as AuditEventKind,
    target: {
      id: row.target_id,
      type: row.target_type as AuditEventTarget['type'],
    },
    createdAt: row.created_at,
    ...(row.reason ? { reason: row.reason } : {}),
    ...(row.before_data !== undefined && row.before_data !== null
      ? { before: row.before_data }
      : {}),
    ...(row.after_data !== undefined && row.after_data !== null
      ? { after: row.after_data }
      : {}),
    ...(row.workspace_id ? { workspaceId: row.workspace_id } : {}),
  }
}

export function workspaceAccessRequestInputToInsertRow(
  input: CloudWorkspaceAccessRequestInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    requester_user_id: input.requesterUserId,
    requested_workspace_name: input.requestedWorkspaceName,
    contact: input.contact ?? '',
    message: input.message ?? '',
    workspace_id: input.workspaceId,
  })
}

export function workspaceAccessRequestUpdateInputToRow(
  input: CloudWorkspaceAccessRequestUpdateInput,
): Record<string, unknown> {
  return withoutUndefined({
    status: input.status,
    reviewed_by_user_id: input.reviewedByUserId,
    review_note: input.reviewNote ?? '',
    workspace_id: input.workspaceId,
  })
}

export function workspaceAccessRequestApprovalInputToRpcArgs(
  input: CloudWorkspaceAccessRequestApprovalInput,
): Record<string, unknown> {
  return {
    p_location_label: input.locationLabel ?? '',
    p_request_id: input.id,
    p_review_note: input.reviewNote ?? '',
    p_workspace_slug: input.workspaceSlug,
  }
}

export function workspaceAccessRequestRejectionInputToRpcArgs(
  input: CloudWorkspaceAccessRequestRejectionInput,
): Record<string, unknown> {
  return {
    p_request_id: input.id,
    p_review_note: input.reviewNote ?? '',
  }
}

export function workspaceCreateInputToInsertRow(
  input: CloudWorkspaceCreateInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    name: input.name,
    slug: input.slug,
    approval_status: input.approvalStatus,
    location_label: input.locationLabel ?? '',
    requested_by_user_id: input.requestedByUserId,
    approved_by_user_id: input.approvedByUserId,
    approval_note: input.approvalNote ?? '',
  })
}

export function workspaceMembershipInputToUpsertRow(
  input: CloudWorkspaceMembershipSaveInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    workspace_id: input.workspaceId,
    user_id: input.userId,
    role: input.role,
    status: input.status,
    invited_by_user_id: input.invitedByUserId,
  })
}

export function workspaceInvitationInputToInsertRow(
  input: CloudWorkspaceInvitationInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    workspace_id: input.workspaceId,
    email: input.email.trim().toLowerCase(),
    role: input.role,
    token_hash: input.tokenHash,
    invited_by_user_id: input.invitedByUserId,
    expires_at: input.expiresAt,
  })
}

export function workspaceInvitationAcceptInputToRpcArgs(
  input: CloudWorkspaceInvitationAcceptInput,
): Record<string, unknown> {
  return {
    p_token: input.token,
  }
}

export function programInputToInsertRow(
  input: CloudProgramCreateInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    workspace_id: input.workspaceId,
    title: input.title,
    status: input.status ?? 'draft',
    date_label: input.dateLabel ?? '',
    created_by_user_id: input.createdByUserId,
  })
}

export function programSectionInputToUpsertRow(
  input: CloudProgramSectionSaveInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    program_id: input.programId,
    kind: input.kind,
    title: input.title,
    sort_key: input.sortKey,
  })
}

export function programSectionEntryInputToUpsertRow(
  input: CloudProgramSectionEntrySaveInput,
): Record<string, unknown> {
  return withoutUndefined({
    id: input.id,
    section_id: input.sectionId,
    title: input.title,
    content_ref: input.content,
    sort_key: input.sortKey,
    output_look_override: input.outputLookOverride,
    note: input.note ?? '',
  })
}

export function auditEventToInsertRow(event: AuditEvent): Record<string, unknown> {
  return withoutUndefined({
    id: isUuid(event.id) ? event.id : undefined,
    actor_user_id: event.actorUserId,
    workspace_id: event.workspaceId,
    kind: event.kind,
    target_type: event.target.type,
    target_id: event.target.id,
    reason: event.reason ?? '',
    before_data: event.before,
    after_data: event.after,
  })
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

async function selectRows<TRow>(request: SupabaseQuery): Promise<readonly TRow[]> {
  const { data, error } = await request

  if (error) {
    throw error
  }

  return Array.isArray(data) ? (data as readonly TRow[]) : []
}

async function mutateOne<TRow>(query: SupabaseSingleQuery): Promise<TRow> {
  const { data, error } = await query.single()

  if (error) {
    throw error
  }

  return data as TRow
}

function withoutUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}

export function grantsFromWorkspaceSnapshot(
  snapshot: CloudWorkspaceAccessSnapshot,
): readonly UserGrant[] {
  return [
    ...(snapshot.platformAdmin
      ? [{ scope: 'platform', role: 'platform_super_admin' } as const]
      : []),
    ...snapshot.memberships
      .filter((membership) => membership.status === 'active')
      .map(
        (membership): UserGrant => ({
          scope: 'workspace',
          workspaceId: membership.workspaceId,
          role: membership.role,
        }),
      ),
  ]
}

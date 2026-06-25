export const auditEventKinds = [
  'workspace_requested',
  'workspace_approved',
  'workspace_rejected',
  'workspace_membership_invited',
  'workspace_membership_updated',
  'program_created',
  'program_section_updated',
  'feedback_triaged',
  'admin_data_edited',
  'moderation_state_changed',
] as const

export type AuditEventKind = (typeof auditEventKinds)[number]

export interface AuditEventTarget {
  id: string
  type:
    | 'workspace'
    | 'workspace_membership'
    | 'program'
    | 'program_section'
    | 'program_section_entry'
    | 'feedback_report'
    | 'corpus_item'
    | 'admin_record'
}

export interface AuditEvent {
  id: string
  actorUserId: string
  kind: AuditEventKind
  target: AuditEventTarget
  createdAt: string
  reason?: string
  before?: unknown
  after?: unknown
  workspaceId?: string
}

export function createAuditEvent(
  input: Omit<AuditEvent, 'createdAt' | 'id'> & {
    createdAt?: string
    id?: string
  },
): AuditEvent {
  return {
    id: input.id ?? createAuditEventId(input.kind, input.target),
    actorUserId: input.actorUserId,
    kind: input.kind,
    target: input.target,
    createdAt: input.createdAt ?? new Date().toISOString(),
    ...(input.reason ? { reason: input.reason } : {}),
    ...(input.before !== undefined ? { before: input.before } : {}),
    ...(input.after !== undefined ? { after: input.after } : {}),
    ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
  }
}

export function auditEventRequiresReason(kind: AuditEventKind): boolean {
  return kind === 'admin_data_edited' || kind === 'moderation_state_changed'
}

export function validateAuditEvent(event: AuditEvent): readonly string[] {
  const errors: string[] = []

  if (!event.actorUserId) {
    errors.push('Audit event actorUserId is required.')
  }

  if (auditEventRequiresReason(event.kind) && !event.reason?.trim()) {
    errors.push(`Audit event ${event.kind} requires a reason.`)
  }

  if (event.kind === 'admin_data_edited' && event.after === undefined) {
    errors.push('Admin data edit audit events require after data.')
  }

  return errors
}

function createAuditEventId(kind: AuditEventKind, target: AuditEventTarget): string {
  return `audit:${kind}:${target.type}:${target.id}`
}

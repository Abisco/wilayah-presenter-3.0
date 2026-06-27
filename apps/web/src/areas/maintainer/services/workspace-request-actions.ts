import type { CloudWorkspaceAccessRequest } from '@wilayah/data/browser'

export interface WorkspaceRequestReviewFormState {
  locationLabel: string
  reviewNote: string
  workspaceSlug: string
}

export type WorkspaceRequestReviewDecision = 'approve' | 'reject'

export type WorkspaceRequestReviewSubmissionState =
  | {
      status: 'idle'
    }
  | {
      status: 'submitting'
      decision: WorkspaceRequestReviewDecision
      requestId: string
      message: string
    }
  | {
      status: 'success'
      decision: WorkspaceRequestReviewDecision
      requestId: string
      message: string
    }
  | {
      status: 'error'
      decision?: WorkspaceRequestReviewDecision
      requestId?: string
      message: string
    }

export function createWorkspaceRequestReviewFormState(
  request: CloudWorkspaceAccessRequest,
): WorkspaceRequestReviewFormState {
  return {
    locationLabel: '',
    reviewNote: '',
    workspaceSlug: createWorkspaceSlug(request.requestedWorkspaceName),
  }
}

export function createWorkspaceSlug(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '')

  if (slug.length >= 3) {
    return slug
  }

  return `${slug || 'workspace'}-group`
}

export function isWorkspaceRequestApprovalFormReady(
  form: WorkspaceRequestReviewFormState,
): boolean {
  return isWorkspaceSlug(form.workspaceSlug)
}

export function isWorkspaceSlug(value: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) && value.length >= 3 && value.length <= 80
}

export function getWorkspaceRequestReviewSubmissionMessage(
  state: WorkspaceRequestReviewSubmissionState,
  requestId: string,
): string | null {
  if (state.status === 'idle' || state.requestId !== requestId) {
    return null
  }

  return state.message
}

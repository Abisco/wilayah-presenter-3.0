import { sanitizeAnalyticsRoute } from './analytics'
import type { Analytics, AnalyticsEventName } from './analytics'

export type AnalyticsSurface =
  | 'admin_page'
  | 'follow'
  | 'operator'
  | 'output'
  | 'programs'
  | 'workspace_invite'
  | 'workspace_settings'

export type AnalyticsWorkspaceReviewDecision = 'approve' | 'reject'

export function trackAppLoaded(
  analytics: Analytics,
  input: {
    route: string
    surface: AnalyticsSurface
  },
): Promise<void> {
  return trackProductEvent(analytics, 'app_loaded', {
    route: sanitizeAnalyticsRoute(input.route),
    surface: input.surface,
  })
}

export function trackBackgroundAssetReviewed(
  analytics: Analytics,
  input: {
    decision: string
    status: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'background_asset_reviewed', {
    decision: input.decision,
    status: input.status,
    surface: 'admin_page',
  })
}

export function trackBackgroundAssetSubmitted(
  analytics: Analytics,
  input: {
    outputLookCount: number
    status: string
    storage: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'background_asset_submitted', {
    outputLookCount: input.outputLookCount,
    status: input.status,
    storage: input.storage,
    surface: 'admin_page',
  })
}

export function trackFeedbackSubmitted(
  analytics: Analytics,
  input: {
    delivery: string
    kind: string
    outputLook: string
    presentationMode: string
    route: string
    surface: 'operator' | 'output'
  },
): Promise<void> {
  return trackProductEvent(analytics, 'feedback_submitted', {
    delivery: input.delivery,
    kind: input.kind,
    outputLook: input.outputLook,
    presentationMode: input.presentationMode,
    route: sanitizeAnalyticsRoute(input.route),
    surface: input.surface,
  })
}

export function trackOutputOpened(
  analytics: Analytics,
  input: {
    route: string
    trigger: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'output_opened', {
    route: sanitizeAnalyticsRoute(input.route),
    surface: 'output',
    trigger: input.trigger,
  })
}

export function trackPresentationModeChanged(
  analytics: Analytics,
  input: {
    mode: string
    previousMode: string
    trigger: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'presentation_mode_changed', {
    mode: input.mode,
    previousMode: input.previousMode,
    surface: 'operator',
    trigger: input.trigger,
  })
}

export function trackProgramCreated(
  analytics: Analytics,
  input: {
    hasDateLabel: boolean
    sectionCount: number
  },
): Promise<void> {
  return trackProductEvent(analytics, 'program_created', {
    hasDateLabel: input.hasDateLabel,
    sectionCount: input.sectionCount,
    surface: 'programs',
  })
}

export function trackWorkspaceInvitationCreated(
  analytics: Analytics,
  input: {
    delivery: string
    role: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'workspace_invitation_created', {
    delivery: input.delivery,
    role: input.role,
    surface: 'workspace_settings',
  })
}

export function trackWorkspaceRequestReviewed(
  analytics: Analytics,
  input: {
    decision: AnalyticsWorkspaceReviewDecision
    status: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'workspace_request_reviewed', {
    decision: input.decision,
    status: input.status,
    surface: 'admin_page',
  })
}

export function trackWorkspaceRequestSubmitted(
  analytics: Analytics,
  input: {
    route: string
    status: string
  },
): Promise<void> {
  return trackProductEvent(analytics, 'workspace_request_submitted', {
    route: sanitizeAnalyticsRoute(input.route),
    status: input.status,
    surface: 'workspace_settings',
  })
}

function trackProductEvent(
  analytics: Analytics,
  name: AnalyticsEventName,
  properties: Record<string, unknown>,
): Promise<void> {
  return analytics.track(name, properties)
}

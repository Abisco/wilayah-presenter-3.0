import type { FeedbackAppContext, FeedbackReportKind } from '../../feedback/services'

export interface AdminFeedbackRepository {
  listReports(input?: AdminFeedbackListInput): Promise<readonly AdminFeedbackReport[]>
  recordEvent(input: AdminFeedbackEventInput): Promise<AdminFeedbackEvent>
}

export interface AdminFeedbackListInput {
  limit?: number
  status?: AdminFeedbackReportStatus | 'all'
}

export interface AdminFeedbackReport {
  id: string
  appContext: FeedbackAppContext
  clientReportId: string
  contact: string
  createdAt: string
  kind: FeedbackReportKind
  message: string
  reproductionSteps: string
  status: AdminFeedbackReportStatus
  updatedAt: string
  userId?: string
}

export type AdminFeedbackReportStatus = 'new' | 'triaged' | 'resolved' | 'archived'

export interface AdminFeedbackEvent {
  id: string
  actorUserId: string
  feedbackReportId: string
  kind: AdminFeedbackEventKind
  createdAt: string
  note?: string
}

export type AdminFeedbackEventKind = 'triaged' | 'resolved' | 'archived' | 'commented'

export interface AdminFeedbackEventInput {
  actorUserId: string
  feedbackReportId: string
  kind: AdminFeedbackEventKind
  note?: string
  id?: string
}

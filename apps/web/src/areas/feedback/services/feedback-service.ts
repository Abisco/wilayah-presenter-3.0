import type { KeyValueStorage } from '../../../lib/browser-storage'
import type { Analytics } from '../../analytics/services'
import { trackFeedbackSubmitted } from '../../analytics/services'

export type FeedbackReportKind = 'bug' | 'feedback'
export type FeedbackAppSurface = 'operator' | 'output'

export interface FeedbackAppContext {
  schemaVersion: 1
  appVersion: string
  appSurface: FeedbackAppSurface
  route: string
  path: string
  userAgent: string
  language: string
  viewport: {
    width: number
    height: number
  }
  presentationMode: string
  outputLook: string
  createdAtIso: string
}

export interface FeedbackReportInput {
  kind: FeedbackReportKind
  message: string
  contact: string
  reproductionSteps: string
}

export interface FeedbackReport {
  schemaVersion: 1
  id: string
  kind: FeedbackReportKind
  message: string
  contact: string
  reproductionSteps: string
  appContext: FeedbackAppContext
  createdAtIso: string
}

export interface FeedbackFieldErrors {
  message?: string
  contact?: string
  reproductionSteps?: string
}

export type FeedbackValidationResult =
  | { ok: true; input: FeedbackReportInput }
  | { ok: false; fieldErrors: FeedbackFieldErrors }

export interface FeedbackSubmissionReceipt {
  delivery: 'backend' | 'local'
  reportId: string
  storedAtIso: string
  note: string
}

export interface FeedbackSubmitResult {
  report: FeedbackReport
  receipt: FeedbackSubmissionReceipt
}

export interface FeedbackProvider {
  submit(report: FeedbackReport): Promise<FeedbackSubmissionReceipt>
}

export interface FeedbackNotificationProvider {
  notify(report: FeedbackReport, receipt: FeedbackSubmissionReceipt): Promise<void>
}

export interface FeedbackService {
  submit(
    input: FeedbackReportInput,
    context: FeedbackAppContext,
  ): Promise<FeedbackSubmitResult>
}

export interface FeedbackServiceOptions {
  analytics?: Analytics
}

export interface FeedbackContextInput {
  appSurface?: FeedbackAppSurface
  presentationMode: string
  outputLook: string
  now?: Date
}

export interface FeedbackReportFactoryOptions {
  id?: string
  now?: Date
}

export const feedbackLocalStorageKey = 'wilayah-presenter:v3:feedback-reports'

const maxStoredLocalReports = 50
const maxMessageLength = 4_000
const maxContactLength = 200
const maxReproductionStepsLength = 4_000

export function createFeedbackService(
  provider: FeedbackProvider,
  options: FeedbackServiceOptions = {},
): FeedbackService {
  return {
    async submit(input, context) {
      const report = createFeedbackReport(input, context)
      const receipt = await provider.submit(report)

      if (options.analytics) {
        void trackFeedbackSubmitted(options.analytics, {
          delivery: receipt.delivery,
          kind: report.kind,
          outputLook: context.outputLook,
          presentationMode: context.presentationMode,
          route: context.route,
          surface: context.appSurface,
        })
      }

      return { report, receipt }
    },
  }
}

export function createFallbackFeedbackProvider({
  fallback,
  primary,
}: {
  fallback: FeedbackProvider
  primary: FeedbackProvider
}): FeedbackProvider {
  return {
    async submit(report) {
      try {
        return await primary.submit(report)
      } catch {
        const receipt = await fallback.submit(report)

        return {
          ...receipt,
          note: 'Saved locally because cloud feedback delivery is unavailable. Presenting is unaffected.',
        }
      }
    },
  }
}

export function createNotifyingFeedbackProvider({
  notifications,
  provider,
}: {
  notifications: FeedbackNotificationProvider
  provider: FeedbackProvider
}): FeedbackProvider {
  return {
    async submit(report) {
      const receipt = await provider.submit(report)

      try {
        await notifications.notify(report, receipt)
      } catch {
        // Feedback persistence is the durable path. Email is a best-effort alert.
      }

      return receipt
    },
  }
}

export function createFeedbackReport(
  input: FeedbackReportInput,
  context: FeedbackAppContext,
  options: FeedbackReportFactoryOptions = {},
): FeedbackReport {
  const validation = validateFeedbackReportInput(input)

  if (!validation.ok) {
    throw new FeedbackValidationError(validation.fieldErrors)
  }

  const now = options.now ?? new Date()
  const createdAtIso = now.toISOString()

  return {
    schemaVersion: 1,
    id: options.id ?? createFeedbackReportId(now),
    kind: validation.input.kind,
    message: validation.input.message,
    contact: validation.input.contact,
    reproductionSteps: validation.input.reproductionSteps,
    appContext: context,
    createdAtIso,
  }
}

export function validateFeedbackReportInput(
  input: FeedbackReportInput,
): FeedbackValidationResult {
  const fieldErrors: FeedbackFieldErrors = {}
  const kind = input.kind
  const message = input.message.trim()
  const contact = input.contact.trim()
  const reproductionSteps = input.reproductionSteps.trim()

  if (!message) {
    fieldErrors.message = 'Add a short note.'
  } else if (message.length > maxMessageLength) {
    fieldErrors.message = `Keep the note under ${maxMessageLength} characters.`
  }

  if (contact.length > maxContactLength) {
    fieldErrors.contact = `Keep contact under ${maxContactLength} characters.`
  }

  if (reproductionSteps.length > maxReproductionStepsLength) {
    fieldErrors.reproductionSteps = `Keep steps under ${maxReproductionStepsLength} characters.`
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors }
  }

  return {
    ok: true,
    input: {
      kind,
      message,
      contact,
      reproductionSteps,
    },
  }
}

export function collectFeedbackAppContext({
  appSurface = 'operator',
  now = new Date(),
  outputLook,
  presentationMode,
}: FeedbackContextInput): FeedbackAppContext {
  const hasWindow = typeof window !== 'undefined'
  const hasNavigator = typeof navigator !== 'undefined'

  return {
    schemaVersion: 1,
    appVersion: '0.0.0',
    appSurface,
    route: hasWindow ? window.location.pathname : '/',
    path: hasWindow ? `${window.location.pathname}${window.location.search}` : '/',
    userAgent: hasNavigator ? navigator.userAgent : 'unknown',
    language: hasNavigator ? navigator.language : 'unknown',
    viewport: {
      width: hasWindow ? window.innerWidth : 0,
      height: hasWindow ? window.innerHeight : 0,
    },
    presentationMode,
    outputLook,
    createdAtIso: now.toISOString(),
  }
}

export function createLocalFeedbackProvider(
  storage: KeyValueStorage | null,
): FeedbackProvider {
  return {
    submit(report) {
      if (!storage) {
        return Promise.reject(new Error('Feedback storage is unavailable.'))
      }

      const storedReports = readLocalFeedbackReports(storage)
      const nextReports = [report, ...storedReports].slice(0, maxStoredLocalReports)
      const storedAtIso = new Date().toISOString()

      storage.setItem(feedbackLocalStorageKey, JSON.stringify(nextReports))

      return Promise.resolve({
        delivery: 'local',
        reportId: report.id,
        storedAtIso,
        note: 'Saved locally for beta review. Remote delivery is not configured yet.',
      })
    },
  }
}

export function readLocalFeedbackReports(
  storage: KeyValueStorage,
): readonly FeedbackReport[] {
  const rawValue = storage.getItem(feedbackLocalStorageKey)

  if (!rawValue) {
    return []
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (!Array.isArray(parsedValue)) {
      return []
    }

    return parsedValue.flatMap((item) => (isFeedbackReport(item) ? [item] : []))
  } catch {
    return []
  }
}

export class FeedbackValidationError extends Error {
  readonly fieldErrors: FeedbackFieldErrors

  constructor(fieldErrors: FeedbackFieldErrors) {
    super('Feedback report is invalid.')
    this.name = 'FeedbackValidationError'
    this.fieldErrors = fieldErrors
  }
}

function createFeedbackReportId(now: Date): string {
  const timestamp = now.toISOString().replaceAll(/[-:.TZ]/g, '')
  const random = Math.random().toString(36).slice(2, 8)

  return `feedback:${timestamp}:${random}`
}

function isFeedbackReport(value: unknown): value is FeedbackReport {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    (value.kind === 'bug' || value.kind === 'feedback') &&
    typeof value.message === 'string' &&
    typeof value.contact === 'string' &&
    typeof value.reproductionSteps === 'string' &&
    typeof value.createdAtIso === 'string' &&
    isFeedbackAppContext(value.appContext)
  )
}

function isFeedbackAppContext(value: unknown): value is FeedbackAppContext {
  if (!isRecord(value) || !isRecord(value.viewport)) {
    return false
  }

  return (
    value.schemaVersion === 1 &&
    typeof value.appVersion === 'string' &&
    (value.appSurface === 'operator' || value.appSurface === 'output') &&
    typeof value.route === 'string' &&
    typeof value.path === 'string' &&
    typeof value.userAgent === 'string' &&
    typeof value.language === 'string' &&
    typeof value.viewport.width === 'number' &&
    typeof value.viewport.height === 'number' &&
    typeof value.presentationMode === 'string' &&
    typeof value.outputLook === 'string' &&
    typeof value.createdAtIso === 'string'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

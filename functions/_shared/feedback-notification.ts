import { errorResponse, jsonResponse } from './background-assets'

const resendEmailEndpoint = 'https://api.resend.com/emails'
const defaultFromAddress = 'Wilayah Presenter <noreply@mail.wilayahpresenter.com>'

export interface FeedbackNotificationEnv {
  FEEDBACK_NOTIFICATION_FROM?: string
  FEEDBACK_NOTIFICATION_TO?: string
  RESEND_API_KEY?: string
}

export interface FeedbackNotificationPayload {
  receipt: FeedbackNotificationReceipt
  report: FeedbackNotificationReport
}

export interface FeedbackNotificationReceipt {
  delivery: 'backend' | 'local'
  note: string
  reportId: string
  storedAtIso: string
}

export interface FeedbackNotificationReport {
  appContext: FeedbackNotificationAppContext
  contact: string
  createdAtIso: string
  id: string
  kind: 'bug' | 'feedback'
  message: string
  reproductionSteps: string
  schemaVersion: 1
}

export interface FeedbackNotificationAppContext {
  appSurface: 'operator' | 'output'
  appVersion: string
  createdAtIso: string
  language: string
  outputLook: string
  path: string
  presentationMode: string
  route: string
  schemaVersion: 1
  userAgent: string
  viewport: {
    height: number
    width: number
  }
}

type FeedbackNotificationFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>

export async function handleFeedbackNotification(
  request: Request,
  env: FeedbackNotificationEnv,
  fetchImpl: FeedbackNotificationFetch = fetch,
): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse('Method not allowed.', 405)
  }

  const config = readEmailConfig(env)

  if (!config.ok) {
    return errorResponse(config.error, 503)
  }

  const payload = await parseJsonRequest(request)

  if (!payload.ok) {
    return errorResponse(payload.error, 400)
  }

  const validation = validateFeedbackNotificationPayload(payload.value)

  if (!validation.ok) {
    return errorResponse(validation.error, 400)
  }

  const email = buildFeedbackEmail({
    from: config.from,
    payload: validation.payload,
    to: config.to,
  })
  const response = await fetchImpl(resendEmailEndpoint, {
    body: JSON.stringify(email),
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    method: 'POST',
  })

  if (!response.ok) {
    return errorResponse('Resend email delivery failed.', 502)
  }

  return jsonResponse({ ok: true }, { status: 202 })
}

export function buildFeedbackEmail({
  from,
  payload,
  to,
}: {
  from: string
  payload: FeedbackNotificationPayload
  to: readonly string[]
}): Record<string, unknown> {
  const report = payload.report
  const receipt = payload.receipt
  const kindLabel = report.kind === 'bug' ? 'Bug report' : 'Feedback'
  const replyTo = parseReplyTo(report.contact)
  const email: Record<string, unknown> = {
    from,
    headers: {
      'X-Wilayah-Feedback-Id': report.id,
    },
    html: buildFeedbackEmailHtml(payload),
    subject: `[Wilayah Presenter] ${kindLabel}`,
    text: buildFeedbackEmailText(payload),
    to,
  }

  if (replyTo) {
    email.reply_to = replyTo
  }

  if (receipt.reportId !== report.id) {
    delete email.headers
  }

  return email
}

function readEmailConfig(env: FeedbackNotificationEnv):
  | {
      ok: true
      apiKey: string
      from: string
      to: readonly string[]
    }
  | { ok: false; error: string } {
  const apiKey = env.RESEND_API_KEY?.trim()
  const to = parseRecipientList(env.FEEDBACK_NOTIFICATION_TO)
  const from = env.FEEDBACK_NOTIFICATION_FROM?.trim() || defaultFromAddress

  if (!apiKey) {
    return { ok: false, error: 'Feedback email is missing RESEND_API_KEY.' }
  }

  if (to.length === 0) {
    return { ok: false, error: 'Feedback email is missing FEEDBACK_NOTIFICATION_TO.' }
  }

  return {
    ok: true,
    apiKey,
    from,
    to,
  }
}

function parseRecipientList(value: string | undefined): readonly string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

async function parseJsonRequest(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await request.json() }
  } catch {
    return { ok: false, error: 'Feedback notification payload must be JSON.' }
  }
}

function validateFeedbackNotificationPayload(
  value: unknown,
):
  | { ok: true; payload: FeedbackNotificationPayload }
  | { ok: false; error: string } {
  if (!isRecord(value) || !isFeedbackReport(value.report) || !isReceipt(value.receipt)) {
    return { ok: false, error: 'Feedback notification payload is invalid.' }
  }

  if (value.receipt.reportId !== value.report.id) {
    return { ok: false, error: 'Feedback notification receipt does not match report.' }
  }

  return {
    ok: true,
    payload: {
      receipt: value.receipt,
      report: value.report,
    },
  }
}

function isFeedbackReport(value: unknown): value is FeedbackNotificationReport {
  return (
    isRecord(value) &&
    value.schemaVersion === 1 &&
    typeof value.id === 'string' &&
    (value.kind === 'bug' || value.kind === 'feedback') &&
    typeof value.message === 'string' &&
    value.message.length > 0 &&
    value.message.length <= 4000 &&
    typeof value.contact === 'string' &&
    value.contact.length <= 200 &&
    typeof value.reproductionSteps === 'string' &&
    value.reproductionSteps.length <= 4000 &&
    typeof value.createdAtIso === 'string' &&
    isFeedbackAppContext(value.appContext)
  )
}

function isFeedbackAppContext(value: unknown): value is FeedbackNotificationAppContext {
  return (
    isRecord(value) &&
    value.schemaVersion === 1 &&
    typeof value.appVersion === 'string' &&
    (value.appSurface === 'operator' || value.appSurface === 'output') &&
    typeof value.route === 'string' &&
    typeof value.path === 'string' &&
    typeof value.userAgent === 'string' &&
    typeof value.language === 'string' &&
    isRecord(value.viewport) &&
    typeof value.viewport.width === 'number' &&
    typeof value.viewport.height === 'number' &&
    typeof value.presentationMode === 'string' &&
    typeof value.outputLook === 'string' &&
    typeof value.createdAtIso === 'string'
  )
}

function isReceipt(value: unknown): value is FeedbackNotificationReceipt {
  return (
    isRecord(value) &&
    (value.delivery === 'backend' || value.delivery === 'local') &&
    typeof value.reportId === 'string' &&
    typeof value.storedAtIso === 'string' &&
    typeof value.note === 'string'
  )
}

function buildFeedbackEmailHtml(payload: FeedbackNotificationPayload): string {
  const report = payload.report
  const context = report.appContext
  const receipt = payload.receipt

  return `
    <h1>${escapeHtml(report.kind === 'bug' ? 'Bug report' : 'Feedback')}</h1>
    <p><strong>Report ID:</strong> ${escapeHtml(report.id)}</p>
    <p><strong>Stored:</strong> ${escapeHtml(receipt.delivery)} at ${escapeHtml(receipt.storedAtIso)}</p>
    <p><strong>Contact:</strong> ${escapeHtml(report.contact || 'Not provided')}</p>
    <h2>Message</h2>
    <p>${escapeHtml(report.message).replaceAll('\n', '<br>')}</p>
    <h2>Reproduction steps</h2>
    <p>${escapeHtml(report.reproductionSteps || 'Not provided').replaceAll('\n', '<br>')}</p>
    <h2>Context</h2>
    <ul>
      <li><strong>Surface:</strong> ${escapeHtml(context.appSurface)}</li>
      <li><strong>Path:</strong> ${escapeHtml(context.path)}</li>
      <li><strong>Mode:</strong> ${escapeHtml(context.presentationMode)}</li>
      <li><strong>Output look:</strong> ${escapeHtml(context.outputLook)}</li>
      <li><strong>Viewport:</strong> ${escapeHtml(String(context.viewport.width))} x ${escapeHtml(String(context.viewport.height))}</li>
      <li><strong>Language:</strong> ${escapeHtml(context.language)}</li>
      <li><strong>User agent:</strong> ${escapeHtml(context.userAgent)}</li>
    </ul>
  `
}

function buildFeedbackEmailText(payload: FeedbackNotificationPayload): string {
  const report = payload.report
  const context = report.appContext
  const receipt = payload.receipt

  return [
    report.kind === 'bug' ? 'Bug report' : 'Feedback',
    '',
    `Report ID: ${report.id}`,
    `Stored: ${receipt.delivery} at ${receipt.storedAtIso}`,
    `Contact: ${report.contact || 'Not provided'}`,
    '',
    'Message:',
    report.message,
    '',
    'Reproduction steps:',
    report.reproductionSteps || 'Not provided',
    '',
    'Context:',
    `Surface: ${context.appSurface}`,
    `Path: ${context.path}`,
    `Mode: ${context.presentationMode}`,
    `Output look: ${context.outputLook}`,
    `Viewport: ${context.viewport.width} x ${context.viewport.height}`,
    `Language: ${context.language}`,
    `User agent: ${context.userAgent}`,
  ].join('\n')
}

function parseReplyTo(value: string): string {
  const candidate = value.trim()

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
    return candidate
  }

  return ''
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

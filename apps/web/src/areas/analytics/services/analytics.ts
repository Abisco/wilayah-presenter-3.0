export const analyticsEventNames = [
  'app_loaded',
  'feedback_submitted',
  'workspace_request_submitted',
  'workspace_request_reviewed',
  'workspace_invitation_created',
  'program_created',
  'background_asset_submitted',
  'background_asset_reviewed',
  'output_opened',
  'presentation_mode_changed',
] as const

export type AnalyticsEventName = (typeof analyticsEventNames)[number]

export type AnalyticsPropertyValue = string | number | boolean | null

export type AnalyticsEventProperties = Readonly<
  Record<string, AnalyticsPropertyValue>
>

export interface AnalyticsEvent {
  name: AnalyticsEventName
  properties: AnalyticsEventProperties
}

export interface AnalyticsProvider {
  track(event: AnalyticsEvent): Promise<void> | void
}

export interface Analytics {
  track(
    name: AnalyticsEventName,
    properties?: Record<string, unknown>,
  ): Promise<void>
}

export interface RecordingAnalyticsProvider extends AnalyticsProvider {
  readonly events: readonly AnalyticsEvent[]
  clear(): void
}

export class AnalyticsPayloadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AnalyticsPayloadError'
  }
}

const analyticsEventNameSet = new Set<string>(analyticsEventNames)
const unsafePropertyKeyPattern =
  /(^|_)?(body|contact|email|hash|key|message|name|secret|text|title|token|translation)(_|$)?/i
const emailValuePattern = /[^\s@]+@[^\s@]+\.[^\s@]+/
const inviteTokenValuePattern = /\bwp_invite_[a-z0-9_-]+\b/i
const tokenQueryValuePattern = /[?&](access_token|refresh_token|token)=/i
const maxAnalyticsStringLength = 200

export function createAnalytics(provider: AnalyticsProvider): Analytics {
  return {
    async track(name, properties = {}) {
      try {
        const event = createAnalyticsEvent(name, properties)

        await provider.track(event)
      } catch {
        // Analytics must never block presenting or user workflows.
      }
    },
  }
}

export function createNoopAnalyticsProvider(): AnalyticsProvider {
  return {
    track() {
      // Intentionally empty.
    },
  }
}

export function createRecordingAnalyticsProvider(): RecordingAnalyticsProvider {
  const events: AnalyticsEvent[] = []

  return {
    get events() {
      return events
    },
    clear() {
      events.splice(0, events.length)
    },
    track(event) {
      events.push(event)
    },
  }
}

export function createAnalyticsEvent(
  name: AnalyticsEventName,
  properties: Record<string, unknown> = {},
): AnalyticsEvent {
  assertAnalyticsEventName(name)

  return {
    name,
    properties: sanitizeAnalyticsProperties(properties),
  }
}

export function sanitizeAnalyticsProperties(
  properties: Record<string, unknown>,
): AnalyticsEventProperties {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, sanitizeAnalyticsProperty(key, value)]),
  )
}

export function sanitizeAnalyticsRoute(route: string): string {
  const path = route.trim().split(/[?#]/)[0] ?? ''

  return path.startsWith('/') ? path || '/' : '/'
}

function assertAnalyticsEventName(name: string): asserts name is AnalyticsEventName {
  if (!analyticsEventNameSet.has(name)) {
    throw new AnalyticsPayloadError(`Analytics event ${name} is not allowed.`)
  }
}

function sanitizeAnalyticsProperty(
  key: string,
  value: unknown,
): AnalyticsPropertyValue {
  assertSafeAnalyticsPropertyKey(key)

  if (typeof value === 'string') {
    return sanitizeAnalyticsStringValue(key, value)
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new AnalyticsPayloadError(
        `Analytics property ${key} must be a finite number.`,
      )
    }

    return value
  }

  if (typeof value === 'boolean' || value === null) {
    return value
  }

  throw new AnalyticsPayloadError(
    `Analytics property ${key} must be a primitive value.`,
  )
}

function assertSafeAnalyticsPropertyKey(key: string): void {
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(key)) {
    throw new AnalyticsPayloadError(
      `Analytics property ${key} must use camelCase.`,
    )
  }

  if (unsafePropertyKeyPattern.test(key)) {
    throw new AnalyticsPayloadError(`Analytics property ${key} is not allowed.`)
  }
}

function sanitizeAnalyticsStringValue(key: string, value: string): string {
  const trimmedValue = value.trim()

  if (trimmedValue.length > maxAnalyticsStringLength) {
    throw new AnalyticsPayloadError(`Analytics property ${key} is too long.`)
  }

  if (
    emailValuePattern.test(trimmedValue) ||
    inviteTokenValuePattern.test(trimmedValue) ||
    tokenQueryValuePattern.test(trimmedValue)
  ) {
    throw new AnalyticsPayloadError(`Analytics property ${key} is private.`)
  }

  return trimmedValue
}

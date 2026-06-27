import type { PostHogConfig } from 'posthog-js'

import { createNoopAnalyticsProvider } from './analytics'
import type { AnalyticsEvent, AnalyticsProvider } from './analytics'

export interface PostHogAnalyticsEnv {
  readonly VITE_POSTHOG_HOST?: string
  readonly VITE_POSTHOG_KEY?: string
}

export interface PostHogAnalyticsClient {
  capture(eventName: string, properties?: AnalyticsEvent['properties']): unknown
  init(token: string, config: Partial<PostHogConfig>): unknown
}

export type PostHogAnalyticsClientLoader = () => Promise<PostHogAnalyticsClient>

export interface PostHogAnalyticsProviderOptions {
  readonly client?: PostHogAnalyticsClient
  readonly loadClient?: PostHogAnalyticsClientLoader
}

export type PostHogAnalyticsSetupResult =
  | {
      status: 'configured'
      host: string
      provider: AnalyticsProvider
    }
  | {
      status: 'disabled'
      provider: AnalyticsProvider
      reason: 'missing_key' | 'init_failed'
    }

export const defaultPostHogHost = 'https://us.i.posthog.com'

export function createPostHogAnalyticsProvider(
  env: PostHogAnalyticsEnv,
  options: PostHogAnalyticsProviderOptions = {},
): PostHogAnalyticsSetupResult {
  const token = env.VITE_POSTHOG_KEY?.trim()

  if (!token) {
    return createDisabledPostHogAnalyticsProvider('missing_key')
  }

  const host = normalizePostHogHost(env.VITE_POSTHOG_HOST)

  if (!options.client) {
    return {
      status: 'configured',
      host,
      provider: createLazyPostHogCaptureProvider(
        token,
        host,
        options.loadClient ?? loadDefaultPostHogClient,
      ),
    }
  }

  try {
    options.client.init(token, createPostHogInitConfig(host))
  } catch {
    return createDisabledPostHogAnalyticsProvider('init_failed')
  }

  return {
    status: 'configured',
    host,
    provider: createPostHogCaptureProvider(options.client),
  }
}

export function createPostHogInitConfig(host: string): Partial<PostHogConfig> {
  return {
    advanced_disable_flags: true,
    api_host: host,
    autocapture: false,
    capture_exceptions: false,
    capture_pageleave: false,
    capture_pageview: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
  }
}

function createPostHogCaptureProvider(client: PostHogAnalyticsClient): AnalyticsProvider {
  return {
    track(event) {
      client.capture(event.name, event.properties)
    },
  }
}

function createLazyPostHogCaptureProvider(
  token: string,
  host: string,
  loadClient: PostHogAnalyticsClientLoader,
): AnalyticsProvider {
  let clientPromise: Promise<PostHogAnalyticsClient | null> | null = null

  return {
    track(event) {
      clientPromise ??= loadClient()
        .then((client) => {
          client.init(token, createPostHogInitConfig(host))

          return client
        })
        .catch(() => null)

      void clientPromise.then((client) => {
        client?.capture(event.name, event.properties)
      })
    },
  }
}

function createDisabledPostHogAnalyticsProvider(
  reason: 'missing_key' | 'init_failed',
): PostHogAnalyticsSetupResult {
  return {
    status: 'disabled',
    provider: createNoopAnalyticsProvider(),
    reason,
  }
}

function normalizePostHogHost(value: string | undefined): string {
  return value?.trim() || defaultPostHogHost
}

async function loadDefaultPostHogClient(): Promise<PostHogAnalyticsClient> {
  const posthogModule = await import('posthog-js')

  return posthogModule.default
}

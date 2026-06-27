import { createAnalytics } from './analytics'
import type { Analytics } from './analytics'
import {
  createPostHogAnalyticsProvider,
  type PostHogAnalyticsClient,
  type PostHogAnalyticsClientLoader,
  type PostHogAnalyticsEnv,
} from './posthog-analytics-provider'

let browserAnalytics: Analytics | null = null

export function createBrowserAnalytics(): Analytics {
  browserAnalytics ??= createBrowserAnalyticsForEnv(import.meta.env)

  return browserAnalytics
}

export function createBrowserAnalyticsForEnv(
  env: PostHogAnalyticsEnv,
  options: {
    readonly client?: PostHogAnalyticsClient
    readonly loadClient?: PostHogAnalyticsClientLoader
  } = {},
): Analytics {
  return createAnalytics(createPostHogAnalyticsProvider(env, options).provider)
}

export function resetBrowserAnalyticsForTests(): void {
  browserAnalytics = null
}

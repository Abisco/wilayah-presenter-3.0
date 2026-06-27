import { createAnalytics, createNoopAnalyticsProvider } from './analytics'
import type { Analytics } from './analytics'

let browserAnalytics: Analytics | null = null

export function createBrowserAnalytics(): Analytics {
  browserAnalytics ??= createAnalytics(createNoopAnalyticsProvider())

  return browserAnalytics
}

export function resetBrowserAnalyticsForTests(): void {
  browserAnalytics = null
}

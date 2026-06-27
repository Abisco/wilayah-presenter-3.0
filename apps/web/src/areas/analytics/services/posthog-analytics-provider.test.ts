import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createBrowserAnalyticsForEnv,
  resetBrowserAnalyticsForTests,
} from './browser-analytics'
import {
  createPostHogAnalyticsProvider,
  createPostHogInitConfig,
  defaultPostHogHost,
  type PostHogAnalyticsClient,
  type PostHogAnalyticsClientLoader,
} from './posthog-analytics-provider'

describe('PostHog analytics provider', () => {
  beforeEach(() => {
    resetBrowserAnalyticsForTests()
  })

  it('stays disabled when the PostHog key is absent', () => {
    const client = createMockPostHogClient()
    const result = createPostHogAnalyticsProvider({}, { client })

    expect(result).toMatchObject({
      reason: 'missing_key',
      status: 'disabled',
    })
    expect(client.init).not.toHaveBeenCalled()

    void result.provider.track({
      name: 'app_loaded',
      properties: { surface: 'operator' },
    })

    expect(client.capture).not.toHaveBeenCalled()
  })

  it('initializes PostHog with only intentional capture enabled', () => {
    const client = createMockPostHogClient()
    const result = createPostHogAnalyticsProvider(
      {
        VITE_POSTHOG_HOST: ' https://eu.i.posthog.com ',
        VITE_POSTHOG_KEY: ' phc_project_key ',
      },
      { client },
    )

    expect(result).toMatchObject({
      host: 'https://eu.i.posthog.com',
      status: 'configured',
    })
    expect(client.init).toHaveBeenCalledWith('phc_project_key', {
      advanced_disable_flags: true,
      api_host: 'https://eu.i.posthog.com',
      autocapture: false,
      capture_exceptions: false,
      capture_pageleave: false,
      capture_pageview: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
    })

    void result.provider.track({
      name: 'feedback_submitted',
      properties: {
        delivery: 'backend',
        kind: 'bug',
        surface: 'operator',
      },
    })

    expect(client.capture).toHaveBeenCalledWith('feedback_submitted', {
      delivery: 'backend',
      kind: 'bug',
      surface: 'operator',
    })
  })

  it('uses the default PostHog host when no host is configured', () => {
    const client = createMockPostHogClient()
    const result = createPostHogAnalyticsProvider(
      {
        VITE_POSTHOG_HOST: '  ',
        VITE_POSTHOG_KEY: 'phc_project_key',
      },
      { client },
    )

    expect(result).toMatchObject({
      host: defaultPostHogHost,
      status: 'configured',
    })
    expect(client.init).toHaveBeenCalledWith(
      'phc_project_key',
      createPostHogInitConfig(defaultPostHogHost),
    )
  })

  it('falls back to a disabled provider if initialization fails', () => {
    const client = createMockPostHogClient()
    client.init.mockImplementation(() => {
      throw new Error('blocked by browser privacy setting')
    })

    const result = createPostHogAnalyticsProvider(
      { VITE_POSTHOG_KEY: 'phc_project_key' },
      { client },
    )

    expect(result).toMatchObject({
      reason: 'init_failed',
      status: 'disabled',
    })

    void result.provider.track({
      name: 'output_opened',
      properties: { surface: 'output' },
    })

    expect(client.capture).not.toHaveBeenCalled()
  })

  it('uses PostHog through browser analytics when configured', async () => {
    const client = createMockPostHogClient()
    const analytics = createBrowserAnalyticsForEnv(
      { VITE_POSTHOG_KEY: 'phc_project_key' },
      { client },
    )

    await analytics.track('workspace_request_submitted', {
      status: 'new',
      surface: 'workspace_settings',
    })

    expect(client.init).toHaveBeenCalledWith(
      'phc_project_key',
      createPostHogInitConfig(defaultPostHogHost),
    )
    expect(client.capture).toHaveBeenCalledWith('workspace_request_submitted', {
      status: 'new',
      surface: 'workspace_settings',
    })
  })

  it('lazy-loads the PostHog client for the configured browser provider', async () => {
    const client = createMockPostHogClient()
    const loadClient = vi.fn<PostHogAnalyticsClientLoader>().mockResolvedValue(client)
    const result = createPostHogAnalyticsProvider(
      { VITE_POSTHOG_KEY: 'phc_project_key' },
      { loadClient },
    )

    expect(result).toMatchObject({
      host: defaultPostHogHost,
      status: 'configured',
    })
    expect(loadClient).not.toHaveBeenCalled()

    void result.provider.track({
      name: 'workspace_invitation_created',
      properties: {
        delivery: 'email',
        role: 'workspace_editor',
        surface: 'workspace_settings',
      },
    })

    await flushMicrotasks()

    expect(loadClient).toHaveBeenCalledTimes(1)
    expect(client.init).toHaveBeenCalledWith(
      'phc_project_key',
      createPostHogInitConfig(defaultPostHogHost),
    )
    expect(client.capture).toHaveBeenCalledWith('workspace_invitation_created', {
      delivery: 'email',
      role: 'workspace_editor',
      surface: 'workspace_settings',
    })
  })

  it('drops lazy-load failures without surfacing analytics errors', async () => {
    const loadClient = vi
      .fn<PostHogAnalyticsClientLoader>()
      .mockRejectedValue(new Error('network unavailable'))
    const result = createPostHogAnalyticsProvider(
      { VITE_POSTHOG_KEY: 'phc_project_key' },
      { loadClient },
    )

    void result.provider.track({
      name: 'output_opened',
      properties: { surface: 'output' },
    })

    await flushMicrotasks()

    expect(loadClient).toHaveBeenCalledTimes(1)
  })

  it('does not cache injected browser analytics environments', async () => {
    const unconfiguredClient = createMockPostHogClient()
    const configuredClient = createMockPostHogClient()

    const unconfiguredAnalytics = createBrowserAnalyticsForEnv(
      {},
      { client: unconfiguredClient },
    )

    await unconfiguredAnalytics.track('app_loaded', {
      route: '/',
      surface: 'operator',
    })

    const configuredAnalytics = createBrowserAnalyticsForEnv(
      { VITE_POSTHOG_KEY: 'phc_project_key' },
      { client: configuredClient },
    )

    await configuredAnalytics.track('app_loaded', {
      route: '/',
      surface: 'operator',
    })

    expect(unconfiguredClient.init).not.toHaveBeenCalled()
    expect(unconfiguredClient.capture).not.toHaveBeenCalled()
    expect(configuredClient.init).toHaveBeenCalledWith(
      'phc_project_key',
      createPostHogInitConfig(defaultPostHogHost),
    )
    expect(configuredClient.capture).toHaveBeenCalledWith('app_loaded', {
      route: '/',
      surface: 'operator',
    })
  })
})

function createMockPostHogClient() {
  return {
    capture: vi.fn<PostHogAnalyticsClient['capture']>(),
    init: vi.fn<PostHogAnalyticsClient['init']>(),
  } satisfies PostHogAnalyticsClient
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

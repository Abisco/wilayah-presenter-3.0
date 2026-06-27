import { describe, expect, it } from 'vitest'

import {
  AnalyticsPayloadError,
  createAnalytics,
  createAnalyticsEvent,
  createNoopAnalyticsProvider,
  createRecordingAnalyticsProvider,
  sanitizeAnalyticsProperties,
  sanitizeAnalyticsRoute,
} from './analytics'

describe('analytics services', () => {
  it('captures reviewed events through a provider-neutral boundary', async () => {
    const provider = createRecordingAnalyticsProvider()
    const analytics = createAnalytics(provider)

    await analytics.track('workspace_invitation_created', {
      delivery: 'email',
      role: 'workspace_viewer',
      workspaceId: 'workspace_1',
    })

    expect(provider.events).toEqual([
      {
        name: 'workspace_invitation_created',
        properties: {
          delivery: 'email',
          role: 'workspace_viewer',
          workspaceId: 'workspace_1',
        },
      },
    ])
  })

  it('keeps no-op analytics safe when unconfigured', async () => {
    const analytics = createAnalytics(createNoopAnalyticsProvider())

    await expect(
      analytics.track('app_loaded', {
        route: '/browse',
        surface: 'operator',
      }),
    ).resolves.toBeUndefined()
  })

  it('drops analytics provider and payload failures without blocking callers', async () => {
    const failingAnalytics = createAnalytics({
      track() {
        throw new Error('provider unavailable')
      },
    })
    const recordingProvider = createRecordingAnalyticsProvider()
    const recordingAnalytics = createAnalytics(recordingProvider)

    await expect(
      failingAnalytics.track('feedback_submitted', { surface: 'operator' }),
    ).resolves.toBeUndefined()
    await expect(
      recordingAnalytics.track('feedback_submitted', { email: 'member@example.com' }),
    ).resolves.toBeUndefined()
    expect(recordingProvider.events).toEqual([])
  })

  it('rejects private analytics property names and values', () => {
    expect(() =>
      createAnalyticsEvent('feedback_submitted', {
        feedbackBody: 'Please add more content.',
      }),
    ).toThrow(AnalyticsPayloadError)
    expect(() =>
      createAnalyticsEvent('workspace_invitation_created', {
        route: '/workspaces/invite?token=wp_invite_secret',
      }),
    ).toThrow(AnalyticsPayloadError)
    expect(() =>
      createAnalyticsEvent('workspace_request_submitted', {
        route: '/workspaces',
        workspaceId: 'workspace_1',
      }),
    ).not.toThrow()
  })

  it('sanitizes primitive properties and routes predictably', () => {
    expect(
      sanitizeAnalyticsProperties({
        attempted: true,
        count: 2,
        ignored: undefined,
        route: ' /workspaces/invite ',
      }),
    ).toEqual({
      attempted: true,
      count: 2,
      route: '/workspaces/invite',
    })
    expect(sanitizeAnalyticsRoute('/workspaces/invite?token=wp_invite_secret')).toBe(
      '/workspaces/invite',
    )
    expect(sanitizeAnalyticsRoute('https://example.com/path')).toBe('/')
  })
})

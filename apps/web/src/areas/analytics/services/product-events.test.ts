import { describe, expect, it } from 'vitest'

import { createAnalytics, createRecordingAnalyticsProvider } from './analytics'
import {
  trackAppLoaded,
  trackBackgroundAssetReviewed,
  trackBackgroundAssetSubmitted,
  trackFeedbackSubmitted,
  trackOutputOpened,
  trackPresentationModeChanged,
  trackProgramCreated,
  trackWorkspaceInvitationCreated,
  trackWorkspaceRequestReviewed,
  trackWorkspaceRequestSubmitted,
} from './product-events'

describe('product analytics events', () => {
  it('captures the first reviewed product events without private fields', async () => {
    const provider = createRecordingAnalyticsProvider()
    const analytics = createAnalytics(provider)

    await trackAppLoaded(analytics, {
      route: '/workspaces?token=wp_invite_secret',
      surface: 'workspace_settings',
    })
    await trackFeedbackSubmitted(analytics, {
      delivery: 'backend',
      kind: 'bug',
      outputLook: 'lower-third',
      presentationMode: 'source-browse',
      route: '/?debug=1',
      surface: 'operator',
    })
    await trackWorkspaceRequestSubmitted(analytics, {
      route: '/workspaces',
      status: 'new',
    })
    await trackWorkspaceRequestReviewed(analytics, {
      decision: 'approve',
      status: 'approved',
    })
    await trackWorkspaceInvitationCreated(analytics, {
      delivery: 'email',
      role: 'workspace_editor',
    })
    await trackProgramCreated(analytics, {
      hasDateLabel: true,
      sectionCount: 2,
    })
    await trackBackgroundAssetSubmitted(analytics, {
      outputLookCount: 2,
      status: 'review_pending',
      storage: 'admin-upload',
    })
    await trackBackgroundAssetReviewed(analytics, {
      decision: 'approve',
      status: 'approved_public',
    })
    await trackOutputOpened(analytics, {
      route: '/output?access_token=secret',
      trigger: 'route',
    })
    await trackPresentationModeChanged(analytics, {
      mode: 'playlist',
      previousMode: 'source-browse',
      trigger: 'mode_toggle',
    })

    expect(provider.events).toEqual([
      {
        name: 'app_loaded',
        properties: {
          route: '/workspaces',
          surface: 'workspace_settings',
        },
      },
      {
        name: 'feedback_submitted',
        properties: {
          delivery: 'backend',
          kind: 'bug',
          outputLook: 'lower-third',
          presentationMode: 'source-browse',
          route: '/',
          surface: 'operator',
        },
      },
      {
        name: 'workspace_request_submitted',
        properties: {
          route: '/workspaces',
          status: 'new',
          surface: 'workspace_settings',
        },
      },
      {
        name: 'workspace_request_reviewed',
        properties: {
          decision: 'approve',
          status: 'approved',
          surface: 'admin_page',
        },
      },
      {
        name: 'workspace_invitation_created',
        properties: {
          delivery: 'email',
          role: 'workspace_editor',
          surface: 'workspace_settings',
        },
      },
      {
        name: 'program_created',
        properties: {
          hasDateLabel: true,
          sectionCount: 2,
          surface: 'programs',
        },
      },
      {
        name: 'background_asset_submitted',
        properties: {
          outputLookCount: 2,
          status: 'review_pending',
          storage: 'admin-upload',
          surface: 'admin_page',
        },
      },
      {
        name: 'background_asset_reviewed',
        properties: {
          decision: 'approve',
          status: 'approved_public',
          surface: 'admin_page',
        },
      },
      {
        name: 'output_opened',
        properties: {
          route: '/output',
          surface: 'output',
          trigger: 'route',
        },
      },
      {
        name: 'presentation_mode_changed',
        properties: {
          mode: 'playlist',
          previousMode: 'source-browse',
          surface: 'operator',
          trigger: 'mode_toggle',
        },
      },
    ])

    expect(JSON.stringify(provider.events)).not.toContain('wp_invite_secret')
    expect(JSON.stringify(provider.events)).not.toContain('access_token')
    expect(JSON.stringify(provider.events)).not.toContain('member@example.com')
    expect(JSON.stringify(provider.events)).not.toContain('Downtown Center')
  })
})

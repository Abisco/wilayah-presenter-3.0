import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MaintainerConsoleView } from './maintainer-console-page'
import type { MaintainerConsoleViewProps } from './maintainer-console-page'
import { createEmptyBackgroundAssetIntakeFormState } from '../services/background-asset-intake'
import { createEmptyBackgroundAssetRuleFormState } from '../services/background-asset-rules'

describe('MaintainerConsoleView', () => {
  it('renders corpus diagnostics by default without output chrome', () => {
    const html = renderToStaticMarkup(
      <MaintainerConsoleView
        {...createProps()}
        state={{
          status: 'ready',
          overview: {
            totalRows: 3,
            generatedAtIso: '2026-06-24T19:00:00.000Z',
            moderationStateCounts: [{ id: 'approved_public', count: 3 }],
            sourceKindCounts: [{ id: 'duas_org', count: 1 }],
            workKindCounts: [{ id: 'ziyarat', count: 1 }],
          },
          items: [
            {
              id: 'ziyarat:ashura:line:133',
              sourceKind: 'duas_org',
              workKind: 'ziyarat',
              workTitle: 'Ziyarat Ashura',
              passageKind: 'ziyarat_line_group',
              referenceLabel: 'Instruction 133',
              sortKey: '133',
              language: 'ar',
              moderationState: 'approved_public',
              textPreview: 'You may then prostrate yourself',
              payloadPreview: '{ "work": "Ziyarat Ashura" }',
            },
          ],
        }}
      />,
    )

    expect(html).toContain('Platform console')
    expect(html).toContain('Maintainer console sections')
    expect(html).toContain('Corpus')
    expect(html).toContain('Platform')
    expect(html).toContain('Content Intake')
    expect(html).toContain('Backgrounds')
    expect(html).toContain('Feedback')
    expect(html).toContain('maintainer-console-corpus-panel')
    expect(html).toContain('Ziyarat Ashura')
    expect(html).toContain('Instruction 133')
    expect(html).not.toContain('Downtown Center')
    expect(html).not.toContain('Output went blank')
    expect(html).not.toContain('Local fallback message')
    expect(html).not.toContain('Beta Ashura Review Pack')
    expect(html).not.toContain('Ashura Dome')
    expect(html).not.toContain('Add asset metadata')
    expect(html).not.toContain('Live output')
  })

  it('renders platform admin requests and audit events in the platform tab', () => {
    const html = renderToStaticMarkup(
      <MaintainerConsoleView {...createProps()} initialTab="platform" />,
    )

    expect(html).toContain('Workspace requests')
    expect(html).toContain('Audit events')
    expect(html).toContain('Downtown Center')
    expect(html).toContain('downtown-center')
    expect(html).toContain('Approve request')
    expect(html).toContain('Reject')
    expect(html).toContain('first workspace admin')
    expect(html).toContain('workspace_1')
    expect(html).not.toContain('Backend feedback')
    expect(html).not.toContain('Output went blank')
  })

  it('renders content intake details in the content intake tab', () => {
    const html = renderToStaticMarkup(
      <MaintainerConsoleView {...createProps()} initialTab="intake" />,
    )

    expect(html).toContain('Content intake')
    expect(html).toContain('Beta Ashura Review Pack')
    expect(html).toContain('Ready For Review: 1')
    expect(html).toContain('Translator when applicable')
    expect(html).not.toContain('Ashura Dome')
    expect(html).not.toContain('Output went blank')
  })

  it('renders background asset review controls in the backgrounds tab', () => {
    const html = renderToStaticMarkup(
      <MaintainerConsoleView {...createProps()} initialTab="backgrounds" />,
    )

    expect(html).toContain('Background assets')
    expect(html).toContain('Add asset metadata')
    expect(html).toContain('Image editor')
    expect(html).toContain('Choose image')
    expect(html).toContain('Image URL')
    expect(html).toContain('Search tags')
    expect(html).toContain('Rendering defaults')
    expect(html).toContain('Lower-third safe')
    expect(html).toContain('Optional source details')
    expect(html).toContain('Advanced rendering settings')
    expect(html).toContain('Save for review')
    expect(html).toContain('Recommendation rules')
    expect(html).toContain('Content kind: Ziyarat')
    expect(html).toContain('Add recommendation rule')
    expect(html).toContain('Search approved assets')
    expect(html).toContain('Choose approved asset')
    expect(html).toContain('Suggested mappings')
    expect(html).toContain('Ziyarat Ashura')
    expect(html).toContain('Fine-tune manually')
    expect(html).toContain('Save recommendation rule')
    expect(html).toContain('Review note')
    expect(html).toContain('Approve')
    expect(html).toContain('Reject')
    expect(html).toContain('Ashura Dome')
    expect(html).not.toContain('Beta Ashura Review Pack')
    expect(html).not.toContain('Output went blank')
  })

  it('renders backend and local fallback feedback in the feedback tab', () => {
    const html = renderToStaticMarkup(
      <MaintainerConsoleView {...createProps()} initialTab="feedback" />,
    )

    expect(html).toContain('Backend feedback')
    expect(html).toContain('Local fallback feedback')
    expect(html).toContain('Output went blank')
    expect(html).toContain('Local fallback message')
    expect(html).not.toContain('Beta Ashura Review Pack')
    expect(html).not.toContain('Ashura Dome')
  })
})

function createProps(): MaintainerConsoleViewProps {
  const appContext = {
    schemaVersion: 1,
    appVersion: '0.0.0-test',
    appSurface: 'operator',
    route: '/',
    path: '/',
    userAgent: 'vitest',
    language: 'en',
    viewport: {
      width: 1280,
      height: 720,
    },
    presentationMode: 'source-browse',
    outputLook: 'lower-third',
    createdAtIso: '2026-06-24T19:00:00.000Z',
  } as const

  return {
    adminState: {
      status: 'ready',
      workspaceRequests: [
        {
          id: 'request_1',
          requesterUserId: 'user_1',
          requestedWorkspaceName: 'Downtown Center',
          status: 'new',
          contact: 'user@example.com',
          message: 'Please approve this workspace.',
          createdAt: '2026-06-24T19:00:00.000Z',
          updatedAt: '2026-06-24T19:00:00.000Z',
        },
      ],
      backendFeedbackReports: [
        {
          id: 'report_1',
          appContext,
          clientReportId: 'feedback:client:1',
          contact: '',
          createdAt: '2026-06-24T19:00:00.000Z',
          kind: 'bug',
          message: 'Output went blank',
          reproductionSteps: '',
          status: 'new',
          updatedAt: '2026-06-24T19:00:00.000Z',
        },
      ],
      auditEvents: [
        {
          id: 'audit_1',
          actorUserId: 'admin_1',
          kind: 'workspace_requested',
          target: { type: 'workspace', id: 'workspace_1' },
          createdAt: '2026-06-24T19:00:00.000Z',
        },
      ],
    },
    backgroundAssetForm: createEmptyBackgroundAssetIntakeFormState(),
    backgroundAssetRuleForm: {
      ...createEmptyBackgroundAssetRuleFormState(),
      assetId: 'background:uploaded:ashura-dome',
      targetType: 'content_kind',
      targetValue: 'ziyarat',
      reason: 'Use reviewed Ashura artwork for ziyarat screens.',
    },
    backgroundAssetRuleSubmissionState: {
      status: 'idle',
    },
    backgroundAssetReviewNotes: {
      'background:uploaded:dua-soft-pattern': 'Readable with dark overlay.',
    },
    backgroundAssetReviewSubmissionState: {
      status: 'idle',
    },
    backgroundAssetSubmissionState: {
      status: 'idle',
    },
    backgroundAssetState: {
      status: 'ready',
      assets: [
        {
          id: 'background:uploaded:ashura-dome',
          title: 'Ashura Dome',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/ashura-dome.jpg',
          tags: [
            {
              id: 'template-tag:karbala-ashura',
              label: 'Karbala / Ashura',
              category: 'event',
            },
          ],
          source: {
            label: 'Local photographer',
            license: 'Used with permission',
          },
          recommendedOverlay: 'dark',
          moderationState: 'approved_public',
          allowedOutputLooks: ['full', 'lower-third'],
          createdAt: '2026-06-24T19:00:00.000Z',
          updatedAt: '2026-06-24T19:00:00.000Z',
        },
        {
          id: 'background:uploaded:dua-soft-pattern',
          title: 'Dua Soft Pattern',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/dua-soft-pattern.jpg',
          tags: [
            {
              id: 'template-tag:dua',
              label: 'Dua',
              category: 'ritual',
            },
          ],
          source: {
            label: 'Local design study',
            license: 'Internal review',
          },
          recommendedOverlay: 'dark',
          moderationState: 'review_pending',
          allowedOutputLooks: ['full'],
          createdAt: '2026-06-24T19:00:00.000Z',
          updatedAt: '2026-06-24T19:00:00.000Z',
        },
      ],
      rules: [
        {
          id: 'background-rule:kind:ziyarat:background-uploaded-ashura-dome',
          assetId: 'background:uploaded:ashura-dome',
          target: { type: 'content_kind', kind: 'ziyarat' },
          priority: 10,
          createdAt: '2026-06-24T19:00:00.000Z',
          updatedAt: '2026-06-24T19:00:00.000Z',
        },
      ],
    },
    contentIntakeState: {
      status: 'ready',
      reviewableKinds: ['dua', 'hadith', 'noha'],
      requiredMetadata: ['source label', 'translator when applicable'],
      packages: [
        {
          id: 'content-import-package:beta-ashura:v1',
          title: 'Beta Ashura Review Pack',
          sourceKind: 'duas_org',
          sourceName: 'Duas.org',
          sourceUrl: 'https://www.duas.org/ziyarat-imam-hussain-ashura.html',
          importedAt: '2026-06-26T02:00:00.000Z',
          contentKinds: ['ziyarat', 'hadith'],
          reviewStatus: 'ready_for_review',
          targetModerationState: 'review_pending',
          itemCount: 149,
          validationIssueCount: 0,
          publishableItemCount: 0,
          createdAt: '2026-06-26T02:00:00.000Z',
          updatedAt: '2026-06-26T02:05:00.000Z',
        },
      ],
    },
    filters: {
      moderationState: 'approved_public',
      sourceKind: 'all',
      term: '',
      workKind: 'all',
    },
    localFeedbackReports: [
      {
        schemaVersion: 1,
        id: 'feedback:local',
        kind: 'bug',
        message: 'Local fallback message',
        contact: '',
        reproductionSteps: '',
        appContext,
        createdAtIso: '2026-06-24T19:00:00.000Z',
      },
    ],
    onBackgroundAssetFormChange() {},
    onBackgroundAssetRuleFormChange() {},
    onBackgroundAssetRuleSubmit(event) {
      event.preventDefault()
    },
    onBackgroundAssetReview() {},
    onBackgroundAssetReviewNoteChange() {},
    onBackgroundAssetSubmit(event) {
      event.preventDefault()
    },
    onFiltersChange() {},
    onRefresh() {},
    onSubmit() {},
    onWorkspaceRequestApprove() {},
    onWorkspaceRequestReject() {},
    onWorkspaceRequestReviewFormChange() {},
    state: {
      status: 'loading',
      message: 'Loading',
    },
    workspaceRequestReviewForms: {},
    workspaceRequestReviewSubmissionState: {
      status: 'idle',
    },
  }
}

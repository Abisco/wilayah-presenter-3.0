import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MaintainerConsoleView } from './maintainer-console-page'
import type { MaintainerConsoleViewProps } from './maintainer-console-page'

describe('MaintainerConsoleView', () => {
  it('renders corpus diagnostics and local feedback without output chrome', () => {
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

    expect(html).toContain('Corpus console')
    expect(html).toContain('Ziyarat Ashura')
    expect(html).toContain('Instruction 133')
    expect(html).toContain('Feedback')
    expect(html).toContain('Local fallback message')
    expect(html).not.toContain('Live output')
  })
})

function createProps(): MaintainerConsoleViewProps {
  return {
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
        appContext: {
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
        },
        createdAtIso: '2026-06-24T19:00:00.000Z',
      },
    ],
    onFiltersChange() {},
    onRefresh() {},
    onSubmit() {},
    state: {
      status: 'loading',
      message: 'Loading',
    },
  }
}

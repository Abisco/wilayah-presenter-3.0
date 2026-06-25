import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ProgramPrepView } from './program-prep-page'
import type { ProgramPrepViewProps } from './program-prep-page'

describe('ProgramPrepView', () => {
  it('renders Programs, sections, and existing content refs', () => {
    const html = renderToStaticMarkup(
      <ProgramPrepView
        {...createProps()}
        state={{
          status: 'ready',
          workspace: {
            id: 'workspace_1',
            name: 'Downtown Center',
            slug: 'downtown-center',
            approvalStatus: 'approved',
            createdAt: '2026-06-24T12:00:00.000Z',
            updatedAt: '2026-06-24T12:00:00.000Z',
          },
          programs: [
            {
              id: 'program_1',
              workspaceId: 'workspace_1',
              title: 'Thursday Night Amaal',
              status: 'draft',
              dateLabel: 'Thursday',
              createdByUserId: 'user_1',
              createdAt: '2026-06-24T12:00:00.000Z',
              updatedAt: '2026-06-24T12:00:00.000Z',
            },
          ],
          selectedProgramId: 'program_1',
          sections: [
            {
              id: 'section_1',
              programId: 'program_1',
              kind: 'dua_ziyarat',
              title: 'Dua and Ziyarat',
              sortKey: '010',
            },
          ],
          entriesBySectionId: {
            section_1: [
              {
                id: 'entry_1',
                sectionId: 'section_1',
                title: 'Dua Kumayl',
                content: {
                  type: 'corpus_item',
                  corpusItemId: 'dua:kumayl',
                  contentKind: 'dua',
                },
                sortKey: '010',
              },
            ],
          },
        }}
      />,
    )

    expect(html).toContain('Programs')
    expect(html).toContain('Downtown Center')
    expect(html).toContain('Thursday Night Amaal')
    expect(html).toContain('Dua and Ziyarat')
    expect(html).toContain('Corpus: dua:kumayl')
    expect(html).toContain('Add existing content')
    expect(html).not.toContain('Live output')
  })

  it('renders signed-out gating without Program forms', () => {
    const html = renderToStaticMarkup(
      <ProgramPrepView {...createProps()} state={{ status: 'signed-out' }} />,
    )

    expect(html).toContain('Sign in required')
    expect(html).not.toContain('Create Program')
  })
})

function createProps(): ProgramPrepViewProps {
  return {
    entryForm: {
      contentId: '',
      contentKind: 'dua',
      note: '',
      outputLookOverride: '',
      sectionId: '',
      sortKey: '010',
      sourceType: 'corpus_item',
      title: '',
    },
    onEntryFormChange() {},
    onEntrySubmit(event) {
      event.preventDefault()
    },
    onProgramFormChange() {},
    onProgramSelect() {},
    onProgramSubmit(event) {
      event.preventDefault()
    },
    onRefresh() {},
    onSectionFormChange() {},
    onSectionSubmit(event) {
      event.preventDefault()
    },
    programForm: {
      dateLabel: '',
      title: '',
    },
    sectionForm: {
      kind: 'announcements',
      sortKey: '010',
      title: '',
    },
    state: {
      status: 'loading',
      message: 'Loading Programs...',
    },
  }
}

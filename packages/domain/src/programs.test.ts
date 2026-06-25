import { describe, expect, it } from 'vitest'

import {
  canPrepareProgram,
  createProgramBreadcrumb,
  createWorkspaceAccessContext,
  sortProgramSectionEntries,
  sortProgramSections,
} from './index'
import type {
  Program,
  ProgramSection,
  ProgramSectionEntry,
  WorkspaceMembership,
} from './index'

describe('program domain contracts', () => {
  it('sorts sections and entries by stable sort keys', () => {
    expect(
      sortProgramSections([
        createSection({ id: 'section_2', sortKey: '020' }),
        createSection({ id: 'section_1', sortKey: '010' }),
      ]).map((section) => section.id),
    ).toEqual(['section_1', 'section_2'])

    expect(
      sortProgramSectionEntries([
        createEntry({ id: 'entry_2', sortKey: '020' }),
        createEntry({ id: 'entry_1', sortKey: '010' }),
      ]).map((entry) => entry.id),
    ).toEqual(['entry_1', 'entry_2'])
  })

  it('allows active workspace editors to prepare draft programs', () => {
    const access = createWorkspaceAccessContext({
      userId: 'user_1',
      grants: [],
      memberships: [createMembership({ role: 'workspace_editor' })],
    })

    expect(canPrepareProgram({ access, program: createProgram() })).toBe(true)
    expect(
      canPrepareProgram({
        access,
        program: createProgram({ status: 'archived' }),
      }),
    ).toBe(false)
  })

  it('creates operator breadcrumbs without confusing Programs with playlists', () => {
    expect(
      createProgramBreadcrumb({
        program: createProgram({ title: 'Thursday Night Amaal' }),
        section: createSection({ title: 'Dua / Ziyarat' }),
        entry: createEntry({ title: 'Dua Kumayl' }),
      }),
    ).toEqual({
      programTitle: 'Thursday Night Amaal',
      sectionTitle: 'Dua / Ziyarat',
      itemTitle: 'Dua Kumayl',
    })
  })
})

function createProgram(overrides: Partial<Program> = {}): Program {
  return {
    id: 'program_1',
    workspaceId: 'workspace_1',
    title: 'Thursday Night Amaal',
    status: 'draft',
    createdByUserId: 'user_1',
    createdAt: '2026-06-24T19:00:00.000Z',
    updatedAt: '2026-06-24T19:00:00.000Z',
    ...overrides,
  }
}

function createSection(overrides: Partial<ProgramSection> = {}): ProgramSection {
  return {
    id: 'section_1',
    programId: 'program_1',
    kind: 'dua_ziyarat',
    title: 'Dua / Ziyarat',
    sortKey: '010',
    ...overrides,
  }
}

function createEntry(overrides: Partial<ProgramSectionEntry> = {}): ProgramSectionEntry {
  return {
    id: 'entry_1',
    sectionId: 'section_1',
    title: 'Dua Kumayl',
    content: {
      type: 'corpus_item',
      corpusItemId: 'dua:kumayl',
      contentKind: 'dua',
    },
    sortKey: '010',
    ...overrides,
  }
}

function createMembership(
  overrides: Partial<WorkspaceMembership> = {},
): WorkspaceMembership {
  return {
    workspaceId: 'workspace_1',
    userId: 'user_1',
    role: 'workspace_viewer',
    status: 'active',
    ...overrides,
  }
}

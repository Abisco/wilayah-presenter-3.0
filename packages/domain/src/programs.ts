import type { ContentKind, OutputLookKind } from './index'
import type { WorkspaceAccessContext } from './workspaces'
import { canPrepareWorkspaceContent } from './workspaces'

export const programStatuses = ['draft', 'ready', 'archived'] as const

export type ProgramStatus = (typeof programStatuses)[number]

export const programSectionKinds = [
  'announcements',
  'nohas',
  'marsiyas',
  'matam',
  'quran',
  'dua_ziyarat',
  'lecture_notes',
  'custom',
] as const

export type ProgramSectionKind = (typeof programSectionKinds)[number]

export type ProgramEntryContentRef =
  | {
      type: 'corpus_item'
      corpusItemId: string
      contentKind: ContentKind
    }
  | {
      type: 'saved_announcement'
      savedAnnouncementId: string
      contentKind: 'announcement' | 'custom_text' | 'lecture_note'
    }
  | {
      type: 'saved_recitation_set'
      savedRecitationSetId: string
      contentKind: 'noha' | 'matam' | 'marshiya' | 'qasida'
    }

export interface Program {
  id: string
  workspaceId: string
  title: string
  status: ProgramStatus
  createdByUserId: string
  createdAt: string
  updatedAt: string
  dateLabel?: string
}

export interface ProgramSection {
  id: string
  programId: string
  kind: ProgramSectionKind
  title: string
  sortKey: string
}

export interface ProgramSectionEntry {
  id: string
  sectionId: string
  title: string
  content: ProgramEntryContentRef
  sortKey: string
  outputLookOverride?: OutputLookKind
  note?: string
}

export interface ProgramBreadcrumb {
  programTitle: string
  sectionTitle?: string
  itemTitle?: string
}

export function sortProgramSections(
  sections: readonly ProgramSection[],
): readonly ProgramSection[] {
  return [...sections].sort(compareProgramSortKeys)
}

export function sortProgramSectionEntries(
  entries: readonly ProgramSectionEntry[],
): readonly ProgramSectionEntry[] {
  return [...entries].sort(compareProgramSortKeys)
}

export function canPrepareProgram({
  access,
  program,
}: {
  access: WorkspaceAccessContext
  program: Program
}): boolean {
  return (
    program.status !== 'archived' &&
    canPrepareWorkspaceContent(access, program.workspaceId)
  )
}

export function createProgramBreadcrumb({
  entry,
  program,
  section,
}: {
  entry?: ProgramSectionEntry
  program: Program
  section?: ProgramSection
}): ProgramBreadcrumb {
  return {
    programTitle: program.title,
    ...(section ? { sectionTitle: section.title } : {}),
    ...(entry ? { itemTitle: entry.title } : {}),
  }
}

function compareProgramSortKeys(
  left: { id: string; sortKey: string },
  right: { id: string; sortKey: string },
): number {
  return left.sortKey.localeCompare(right.sortKey) || left.id.localeCompare(right.id)
}

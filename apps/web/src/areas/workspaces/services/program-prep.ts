import type { ContentKind, ProgramEntryContentRef } from '@wilayah/domain'

export const programEntrySourceTypes = [
  'corpus_item',
  'saved_announcement',
  'saved_recitation_set',
] as const satisfies readonly ProgramEntryContentRef['type'][]

export type ProgramEntrySourceType = (typeof programEntrySourceTypes)[number]

export interface ProgramEntryContentRefInput {
  contentId: string
  contentKind: ContentKind
  sourceType: ProgramEntrySourceType
}

const contentKindsBySourceType: Record<ProgramEntrySourceType, readonly ContentKind[]> = {
  corpus_item: [
    'quran_verse',
    'hadith',
    'dua',
    'ziyarat',
    'noha',
    'matam',
    'marshiya',
    'qasida',
  ],
  saved_announcement: ['announcement', 'custom_text', 'lecture_note'],
  saved_recitation_set: ['noha', 'matam', 'marshiya', 'qasida'],
}

export function getProgramEntryContentKindOptions(
  sourceType: ProgramEntrySourceType,
): readonly ContentKind[] {
  return contentKindsBySourceType[sourceType]
}

export function getDefaultContentKindForEntrySource(
  sourceType: ProgramEntrySourceType,
): ContentKind {
  return contentKindsBySourceType[sourceType][0] ?? 'custom_text'
}

export function createProgramEntryContentRef(
  input: ProgramEntryContentRefInput,
): ProgramEntryContentRef {
  if (input.sourceType === 'corpus_item') {
    return {
      type: 'corpus_item',
      corpusItemId: input.contentId,
      contentKind: input.contentKind,
    }
  }

  if (input.sourceType === 'saved_announcement') {
    return {
      type: 'saved_announcement',
      savedAnnouncementId: input.contentId,
      contentKind: input.contentKind as 'announcement' | 'custom_text' | 'lecture_note',
    }
  }

  return {
    type: 'saved_recitation_set',
    savedRecitationSetId: input.contentId,
    contentKind: input.contentKind as 'noha' | 'matam' | 'marshiya' | 'qasida',
  }
}

export function createNextProgramSortKey(itemCount: number): string {
  return String((itemCount + 1) * 10).padStart(3, '0')
}

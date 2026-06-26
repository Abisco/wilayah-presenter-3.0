import type { CorpusContentItem } from '@wilayah/domain'

import {
  createAlKafiKnowledgeChapterFixtures,
  createReviewedDuaZiyaratFixtures,
  createZiyaratAshuraFixtures,
} from '../corpus'
import { quranVerseToCorpusItem } from '../corpus/quran-corpus-repository'
import { createQuranFullDataSet } from '../quran'
import type { CloudCorpusItemRow } from './cloud-corpus-rows'
import { createCloudCorpusItemRows } from './cloud-corpus-rows'

export interface CreatePhaseFiveTwoCorpusSeedItemsInput {
  quranFullData?: unknown
}

export function createPhaseFiveTwoCorpusSeedItems(
  input: CreatePhaseFiveTwoCorpusSeedItemsInput = {},
): readonly CorpusContentItem[] {
  return [
    ...createQuranSeedItems(input.quranFullData),
    ...createZiyaratAshuraFixtures(),
    ...createAlKafiKnowledgeChapterFixtures(),
  ]
}

export function createPhaseFiveTwoCorpusSeedRows(
  input: CreatePhaseFiveTwoCorpusSeedItemsInput = {},
): readonly CloudCorpusItemRow[] {
  return createCloudCorpusItemRows(createPhaseFiveTwoCorpusSeedItems(input))
}

export function createReviewedDuaZiyaratCorpusSeedItems(): readonly CorpusContentItem[] {
  return createReviewedDuaZiyaratFixtures()
}

export function createReviewedDuaZiyaratCorpusSeedRows(): readonly CloudCorpusItemRow[] {
  return createCloudCorpusItemRows(createReviewedDuaZiyaratCorpusSeedItems())
}

export function createCloudCorpusSeedSql(rows: readonly CloudCorpusItemRow[]): string {
  if (!rows.length) {
    return '-- No corpus rows to seed.\n'
  }

  const values = rows.map(createSeedSqlValueTuple).join(',\n')

  return [
    'insert into public.corpus_items (',
    '  id,',
    '  source_kind,',
    '  work_kind,',
    '  work_title,',
    '  passage_kind,',
    '  reference_label,',
    '  sort_key,',
    '  language,',
    '  moderation_state,',
    '  search_text,',
    '  payload',
    ') values',
    values,
    'on conflict (id) do update',
    'set source_kind = excluded.source_kind,',
    '    work_kind = excluded.work_kind,',
    '    work_title = excluded.work_title,',
    '    passage_kind = excluded.passage_kind,',
    '    reference_label = excluded.reference_label,',
    '    sort_key = excluded.sort_key,',
    '    language = excluded.language,',
    '    moderation_state = excluded.moderation_state,',
    '    search_text = excluded.search_text,',
    '    payload = excluded.payload;',
    '',
  ].join('\n')
}

function createQuranSeedItems(quranFullData: unknown): readonly CorpusContentItem[] {
  if (quranFullData === undefined) {
    return []
  }

  return createQuranFullDataSet(quranFullData).verses.map(quranVerseToCorpusItem)
}

function createSeedSqlValueTuple(row: CloudCorpusItemRow): string {
  return `(${[
    toSqlText(row.id),
    toSqlText(row.sourceKind),
    toSqlText(row.workKind),
    toSqlText(row.workTitle),
    toSqlText(row.passageKind),
    toSqlText(row.referenceLabel),
    toSqlText(row.sortKey),
    toSqlNullableText(row.language),
    toSqlText(row.moderationState),
    toSqlText(row.searchText),
    `${toSqlText(JSON.stringify(row.payload))}::jsonb`,
  ].join(', ')})`
}

function toSqlNullableText(value: string | null): string {
  return value === null ? 'null' : toSqlText(value)
}

function toSqlText(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

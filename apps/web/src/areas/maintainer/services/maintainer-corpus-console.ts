import type {
  CorpusPassageKind,
  CorpusWorkKind,
  ModerationState,
  SourceKind,
} from '@wilayah/domain'

export interface MaintainerCorpusRepository {
  getOverview(): Promise<MaintainerCorpusOverview>
  search(
    input: MaintainerCorpusSearchInput,
  ): Promise<readonly MaintainerCorpusItemPreview[]>
}

export interface MaintainerCorpusSearchInput {
  limit?: number
  moderationState?: ModerationState | 'all'
  sourceKind?: SourceKind | 'all'
  term?: string
  workKind?: CorpusWorkKind | 'all'
}

export interface MaintainerCorpusRow {
  id: string
  sourceKind: SourceKind
  workKind: CorpusWorkKind
  workTitle: string
  passageKind: CorpusPassageKind
  referenceLabel: string
  sortKey: string
  language: string | null
  moderationState: ModerationState
  searchText: string
  createdAt?: string
  updatedAt?: string
  payload?: unknown
}

export interface MaintainerCorpusOverview {
  totalRows: number
  generatedAtIso: string
  moderationStateCounts: readonly MaintainerCorpusCount[]
  sourceKindCounts: readonly MaintainerCorpusCount[]
  workKindCounts: readonly MaintainerCorpusCount[]
}

export interface MaintainerCorpusCount {
  id: string
  count: number
}

export interface MaintainerCorpusItemPreview {
  id: string
  sourceKind: SourceKind
  workKind: CorpusWorkKind
  workTitle: string
  passageKind: CorpusPassageKind
  referenceLabel: string
  sortKey: string
  language: string | null
  moderationState: ModerationState
  textPreview: string
  updatedAt?: string
  payloadPreview: string
}

const defaultPreviewLimit = 50
const maxPayloadPreviewCharacters = 3_500
const maxTextPreviewCharacters = 180

export function createMaintainerCorpusOverview(
  rows: readonly MaintainerCorpusRow[],
  now = new Date(),
): MaintainerCorpusOverview {
  return {
    totalRows: rows.length,
    generatedAtIso: now.toISOString(),
    moderationStateCounts: countBy(rows, (row) => row.moderationState),
    sourceKindCounts: countBy(rows, (row) => row.sourceKind),
    workKindCounts: countBy(rows, (row) => row.workKind),
  }
}

export function filterMaintainerCorpusRows(
  rows: readonly MaintainerCorpusRow[],
  input: MaintainerCorpusSearchInput,
): readonly MaintainerCorpusItemPreview[] {
  const normalizedTerm = normalizeTerm(input.term ?? '')
  const limit = input.limit ?? defaultPreviewLimit

  return rows
    .filter((row) => matchesFilter(row, input, normalizedTerm))
    .slice(0, limit)
    .map(maintainerCorpusRowToPreview)
}

export function maintainerCorpusRowToPreview(
  row: MaintainerCorpusRow,
): MaintainerCorpusItemPreview {
  return {
    id: row.id,
    sourceKind: row.sourceKind,
    workKind: row.workKind,
    workTitle: row.workTitle,
    passageKind: row.passageKind,
    referenceLabel: row.referenceLabel,
    sortKey: row.sortKey,
    language: row.language,
    moderationState: row.moderationState,
    textPreview: truncateText(row.searchText, maxTextPreviewCharacters),
    ...(row.updatedAt ? { updatedAt: row.updatedAt } : {}),
    payloadPreview: createPayloadPreview(row.payload),
  }
}

function matchesFilter(
  row: MaintainerCorpusRow,
  input: MaintainerCorpusSearchInput,
  normalizedTerm: string,
): boolean {
  if (
    input.sourceKind &&
    input.sourceKind !== 'all' &&
    row.sourceKind !== input.sourceKind
  ) {
    return false
  }

  if (input.workKind && input.workKind !== 'all' && row.workKind !== input.workKind) {
    return false
  }

  if (
    input.moderationState &&
    input.moderationState !== 'all' &&
    row.moderationState !== input.moderationState
  ) {
    return false
  }

  if (!normalizedTerm) {
    return true
  }

  return [
    row.id,
    row.workTitle,
    row.referenceLabel,
    row.sourceKind,
    row.workKind,
    row.searchText,
  ].some((value) => normalizeTerm(value).includes(normalizedTerm))
}

function countBy(
  rows: readonly MaintainerCorpusRow[],
  readKey: (row: MaintainerCorpusRow) => string,
): readonly MaintainerCorpusCount[] {
  const counts = new Map<string, number>()

  for (const row of rows) {
    const key = readKey(row)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return [...counts.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id))
}

function createPayloadPreview(payload: unknown): string {
  if (payload === undefined) {
    return 'Payload not loaded for this row.'
  }

  return truncateText(JSON.stringify(payload, null, 2), maxPayloadPreviewCharacters)
}

function normalizeTerm(value: string): string {
  return value.trim().toLocaleLowerCase()
}

function truncateText(value: string, maxCharacters: number): string {
  const compactValue = value.replace(/\s+/g, ' ').trim()

  return compactValue.length > maxCharacters
    ? `${compactValue.slice(0, maxCharacters - 1)}...`
    : compactValue
}

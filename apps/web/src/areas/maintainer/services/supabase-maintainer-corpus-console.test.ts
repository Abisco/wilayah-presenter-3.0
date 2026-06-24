import { describe, expect, it } from 'vitest'

import { createSupabaseMaintainerCorpusRepository } from './supabase-maintainer-corpus-console'
import type { MaintainerCorpusRow } from './maintainer-corpus-console'

type SupabaseMaintainerClient = Parameters<
  typeof createSupabaseMaintainerCorpusRepository
>[0]

describe('supabase maintainer corpus console repository', () => {
  it('uses backend counts for overview totals', async () => {
    const client = createClientDouble([
      createRow({ id: 'quran:1', workKind: 'quran', sourceKind: 'quran' }),
      createRow({ id: 'quran:2', workKind: 'quran', sourceKind: 'quran' }),
      createRow({
        id: 'ziyarat:1',
        workKind: 'ziyarat',
        sourceKind: 'duas_org',
      }),
    ])
    const repository = createSupabaseMaintainerCorpusRepository(client)

    await expect(repository.getOverview()).resolves.toMatchObject({
      totalRows: 3,
      workKindCounts: [
        { id: 'quran', count: 2 },
        { id: 'ziyarat', count: 1 },
      ],
    })
    expect(client.selectedColumns()).toEqual(expect.arrayContaining(['id']))
    expect(client.selectedColumns()).not.toContain(expect.stringContaining('payload'))
  })

  it('applies search filters and returns payload previews', async () => {
    const repository = createSupabaseMaintainerCorpusRepository(
      createClientDouble([
        createRow({ id: 'quran:1', searchText: 'Al-Fatihah opener' }),
        createRow({
          id: 'ziyarat:1',
          searchText: 'Ziyarat Ashura prostrate yourself',
          workKind: 'ziyarat',
          payload: {
            work: {
              title: 'Ziyarat Ashura',
            },
          },
        }),
      ]),
    )

    const results = await repository.search({
      term: 'prostrate',
      workKind: 'ziyarat',
    })

    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ id: 'ziyarat:1' })
    expect(results[0]?.payloadPreview).toContain('Ziyarat Ashura')
  })
})

function createClientDouble(
  rows: readonly MaintainerCorpusRow[],
): SupabaseMaintainerClient & { selectedColumns: () => readonly string[] } {
  const selectedColumns: string[] = []

  return {
    from(table: 'corpus_items') {
      expect(table).toBe('corpus_items')

      return {
        select(columns: string, options?: SelectOptions) {
          selectedColumns.push(columns)
          return new QueryDouble(rows, columns, options)
        },
      }
    },
    selectedColumns: () => selectedColumns,
  }
}

interface SelectOptions {
  count?: string
  head?: boolean
}

class QueryDouble {
  private readonly eqFilters: Array<{ column: string; value: string }> = []
  private readonly ilikeFilters: Array<{ column: string; pattern: string }> = []
  private readonly rows: readonly MaintainerCorpusRow[]
  private readonly columns: string
  private readonly options: SelectOptions | undefined
  private limitCount = Number.POSITIVE_INFINITY

  constructor(
    rows: readonly MaintainerCorpusRow[],
    columns: string,
    options?: SelectOptions,
  ) {
    this.rows = rows
    this.columns = columns
    this.options = options
  }

  eq(column: string, value: string): QueryDouble {
    this.eqFilters.push({ column, value })
    return this
  }

  ilike(column: string, pattern: string): QueryDouble {
    this.ilikeFilters.push({ column, pattern })
    return this
  }

  limit(count: number): QueryDouble {
    this.limitCount = count
    return this
  }

  order(): QueryDouble {
    return this
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.resolve()).then(onfulfilled, onrejected)
  }

  private resolve(): QueryResult {
    const includePayload = this.columns.includes('payload')
    const matchingRows = this.rows
      .filter((row) => this.matchesEqFilters(row))
      .filter((row) => this.matchesIlikeFilters(row))

    if (this.options?.head) {
      return {
        count: matchingRows.length,
        data: null,
        error: null,
      }
    }

    const filteredRows = matchingRows.slice(0, this.limitCount)

    return {
      data: filteredRows.map((row) => rowToDatabaseRow(row, includePayload)),
      error: null,
    }
  }

  private matchesEqFilters(row: MaintainerCorpusRow): boolean {
    return this.eqFilters.every(
      (filter) => readDatabaseColumn(row, filter.column) === filter.value,
    )
  }

  private matchesIlikeFilters(row: MaintainerCorpusRow): boolean {
    return this.ilikeFilters.every((filter) => {
      const normalizedPattern = filter.pattern.replaceAll('%', '').toLocaleLowerCase()
      return readDatabaseColumn(row, filter.column)
        .toLocaleLowerCase()
        .includes(normalizedPattern)
    })
  }
}

interface QueryResult {
  count?: number | null
  data: unknown
  error: Error | null
}

function createRow(overrides: Partial<MaintainerCorpusRow> = {}): MaintainerCorpusRow {
  return {
    id: 'corpus:item',
    sourceKind: 'duas_org',
    workKind: 'ziyarat',
    workTitle: 'Ziyarat Ashura',
    passageKind: 'ziyarat_line_group',
    referenceLabel: 'Line 1',
    sortKey: '001',
    language: 'ar',
    moderationState: 'approved_public',
    searchText: 'Ziyarat Ashura',
    ...overrides,
  }
}

function rowToDatabaseRow(row: MaintainerCorpusRow, includePayload: boolean) {
  return {
    id: row.id,
    source_kind: row.sourceKind,
    work_kind: row.workKind,
    work_title: row.workTitle,
    passage_kind: row.passageKind,
    reference_label: row.referenceLabel,
    sort_key: row.sortKey,
    language: row.language,
    moderation_state: row.moderationState,
    search_text: row.searchText,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
    ...(includePayload ? { payload: row.payload } : {}),
  }
}

function readDatabaseColumn(row: MaintainerCorpusRow, column: string): string {
  if (column === 'source_kind') {
    return row.sourceKind
  }

  if (column === 'work_kind') {
    return row.workKind
  }

  if (column === 'moderation_state') {
    return row.moderationState
  }

  if (column === 'search_text') {
    return row.searchText
  }

  return ''
}

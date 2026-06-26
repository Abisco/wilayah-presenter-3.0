import { describe, expect, it } from 'vitest'

import {
  createAlKafiKnowledgeChapterFixtures,
  createCloudCorpusItemRow,
} from '@wilayah/data'
import type { CloudCorpusItemRow } from '@wilayah/data/browser'
import { guestCorpusAccess } from '@wilayah/domain'

import { createSupabaseCorpusRepository } from './supabase-presenter-corpus-library'

type SupabaseCorpusClient = Parameters<typeof createSupabaseCorpusRepository>[0]

describe('supabase presenter corpus repository', () => {
  it('normalizes Arabic search terms before querying backend search text', async () => {
    const row = createCloudCorpusItemRow(createAlKafiKnowledgeChapterFixtures()[0]!)
    const client = createClientDouble([row])
    const repository = createSupabaseCorpusRepository(client)

    const results = await repository.search(
      {
        term: 'قَالَ رَسُولُ الله',
      },
      guestCorpusAccess,
    )

    expect(client.ilikePatterns()).toContain('%قال رسول الله%')
    expect(results).toMatchObject([
      {
        item: {
          id: row.id,
        },
        matchedFields: ['source_text'],
      },
    ])
  })
})

function createClientDouble(
  rows: readonly CloudCorpusItemRow[],
): SupabaseCorpusClient & { ilikePatterns: () => readonly string[] } {
  const ilikePatterns: string[] = []

  return {
    from(table: 'corpus_items') {
      expect(table).toBe('corpus_items')

      return {
        select() {
          return new QueryDouble(rows, ilikePatterns)
        },
      }
    },
    ilikePatterns: () => ilikePatterns,
  }
}

class QueryDouble {
  private readonly eqFilters: Array<{ column: string; value: string }> = []
  private readonly ilikePatterns: string[]
  private readonly rows: readonly CloudCorpusItemRow[]
  private ilikeFilter: { column: string; pattern: string } | null = null
  private inFilter: { column: string; values: readonly string[] } | null = null
  private limitCount = Number.POSITIVE_INFINITY

  constructor(rows: readonly CloudCorpusItemRow[], ilikePatterns: string[]) {
    this.rows = rows
    this.ilikePatterns = ilikePatterns
  }

  eq(column: string, value: string): QueryDouble {
    this.eqFilters.push({ column, value })
    return this
  }

  ilike(column: string, pattern: string): QueryDouble {
    this.ilikeFilter = { column, pattern }
    this.ilikePatterns.push(pattern)
    return this
  }

  in(column: string, values: readonly string[]): QueryDouble {
    this.inFilter = { column, values }
    return this
  }

  limit(count: number): QueryDouble {
    this.limitCount = count
    return this
  }

  maybeSingle(): Promise<QueryResult> {
    const [row] = this.resolveRows()

    return Promise.resolve({
      data: row ? rowToDatabaseRow(row) : null,
      error: null,
    })
  }

  order(): QueryDouble {
    return this
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve({
      data: this.resolveRows().slice(0, this.limitCount).map(rowToDatabaseRow),
      error: null,
    }).then(onfulfilled, onrejected)
  }

  private resolveRows(): readonly CloudCorpusItemRow[] {
    return this.rows
      .filter((row) =>
        this.eqFilters.every(
          (filter) => readDatabaseColumn(row, filter.column) === filter.value,
        ),
      )
      .filter((row) => {
        if (!this.inFilter) {
          return true
        }

        return this.inFilter.values.includes(
          readDatabaseColumn(row, this.inFilter.column),
        )
      })
      .filter((row) => {
        if (!this.ilikeFilter) {
          return true
        }

        const term = this.ilikeFilter.pattern.replaceAll('%', '').toLocaleLowerCase()

        return readDatabaseColumn(row, this.ilikeFilter.column)
          .toLocaleLowerCase()
          .includes(term)
      })
  }
}

interface QueryResult {
  data: unknown
  error: Error | null
}

function rowToDatabaseRow(row: CloudCorpusItemRow) {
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
    payload: row.payload,
  }
}

function readDatabaseColumn(row: CloudCorpusItemRow, column: string): string {
  switch (column) {
    case 'id':
      return row.id
    case 'source_kind':
      return row.sourceKind
    case 'work_kind':
      return row.workKind
    case 'moderation_state':
      return row.moderationState
    case 'search_text':
      return row.searchText
    default:
      throw new Error(`Unsupported test column: ${column}`)
  }
}

import { describe, expect, it } from 'vitest'

import {
  createCloudCorpusSeedSql,
  createPhaseFiveTwoCorpusSeedRows,
} from './cloud-corpus-seed'

describe('cloud corpus seed', () => {
  it('creates Phase 5.2 seed rows for non-Quran corpus when full Quran data is omitted', () => {
    const rows = createPhaseFiveTwoCorpusSeedRows()

    expect(rows).toHaveLength(149)
    expect(rows.map((row) => row.workKind)).toEqual(
      expect.arrayContaining(['ziyarat', 'hadith']),
    )
    expect(rows.every((row) => row.moderationState === 'approved_public')).toBe(true)
  })

  it('creates deterministic upsert SQL for Supabase corpus rows', () => {
    const row = createPhaseFiveTwoCorpusSeedRows()[0]!
    const sql = createCloudCorpusSeedSql([
      {
        ...row,
        searchText: "Ziyarat Ashura O'Hussain",
      },
    ])

    expect(sql).toContain('insert into public.corpus_items')
    expect(sql).toContain("'Ziyarat Ashura O''Hussain'")
    expect(sql).toContain('::jsonb')
    expect(sql).toContain('on conflict (id) do update')
  })
})

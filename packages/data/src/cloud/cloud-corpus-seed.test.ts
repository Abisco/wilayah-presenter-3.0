import { describe, expect, it } from 'vitest'

import {
  createCloudCorpusSeedSql,
  createPhaseFiveTwoCorpusSeedRows,
  createReviewedDuaZiyaratCorpusSeedRows,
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

  it('creates approved public seed rows for the reviewed dua and ziyarat pack', () => {
    const rows = createReviewedDuaZiyaratCorpusSeedRows()
    const titles = [...new Set(rows.map((row) => row.workTitle))]

    expect(rows).toHaveLength(2932)
    expect(rows.every((row) => row.moderationState === 'approved_public')).toBe(true)
    expect(rows.every((row) => row.payload.work.owner.type === 'public')).toBe(true)
    expect(rows.every((row) => row.payload.work.source.usage === 'approved_public')).toBe(
      true,
    )
    expect(titles).toEqual([
      'Dua Kumayl',
      'Dua Tawassul',
      'Dua Jawshan al-Kabeer',
      'Dua al-Nudba',
      'Ziyarat Jamiah Kabeera',
      'Dua Mujeer',
      '12th Imam Dua',
      'Ziyarat Ale Yasin',
      'Dua Ahad',
    ])
  })
})

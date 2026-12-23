import { describe, expect, it } from 'vitest'

import { createDuaKumaylFixtures } from '@wilayah/data'
import { createZiyaratAshuraFixtures } from '@wilayah/data/browser'

import { corpusItemToPresenterContentItem } from './corpus-presenter-adapter'
import { isInstructionContent } from './library-instruction'
import { getLibraryTab } from './library-tabs'
import { createReviewPresenterCorpusLibrary } from './presenter-corpus-library'
import { buildPresenterContentPreviewText } from './presenter-preview-text'
import {
  getSequentialContentIdAt,
  parseSequentialContentId,
} from './sequential-content-id'

const ashura = createZiyaratAshuraFixtures().map((item) =>
  corpusItemToPresenterContentItem(item),
)
const kumayl = createDuaKumaylFixtures().map((item) =>
  corpusItemToPresenterContentItem(item),
)

function numbers(ids: readonly string[]): number[] {
  return ids.map((id) => parseSequentialContentId(id)?.number ?? Number.NaN)
}

describe('the dua data the console holds', () => {
  it('bundles Ziyarat Ashura and no other dua or ziyarat', async () => {
    const library = createReviewPresenterCorpusLibrary({ includeQuran: false })
    const works = new Set<string>()

    for (const term of ['Ziyarat', 'Dua', 'Kumayl', 'Tawassul', 'Jamia', 'Nudba']) {
      for (const result of await library.searchContent({ term, limit: 400 })) {
        if (result.item.kind === 'dua' || result.item.kind === 'ziyarat') {
          works.add(result.item.id.split(':passage:')[0] ?? result.item.id)
        }
      }
    }

    expect([...works]).toEqual(['ziyarat:ashura'])
  })

  it('has 140 contiguous Ashura lines whose ids the Duas list can page through', () => {
    expect(ashura).toHaveLength(140)
    expect(numbers(ashura.map((line) => line.id))).toEqual(
      Array.from({ length: 140 }, (_, index) => index + 1),
    )
    expect(getLibraryTab('duas').lookup.browse).toMatchObject({
      startContentId: ashura[0]?.id,
    })
    expect(getSequentialContentIdAt(ashura[139]!.id, 1)).toBe(
      'ziyarat:ashura:passage:141',
    )
    expect(getSequentialContentIdAt(ashura[0]!.id, -1)).toBeNull()
  })

  it('tells the four rubric lines apart from the dua lines', () => {
    const ids = ashura.filter(isInstructionContent).map((line) => line.id)

    expect(ids).toEqual(
      [107, 114, 124, 133].map(
        (n) => `ziyarat:ashura:passage:${String(n).padStart(3, '0')}`,
      ),
    )
  })

  it('gives every Ashura line its Arabic and English text, and the four rubric lines their instruction', () => {
    const rubrics = ashura.filter((line) =>
      line.segments.every((s) => s.role === 'instruction'),
    )

    expect(rubrics.map((line) => line.id)).toEqual([
      'ziyarat:ashura:passage:107',
      'ziyarat:ashura:passage:114',
      'ziyarat:ashura:passage:124',
      'ziyarat:ashura:passage:133',
    ])
    for (const line of ashura) {
      const text = buildPresenterContentPreviewText(line)

      expect(line.kind).toBe('ziyarat')
      expect(line.title).toMatch(
        rubrics.includes(line)
          ? /^Ziyarat Ashura - Instruction \d+$/
          : /^Ziyarat Ashura - Line \d+$/,
      )
      expect(line.source.workLabel).toBe('Ziyarat Ashura')
      expect(text.originalText.trim()).not.toBe('')

      if (rubrics.includes(line)) {
        expect(text.originalText).toMatch(/^You may then /)
      } else {
        expect(text.originalDirection).toBe('rtl')
        expect(text.translationText.trim()).not.toBe('')
      }
    }
  })

  it('shapes Dua Kumayl lines the same way, though only the cloud corpus holds them', () => {
    expect(kumayl.length).toBeGreaterThan(200)
    expect(numbers(kumayl.map((line) => line.id))).toEqual(
      Array.from({ length: kumayl.length }, (_, index) => index + 1),
    )
    expect(kumayl.every((line) => line.id.startsWith('dua:kumayl:passage:'))).toBe(true)
    expect(kumayl.every((line) => line.kind === 'dua')).toBe(true)

    const prayerLines = kumayl.filter((line) =>
      line.segments.some((s) => s.role === 'primary'),
    )

    expect(prayerLines.length).toBeGreaterThan(200)
    for (const line of prayerLines) {
      const text = buildPresenterContentPreviewText(line)

      expect(text.originalText.trim()).not.toBe('')
      expect(text.translationText.trim()).not.toBe('')
      expect(line.source.workLabel).toBe('Dua Kumayl')
    }
  })

  it('is claimed by the Duas tab by id, whichever work the pick comes from', () => {
    const { idPrefixes } = getLibraryTab('duas').lookup

    for (const id of [
      ashura[0]!.id,
      kumayl[0]!.id,
      'ziyarat:jamiah-kabeera:passage:001',
    ]) {
      expect(idPrefixes.some((prefix) => id.startsWith(prefix))).toBe(true)
    }
  })
})

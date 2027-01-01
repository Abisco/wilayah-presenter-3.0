import { describe, expect, it } from 'vitest'

import type { DSequence } from './corpus'
import { previewContent } from './text-preview-content'

const slide = (label: string, english: string, arabic = '') => ({
  label,
  gist: english,
  arabic,
  english,
  footerLeft: '',
  footerRight: `${label} of 2`,
})
const sequences: Record<string, DSequence> = {
  'quran:2': {
    id: 'quran:2',
    tab: 'quran',
    group: 'surah',
    title: '2. Al-Baqarah',
    arabicTitle: '',
    subtitle: 'The Cow, 286 verses',
    slides: [slide('2:254', 'one', 'ar1'), slide('2:255', 'two', 'ar2')],
  },
  'hadith:k': {
    id: 'hadith:k',
    tab: 'hadith',
    group: 'hadith',
    title: 'Al-Kafi, Book of Knowledge',
    arabicTitle: '',
    subtitle: '',
    slides: [slide('Hadith 3', 'matn', 'whole arabic')],
  },
}
const model = {
  lookup: (id: string) => sequences[id] as DSequence,
  queue: [{ id: 1, cursor: { sequenceId: 'quran:2', index: 1 } }],
  cursor: { sequenceId: 'quran:2', index: 1 },
  live: { sequenceId: 'quran:2', index: 1 },
  blank: false,
}

describe('previewContent', () => {
  it('gives the reference, Arabic, English and the state chips for a verse', () => {
    const content = previewContent(model, { cursor: { sequenceId: 'quran:2', index: 1 } })

    expect(content?.reference).toBe('Al-Baqarah · 2:255')
    expect(content?.arabic).toBe('ar2')
    expect(content?.english).toBe('two')
    expect(content?.chips.map((chip) => chip.text)).toEqual([
      'On air',
      'Selected',
      'In queue (#1)',
    ])
  })

  it('drops the On air chip while blanked and has no chips for another verse', () => {
    const content = previewContent(
      { ...model, blank: true },
      { cursor: { sequenceId: 'quran:2', index: 0 } },
    )

    expect(content?.chips).toEqual([])
  })

  it('shows a hadith as chapter, number and English matn with no Arabic', () => {
    const content = previewContent(model, {
      cursor: { sequenceId: 'hadith:k', index: 0 },
    })

    expect(content?.reference).toBe('Ch 1 · H3 · Al-Kafi')
    expect(content?.arabic).toBe('')
    expect(content?.english).toBe('matn')
  })

  it('says how many more slides a range holds', () => {
    const content = previewContent(model, {
      cursor: { sequenceId: 'quran:2', index: 0 },
      end: 1,
    })

    expect(content?.more).toBe('+ 1 more slide in this entry')
  })
})

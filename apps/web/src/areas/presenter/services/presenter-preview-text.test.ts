import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import {
  buildPresenterContentPreviewText,
  splitTitleReference,
} from './presenter-preview-text'

describe('presenter preview text', () => {
  it('surfaces Arabic original text and English translation separately', () => {
    const previewText = buildPresenterContentPreviewText(
      createContentItem({
        segments: [
          {
            direction: 'rtl',
            id: 'verse:arabic',
            language: 'ar',
            role: 'primary',
            text: 'آية 2:1',
          },
          {
            direction: 'ltr',
            id: 'verse:translation',
            language: 'en',
            role: 'translation',
            text: 'Translation 2:1',
          },
        ],
      }),
    )

    expect(previewText.originalText).toBe('آية 2:1')
    expect(previewText.originalDirection).toBe('rtl')
    expect(previewText.translationText).toBe('Translation 2:1')
    expect(previewText.hoverText).toContain('Arabic: آية 2:1')
    expect(previewText.hoverText).toContain('English: Translation 2:1')
  })

  it('uses primary source text before metadata for non-Arabic content', () => {
    const previewText = buildPresenterContentPreviewText(
      createContentItem({
        segments: [
          {
            direction: 'ltr',
            id: 'note',
            language: 'en',
            role: 'metadata',
            text: 'Book one',
          },
          {
            direction: 'ltr',
            id: 'source',
            language: 'en',
            role: 'primary',
            text: 'The original source line.',
          },
          {
            direction: 'ltr',
            id: 'translation',
            language: 'en',
            role: 'translation',
            text: 'The translated line.',
          },
        ],
      }),
    )

    expect(previewText.originalText).toBe('The original source line.')
    expect(previewText.translationText).toBe('The translated line.')
    expect(previewText.summaryText).toBe('The translated line.')
  })

  it('falls back to the original line when there is no translation', () => {
    const previewText = buildPresenterContentPreviewText(
      createContentItem({
        segments: [
          {
            direction: 'ltr',
            id: 'announcement',
            language: 'en',
            role: 'primary',
            text: 'Please move forward.',
          },
        ],
      }),
    )

    expect(previewText.originalText).toBe('Please move forward.')
    expect(previewText.translationText).toBe('')
    expect(previewText.summaryText).toBe('Please move forward.')
  })
})

function createContentItem(input: { segments: ContentItem['segments'] }): ContentItem {
  return {
    createdAt: '2026-06-27T00:00:00.000Z',
    id: 'content:preview',
    kind: 'quran_verse',
    moderationState: 'approved_public',
    segments: input.segments,
    source: {
      label: 'Quran 2:1',
      sourceKind: 'quran',
    },
    tags: [],
    title: 'Al-Baqarah 2:1',
    updatedAt: '2026-06-27T00:00:00.000Z',
  }
}

describe('splitTitleReference', () => {
  it('splits a trailing verse reference off the name', () => {
    expect(splitTitleReference('Al-Baqarah 2:255')).toEqual({
      name: 'Al-Baqarah',
      reference: '2:255',
    })
    expect(splitTitleReference('Al-Baqarah 2:255-257')).toEqual({
      name: 'Al-Baqarah',
      reference: '2:255-257',
    })
  })

  it('keeps the number of a hadith or other sequence title out of the shortened name', () => {
    expect(splitTitleReference('Al-Kafi - Hadith 5, Book 2, Chapter 1')).toEqual({
      name: 'Al-Kafi',
      reference: 'Hadith 5',
    })
    expect(splitTitleReference('Kumayl - Line 12')).toEqual({
      name: 'Kumayl',
      reference: 'Line 12',
    })
  })

  it('leaves a title with no reference whole', () => {
    expect(splitTitleReference('Parking notice')).toEqual({
      name: 'Parking notice',
      reference: null,
    })
  })
})

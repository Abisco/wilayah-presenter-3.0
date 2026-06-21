import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  buildPresentationFrame,
  defaultOutputLooks,
  validateFrameForLiveOutput,
} from './index'

describe('presenter frame builder', () => {
  it('turns mixed language content into render blocks with a source citation', () => {
    const content: ContentItem = {
      id: 'content_1',
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
      segments: [
        createTextSegment({
          id: 'arabic',
          role: 'primary',
          text: 'وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ',
          language: 'ar',
        }),
        createTextSegment({
          id: 'translation',
          role: 'translation',
          text: 'And say, My Lord, admit me with a worthy entrance.',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'quran',
        label: "Ali Quli Qara'i translation",
        translator: "Ali Quli Qara'i",
      },
      tags: [],
      moderationState: 'approved_public',
      createdAt: '2026-06-19T00:00:00.000Z',
      updatedAt: '2026-06-19T00:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    expect(frame.blocks.map((block) => block.type)).toEqual([
      'arabicLine',
      'translationLine',
      'sourceCitation',
    ])
    expect(validateFrameForLiveOutput(frame)).toEqual([])
  })

  it('keeps non-RTL primary text as a first-class render line', () => {
    const content: ContentItem = {
      id: 'custom_1',
      kind: 'custom_text',
      title: 'Lecture note',
      segments: [
        createTextSegment({
          id: 'primary',
          role: 'primary',
          text: 'Please move forward to make room.',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-19T00:00:00.000Z',
      updatedAt: '2026-06-19T00:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })

    expect(frame.blocks.map((block) => block.type)).toEqual([
      'primaryLine',
      'sourceCitation',
    ])
  })
})

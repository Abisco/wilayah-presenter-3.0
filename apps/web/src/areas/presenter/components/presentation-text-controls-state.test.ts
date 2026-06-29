import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  clearPresentationTextLayerMarks,
  getPresentationTextLayers,
  resetPresentationTextLayer,
  togglePresentationTextLayerMark,
  updatePresentationTextLayerPlainText,
} from './presentation-text-controls-state'

describe('presentation text control state', () => {
  it('surfaces source and readable layers separately', () => {
    const layers = getPresentationTextLayers(createContent())

    expect(layers.map((layer) => [layer.segmentId, layer.label, layer.group])).toEqual([
      ['content:arabic', 'Arabic / source', 'source'],
      ['content:translation', 'English / readable', 'readable'],
    ])
  })

  it('applies a mark only to the selected layer', () => {
    const content = createContent()
    const nextContent = togglePresentationTextLayerMark({
      codeUnitSelectionEnd: 9,
      codeUnitSelectionStart: 0,
      content,
      highlightColor: '#bde0fe',
      mark: 'highlight',
      segmentId: 'content:translation',
    })

    expect(nextContent.segments[0]?.presentationText).toBeUndefined()
    expect(nextContent.segments[1]?.presentationText).toEqual({
      plainText: 'Knowledge gives life',
      spans: [
        {
          id: 'span:highlight:1',
          start: 0,
          end: 9,
          marks: ['highlight'],
          highlightColor: '#bde0fe',
        },
      ],
    })
  })

  it('stores presentation-only text overrides without changing original text', () => {
    const content = createContent()
    const nextContent = updatePresentationTextLayerPlainText({
      content,
      plainText: 'Knowledge gives life to the heart',
      segmentId: 'content:translation',
    })

    expect(nextContent.segments[1]?.text).toBe('Knowledge gives life')
    expect(nextContent.segments[1]?.presentationText).toEqual({
      plainText: 'Knowledge gives life to the heart',
      spans: [],
    })
  })

  it('clears marks separately from resetting the prepared text', () => {
    const content = togglePresentationTextLayerMark({
      codeUnitSelectionEnd: 9,
      codeUnitSelectionStart: 0,
      content: updatePresentationTextLayerPlainText({
        content: createContent(),
        plainText: 'Knowledge gives life to the heart',
        segmentId: 'content:translation',
      }),
      mark: 'bold',
      segmentId: 'content:translation',
    })
    const cleared = clearPresentationTextLayerMarks({
      content,
      segmentId: 'content:translation',
    })
    const reset = resetPresentationTextLayer({
      content,
      segmentId: 'content:translation',
    })

    expect(cleared.segments[1]?.presentationText).toEqual({
      plainText: 'Knowledge gives life to the heart',
      spans: [],
    })
    expect(reset.segments[1]?.presentationText).toBeUndefined()
  })
})

function createContent(): ContentItem {
  return {
    id: 'content:item',
    kind: 'quran_verse',
    title: 'Test content',
    segments: [
      createTextSegment({
        id: 'content:arabic',
        role: 'primary',
        text: 'بِسْمِ الله',
        language: 'ar',
      }),
      createTextSegment({
        id: 'content:translation',
        role: 'translation',
        text: 'Knowledge gives life',
        language: 'en',
      }),
    ],
    source: {
      label: 'Test source',
      sourceKind: 'manual',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-28T00:00:00.000Z',
    updatedAt: '2026-06-28T00:00:00.000Z',
  }
}

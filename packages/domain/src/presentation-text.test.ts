import { describe, expect, it } from 'vitest'

import {
  createPresentationTextDocument,
  defaultPresentationHighlightColor,
  getPresentationTextGraphemes,
  getPresentationTextRuns,
  parsePresentationTextDocument,
} from './presentation-text'

describe('presentation text documents', () => {
  it('splits annotated text into grapheme-aware runs', () => {
    const result = createPresentationTextDocument({
      plainText: 'يا حسين',
      spans: [
        {
          id: 'span:bold',
          start: 0,
          end: 2,
          marks: ['bold'],
        },
        {
          id: 'span:highlight',
          start: 1,
          end: 4,
          marks: ['highlight'],
          highlightColor: '#ffe08a',
        },
      ],
    })

    expect(result.errors).toEqual([])
    expect(getPresentationTextRuns(result.document!)).toEqual([
      {
        text: 'ي',
        marks: ['bold'],
        spanIds: ['span:bold'],
      },
      {
        text: 'ا',
        marks: ['bold', 'highlight'],
        highlightColor: '#ffe08a',
        spanIds: ['span:bold', 'span:highlight'],
      },
      {
        text: ' ح',
        marks: ['highlight'],
        highlightColor: '#ffe08a',
        spanIds: ['span:highlight'],
      },
      {
        text: 'سين',
        marks: [],
        spanIds: [],
      },
    ])
  })

  it('uses grapheme offsets so marks do not split Arabic combining marks', () => {
    const text = 'بِسْمِ'
    const graphemes = getPresentationTextGraphemes(text)
    const result = createPresentationTextDocument({
      plainText: text,
      spans: [
        {
          id: 'span:first-word',
          start: 0,
          end: 3,
          marks: ['underline'],
        },
      ],
    })

    expect(graphemes).toEqual(['بِ', 'سْ', 'مِ'])
    expect(getPresentationTextRuns(result.document!)).toEqual([
      {
        text,
        marks: ['underline'],
        spanIds: ['span:first-word'],
      },
    ])
  })

  it('rejects empty, out-of-range, and unknown mark spans while keeping valid spans', () => {
    const result = parsePresentationTextDocument({
      plainText: 'Long translation text',
      spans: [
        {
          id: 'span:valid',
          start: 0,
          end: 4,
          marks: ['italic'],
        },
        {
          id: 'span:empty',
          start: 3,
          end: 3,
          marks: ['bold'],
        },
        {
          id: 'span:unknown',
          start: 5,
          end: 16,
          marks: ['blink'],
        },
        {
          id: 'span:out-of-range',
          start: 0,
          end: 999,
          marks: ['underline'],
        },
      ],
    })

    expect(result.document?.spans.map((span) => span.id)).toEqual(['span:valid'])
    expect(result.errors).toEqual([
      'span span:empty range must be non-empty and within plainText',
      'span 2 includes an unsupported mark',
      'span span:unknown must include at least one supported mark',
      'span span:out-of-range range must be non-empty and within plainText',
    ])
  })

  it('allows overlapping different marks and rejects conflicting highlights', () => {
    const result = parsePresentationTextDocument({
      plainText: 'Knowledge gives life to the heart.',
      spans: [
        {
          id: 'span:bold',
          start: 0,
          end: 9,
          marks: ['bold'],
        },
        {
          id: 'span:highlight',
          start: 5,
          end: 15,
          marks: ['highlight'],
          highlightColor: '#fff2a8',
        },
        {
          id: 'span:conflict',
          start: 7,
          end: 12,
          marks: ['highlight'],
          highlightColor: '#ff99aa',
        },
      ],
    })

    expect(result.document?.spans.map((span) => span.id)).toEqual([
      'span:bold',
      'span:highlight',
    ])
    expect(result.errors).toEqual([
      'span span:conflict highlight overlaps conflicting highlight span span:highlight',
    ])
  })

  it('uses the default highlight color in renderer runs', () => {
    const result = createPresentationTextDocument({
      plainText: 'Highlight me',
      spans: [
        {
          id: 'span:highlight',
          start: 0,
          end: 9,
          marks: ['highlight'],
        },
      ],
    })

    expect(getPresentationTextRuns(result.document!)[0]).toMatchObject({
      text: 'Highlight',
      marks: ['highlight'],
      highlightColor: defaultPresentationHighlightColor,
    })
  })
})

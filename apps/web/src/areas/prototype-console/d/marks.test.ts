import { describe, expect, it } from 'vitest'

import { paintMarks, snapToWords, splitSegments, type Mark } from './marks'

const english = (start: number, end: number, color: string): Mark => ({
  lang: 'english',
  start,
  end,
  color,
})

describe('paintMarks', () => {
  it('adds a mark without changing the text it covers', () => {
    expect(paintMarks([], { lang: 'english', start: 2, end: 5 }, '#f00')).toEqual([
      english(2, 5, '#f00'),
    ])
  })

  it('splits an older mark that the new range cuts through', () => {
    const next = paintMarks(
      [english(0, 10, '#f00')],
      { lang: 'english', start: 4, end: 6 },
      '#0f0',
    )

    expect(next).toEqual([
      english(0, 4, '#f00'),
      english(4, 6, '#0f0'),
      english(6, 10, '#f00'),
    ])
  })

  it('erases with a null colour and leaves the other language alone', () => {
    const arabic: Mark = { lang: 'arabic', start: 0, end: 3, color: '#00f' }

    expect(
      paintMarks(
        [english(0, 10, '#f00'), arabic],
        { lang: 'english', start: 0, end: 10 },
        null,
      ),
    ).toEqual([arabic])
  })
})

describe('splitSegments and snapToWords', () => {
  it('cuts text at mark and selection edges', () => {
    const parts = splitSegments('abcdef', [english(1, 3, '#f00')], { start: 4, end: 6 })

    expect(
      parts.map((part) => [part.start, part.end, part.color, part.selected]),
    ).toEqual([
      [0, 1, undefined, false],
      [1, 3, '#f00', false],
      [3, 4, undefined, false],
      [4, 6, undefined, true],
    ])
  })

  it('snaps a drag that lands mid-word to whole words', () => {
    expect(snapToWords('one two three', 5, 9)).toEqual({ start: 4, end: 13 })
  })
})

import { describe, expect, it } from 'vitest'

import { applyFormat, snapToWords, splitSegments, styleOver, type Mark } from './marks'

const english = (start: number, end: number, color: string): Mark => ({
  lang: 'english',
  start,
  end,
  color,
})

describe('applyFormat', () => {
  const range = { lang: 'english' as const, start: 2, end: 5 }

  it('adds a colour without changing the text it covers', () => {
    expect(applyFormat([], range, { color: '#f00' })).toEqual([english(2, 5, '#f00')])
  })

  it('keeps an older colour when bold is added over it, and splits at the edges', () => {
    const next = applyFormat([english(0, 10, '#f00')], range, { bold: true })

    expect(next).toEqual([
      english(0, 2, '#f00'),
      { ...english(2, 5, '#f00'), bold: true },
      english(5, 10, '#f00'),
    ])
  })

  it('removes only the style it names and drops marks that end up empty', () => {
    const start: Mark[] = [{ ...english(2, 5, '#f00'), underline: true }]

    expect(applyFormat(start, range, { color: null })).toEqual([
      { lang: 'english', start: 2, end: 5, underline: true },
    ])
    expect(applyFormat(start, range, { color: null, underline: false })).toEqual([])
  })

  it('merges neighbours that become identical and leaves the other language alone', () => {
    const arabic: Mark = { lang: 'arabic', start: 0, end: 3, color: '#00f' }
    const next = applyFormat([english(0, 2, '#f00'), arabic], range, { color: '#f00' })

    expect(next).toEqual([arabic, english(0, 5, '#f00')])
  })
})

describe('styleOver', () => {
  it('reports a style only when every word in the range has it', () => {
    const marks: Mark[] = [{ ...english(0, 4, '#f00'), bold: true }]

    expect(styleOver(marks, { lang: 'english', start: 0, end: 4 })).toMatchObject({
      bold: true,
      color: '#f00',
    })
    expect(styleOver(marks, { lang: 'english', start: 0, end: 8 }).bold).toBe(false)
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

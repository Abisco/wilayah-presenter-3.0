export type MarkLang = 'arabic' | 'english'

export interface MarkRange {
  lang: MarkLang
  start: number
  end: number
}

export interface Mark extends MarkRange {
  color: string
}

export interface Segment {
  start: number
  end: number
  color?: string | undefined
  selected: boolean
}

export const markPalette = [
  { label: 'Red', value: '#ff6b6b' },
  { label: 'Green', value: '#4ade80' },
  { label: 'Blue', value: '#60a5fa' },
  { label: 'Orange', value: '#fb923c' },
] as const

// Marks are ranges over the immutable library text. Painting replaces whatever the range covered; a null colour erases.
export function paintMarks(
  marks: readonly Mark[],
  range: MarkRange,
  color: string | null,
): Mark[] {
  const kept: Mark[] = []

  for (const mark of marks) {
    if (mark.lang !== range.lang || mark.end <= range.start || mark.start >= range.end) {
      kept.push(mark)
      continue
    }

    if (mark.start < range.start) kept.push({ ...mark, end: range.start })
    if (mark.end > range.end) kept.push({ ...mark, start: range.end })
  }

  if (color) kept.push({ ...range, color })

  return kept.sort((a, b) => a.lang.localeCompare(b.lang) || a.start - b.start)
}

export function splitSegments(
  text: string,
  marks: readonly Mark[],
  selection?: { start: number; end: number } | null,
): Segment[] {
  const cuts = new Set([0, text.length])

  for (const mark of marks) {
    cuts.add(Math.min(text.length, mark.start))
    cuts.add(Math.min(text.length, mark.end))
  }

  if (selection) {
    cuts.add(Math.min(text.length, selection.start))
    cuts.add(Math.min(text.length, selection.end))
  }

  const points = [...cuts].sort((a, b) => a - b)

  return points.slice(0, -1).map((start, index) => {
    const end = points[index + 1]!

    return {
      start,
      end,
      color: marks.find((mark) => mark.start <= start && mark.end >= end)?.color,
      selected: Boolean(selection && selection.start <= start && selection.end >= end),
    }
  })
}

export function wordsOf(text: string): { start: number; end: number }[] {
  return [...text.matchAll(/\S+/g)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }))
}

export function wordIndexAt(
  words: readonly { start: number; end: number }[],
  at: number,
) {
  const found = words.findIndex((word) => at < word.end)

  return found < 0 ? Math.max(0, words.length - 1) : found
}

export function snapToWords(text: string, start: number, end: number) {
  const words = wordsOf(text)

  if (words.length === 0) {
    return null
  }

  const first = words[wordIndexAt(words, start)]!
  const last = words[wordIndexAt(words, Math.max(start, end - 1))]!

  return { start: first.start, end: last.end }
}

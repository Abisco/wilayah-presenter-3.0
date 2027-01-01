export type MarkLang = 'arabic' | 'english'

export interface MarkRange {
  lang: MarkLang
  start: number
  end: number
}

export interface MarkStyle {
  color?: string | undefined
  bold?: boolean | undefined
  underline?: boolean | undefined
  italic?: boolean | undefined
}

export interface Mark extends MarkRange, MarkStyle {}

export interface Segment extends MarkStyle {
  start: number
  end: number
  selected: boolean
}

export const markPalette = [
  { label: 'Orange', value: '#cc5500' },
  { label: 'Green', value: '#00855f' },
  { label: 'Purple', value: '#a8409b' },
  { label: 'Blue', value: '#0072b2' },
] as const

export type StyleKey = 'bold' | 'underline' | 'italic'

// A change applied to a word range. `color: null` removes the colour; a flag set to false removes that style.
export interface MarkPatch extends Partial<Record<StyleKey, boolean>> {
  color?: string | null
}

const empty = (style: MarkStyle) =>
  !style.color && !style.bold && !style.underline && !style.italic

const same = (a: MarkStyle, b: MarkStyle) =>
  a.color === b.color &&
  Boolean(a.bold) === Boolean(b.bold) &&
  Boolean(a.underline) === Boolean(b.underline) &&
  Boolean(a.italic) === Boolean(b.italic)

// Marks are display-only ranges over the immutable library text. Applying a patch changes only the styles it names
// inside the range, splits older marks at the range edges, and merges neighbours that end up identical.
export function applyFormat(
  marks: readonly Mark[],
  range: MarkRange,
  patch: MarkPatch,
): Mark[] {
  const here = marks.filter((mark) => mark.lang === range.lang)
  const others = marks.filter((mark) => mark.lang !== range.lang)
  const cuts = new Set([range.start, range.end])

  for (const mark of here) {
    cuts.add(mark.start)
    cuts.add(mark.end)
  }

  const points = [...cuts].sort((a, b) => a - b)
  const pieces: Mark[] = []

  points.slice(0, -1).forEach((start, index) => {
    const end = points[index + 1]!
    const base = here.find((mark) => mark.start <= start && mark.end >= end)
    const style: MarkStyle = base
      ? {
          color: base.color,
          bold: base.bold,
          underline: base.underline,
          italic: base.italic,
        }
      : {}

    if (start >= range.start && end <= range.end) {
      if (patch.color !== undefined) style.color = patch.color ?? undefined
      if (patch.bold !== undefined) style.bold = patch.bold
      if (patch.underline !== undefined) style.underline = patch.underline
      if (patch.italic !== undefined) style.italic = patch.italic
    }

    if (!empty(style)) pieces.push({ lang: range.lang, start, end, ...style })
  })

  const merged: Mark[] = []

  for (const piece of pieces) {
    const last = merged[merged.length - 1]

    if (last && last.end === piece.start && same(last, piece)) last.end = piece.end
    else merged.push({ ...piece })
  }

  return [...others, ...merged].sort(
    (a, b) => a.lang.localeCompare(b.lang) || a.start - b.start,
  )
}

// What the words in a range already have, for pressed states: a style is "on" only if every word has it.
export type StyleState = Record<StyleKey, boolean> & { color: string }

export function styleOver(marks: readonly Mark[], range: MarkRange): StyleState {
  const parts = splitSegments(
    ' '.repeat(range.end),
    marks.filter((mark) => mark.lang === range.lang),
    null,
  ).filter((part) => part.start >= range.start && part.end <= range.end)
  const all = (key: StyleKey) => parts.length > 0 && parts.every((part) => part[key])
  const colours = new Set(parts.map((part) => part.color ?? ''))

  return {
    color: colours.size === 1 ? ([...colours][0] ?? '') : '',
    bold: all('bold'),
    underline: all('underline'),
    italic: all('italic'),
  }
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
    const mark = marks.find((entry) => entry.start <= start && entry.end >= end)

    return {
      start,
      end,
      color: mark?.color,
      bold: mark?.bold,
      underline: mark?.underline,
      italic: mark?.italic,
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

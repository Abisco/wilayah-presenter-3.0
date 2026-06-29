export const presentationTextMarks = ['bold', 'italic', 'underline', 'highlight'] as const

export type PresentationTextMark = (typeof presentationTextMarks)[number]

export const defaultPresentationHighlightColor = '#f6d365'

export interface PresentationTextSpan {
  id: string
  start: number
  end: number
  marks: readonly PresentationTextMark[]
  highlightColor?: string
}

export interface PresentationTextDocument {
  plainText: string
  spans: readonly PresentationTextSpan[]
}

export interface PresentationTextRun {
  text: string
  marks: readonly PresentationTextMark[]
  highlightColor?: string
  spanIds: readonly string[]
}

export interface PresentationTextRange {
  start: number
  end: number
}

interface PresentationTextGraphemeStyle {
  marks: Set<PresentationTextMark>
  highlightColor?: string
}

export interface PresentationTextParseResult {
  document: PresentationTextDocument | null
  errors: readonly string[]
}

export function parsePresentationTextDocument(
  value: unknown,
): PresentationTextParseResult {
  if (!isRecord(value) || typeof value.plainText !== 'string') {
    return {
      document: null,
      errors: ['document must include plainText'],
    }
  }

  const spansValue = Array.isArray(value.spans) ? value.spans : []
  const plainText = value.plainText
  const graphemeCount = getPresentationTextGraphemes(plainText).length
  const errors: string[] = []
  const parsedSpans: PresentationTextSpan[] = []

  spansValue.forEach((spanValue, index) => {
    const span = parsePresentationTextSpan(spanValue, index, graphemeCount, errors)

    if (span) {
      parsedSpans.push(span)
    }
  })

  return {
    document: {
      plainText,
      spans: rejectConflictingHighlightSpans(parsedSpans, errors),
    },
    errors,
  }
}

export function createPresentationTextDocument(input: {
  plainText: string
  spans?: readonly PresentationTextSpan[]
}): PresentationTextParseResult {
  return parsePresentationTextDocument({
    plainText: input.plainText,
    spans: input.spans ?? [],
  })
}

export function getPresentationTextRuns(
  document: PresentationTextDocument,
): readonly PresentationTextRun[] {
  const graphemes = getPresentationTextGraphemes(document.plainText)

  if (graphemes.length === 0) {
    return []
  }

  const runs: PresentationTextRun[] = []
  let currentRun: PresentationTextRun | null = null

  graphemes.forEach((grapheme, index) => {
    const activeSpans = document.spans.filter(
      (span) => span.start <= index && span.end > index,
    )
    const nextRun = createPresentationTextRun(grapheme, activeSpans)

    if (currentRun && presentationTextRunsCanMerge(currentRun, nextRun)) {
      currentRun = {
        ...currentRun,
        text: currentRun.text + grapheme,
      }
      runs[runs.length - 1] = currentRun
      return
    }

    currentRun = nextRun
    runs.push(currentRun)
  })

  return runs
}

export function getPresentationTextRangeFromCodeUnitSelection(
  plainText: string,
  selectionStart: number,
  selectionEnd: number,
): PresentationTextRange | null {
  const normalizedStart = clampCodeUnitOffset(
    Math.min(selectionStart, selectionEnd),
    plainText,
  )
  const normalizedEnd = clampCodeUnitOffset(
    Math.max(selectionStart, selectionEnd),
    plainText,
  )

  if (normalizedStart === normalizedEnd) {
    return null
  }

  const graphemes = getPresentationTextGraphemes(plainText)
  const start = getGraphemeIndexForCodeUnitStart(graphemes, normalizedStart)
  const end = getGraphemeIndexForCodeUnitEnd(graphemes, normalizedEnd)

  return end > start ? { start, end } : null
}

export function togglePresentationTextMark(input: {
  document: PresentationTextDocument
  range: PresentationTextRange
  mark: PresentationTextMark
  highlightColor?: string
}): PresentationTextDocument {
  const graphemes = getPresentationTextGraphemes(input.document.plainText)
  const range = normalizePresentationTextRange(input.range, graphemes.length)

  if (!range) {
    return input.document
  }

  const graphemeStyles = createPresentationTextGraphemeStyles(input.document)
  const highlightColor =
    input.mark === 'highlight'
      ? (readHexColor(input.highlightColor) ?? defaultPresentationHighlightColor)
      : undefined
  const removeMark = rangeHasPresentationTextMark({
    graphemeStyles,
    highlightColor,
    mark: input.mark,
    range,
  })

  for (let index = range.start; index < range.end; index += 1) {
    const style = graphemeStyles[index]

    if (!style) {
      continue
    }

    if (removeMark) {
      style.marks.delete(input.mark)
      if (input.mark === 'highlight') {
        delete style.highlightColor
      }
      continue
    }

    style.marks.add(input.mark)
    if (highlightColor) {
      style.highlightColor = highlightColor
    }
  }

  return createDocumentFromGraphemeStyles(input.document.plainText, graphemeStyles)
}

export function isPresentationTextMark(value: string): value is PresentationTextMark {
  return presentationTextMarks.includes(value as PresentationTextMark)
}

export function getPresentationTextGraphemes(text: string): readonly string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

    return Array.from(segmenter.segment(text), (segment) => segment.segment)
  }

  return Array.from(text)
}

function parsePresentationTextSpan(
  value: unknown,
  index: number,
  graphemeCount: number,
  errors: string[],
): PresentationTextSpan | null {
  if (!isRecord(value)) {
    errors.push(`span ${index} must be an object`)
    return null
  }

  const id = readNonEmptyString(value.id)
  const start = readInteger(value.start)
  const end = readInteger(value.end)
  const marks = parsePresentationTextMarks(value.marks, index, errors)
  const highlightColor = readHexColor(value.highlightColor)

  if (!id) {
    errors.push(`span ${index} must include id`)
  }

  if (start === null || end === null) {
    errors.push(`span ${id ?? index} must use integer start and end offsets`)
  } else if (start < 0 || end > graphemeCount || end <= start) {
    errors.push(`span ${id ?? index} range must be non-empty and within plainText`)
  }

  if (value.highlightColor !== undefined && !highlightColor) {
    errors.push(`span ${id ?? index} highlightColor must be a hex color`)
  }

  if (marks.length === 0) {
    errors.push(`span ${id ?? index} must include at least one supported mark`)
  }

  if (!id || start === null || end === null || marks.length === 0) {
    return null
  }

  if (start < 0 || end > graphemeCount || end <= start) {
    return null
  }

  return {
    id,
    start,
    end,
    marks,
    ...(highlightColor && marks.includes('highlight') ? { highlightColor } : {}),
  }
}

function parsePresentationTextMarks(
  value: unknown,
  spanIndex: number,
  errors: string[],
): readonly PresentationTextMark[] {
  if (!Array.isArray(value)) {
    errors.push(`span ${spanIndex} marks must be an array`)
    return []
  }

  const marks = new Set<PresentationTextMark>()

  value.forEach((mark) => {
    if (typeof mark === 'string' && isPresentationTextMark(mark)) {
      marks.add(mark)
      return
    }

    errors.push(`span ${spanIndex} includes an unsupported mark`)
  })

  return presentationTextMarks.filter((mark) => marks.has(mark))
}

function rejectConflictingHighlightSpans(
  spans: readonly PresentationTextSpan[],
  errors: string[],
): readonly PresentationTextSpan[] {
  const accepted: PresentationTextSpan[] = []

  spans.forEach((span) => {
    if (!span.marks.includes('highlight')) {
      accepted.push(span)
      return
    }

    const conflictingSpan = accepted.find(
      (candidate) =>
        candidate.marks.includes('highlight') &&
        spansOverlap(candidate, span) &&
        getHighlightColor(candidate) !== getHighlightColor(span),
    )

    if (conflictingSpan) {
      errors.push(
        `span ${span.id} highlight overlaps conflicting highlight span ${conflictingSpan.id}`,
      )
      return
    }

    accepted.push(span)
  })

  return accepted
}

function createPresentationTextRun(
  text: string,
  spans: readonly PresentationTextSpan[],
): PresentationTextRun {
  const marks = presentationTextMarks.filter((mark) =>
    spans.some((span) => span.marks.includes(mark)),
  )
  const highlightSpan = spans.find((span) => span.marks.includes('highlight'))

  return {
    text,
    marks,
    ...(highlightSpan ? { highlightColor: getHighlightColor(highlightSpan) } : {}),
    spanIds: spans.map((span) => span.id),
  }
}

function presentationTextRunsCanMerge(
  left: PresentationTextRun,
  right: PresentationTextRun,
): boolean {
  return (
    left.highlightColor === right.highlightColor &&
    arrayValuesEqual(left.marks, right.marks) &&
    arrayValuesEqual(left.spanIds, right.spanIds)
  )
}

function spansOverlap(left: PresentationTextSpan, right: PresentationTextSpan): boolean {
  return left.start < right.end && right.start < left.end
}

function normalizePresentationTextRange(
  range: PresentationTextRange,
  graphemeCount: number,
): PresentationTextRange | null {
  const start = Math.max(0, Math.min(range.start, range.end, graphemeCount))
  const end = Math.max(0, Math.min(Math.max(range.start, range.end), graphemeCount))

  return end > start ? { start, end } : null
}

function clampCodeUnitOffset(offset: number, plainText: string): number {
  if (!Number.isFinite(offset)) {
    return 0
  }

  return Math.max(0, Math.min(Math.round(offset), plainText.length))
}

function getGraphemeIndexForCodeUnitStart(
  graphemes: readonly string[],
  codeUnitOffset: number,
): number {
  let offset = 0

  for (let index = 0; index < graphemes.length; index += 1) {
    const nextOffset = offset + (graphemes[index]?.length ?? 0)

    if (codeUnitOffset < nextOffset) {
      return index
    }

    offset = nextOffset
  }

  return graphemes.length
}

function getGraphemeIndexForCodeUnitEnd(
  graphemes: readonly string[],
  codeUnitOffset: number,
): number {
  let offset = 0

  for (let index = 0; index < graphemes.length; index += 1) {
    const grapheme = graphemes[index] ?? ''
    const nextOffset = offset + grapheme.length

    if (codeUnitOffset <= offset) {
      return index
    }

    if (codeUnitOffset <= nextOffset) {
      return index + 1
    }

    offset = nextOffset
  }

  return graphemes.length
}

function createPresentationTextGraphemeStyles(
  document: PresentationTextDocument,
): PresentationTextGraphemeStyle[] {
  const graphemes = getPresentationTextGraphemes(document.plainText)
  const styles: PresentationTextGraphemeStyle[] = graphemes.map(() => ({
    marks: new Set<PresentationTextMark>(),
  }))

  document.spans.forEach((span) => {
    for (
      let index = Math.max(0, span.start);
      index < Math.min(span.end, styles.length);
      index += 1
    ) {
      const style = styles[index]

      if (!style) {
        continue
      }

      span.marks.forEach((mark) => style.marks.add(mark))
      if (span.marks.includes('highlight')) {
        style.highlightColor = getHighlightColor(span)
      }
    }
  })

  return styles
}

function rangeHasPresentationTextMark(input: {
  graphemeStyles: readonly {
    marks: ReadonlySet<PresentationTextMark>
    highlightColor?: string
  }[]
  highlightColor: string | undefined
  mark: PresentationTextMark
  range: PresentationTextRange
}): boolean {
  for (let index = input.range.start; index < input.range.end; index += 1) {
    const style = input.graphemeStyles[index]

    if (!style?.marks.has(input.mark)) {
      return false
    }

    if (
      input.mark === 'highlight' &&
      input.highlightColor &&
      style.highlightColor !== input.highlightColor
    ) {
      return false
    }
  }

  return true
}

function createDocumentFromGraphemeStyles(
  plainText: string,
  graphemeStyles: readonly {
    marks: ReadonlySet<PresentationTextMark>
    highlightColor?: string
  }[],
): PresentationTextDocument {
  const spans: PresentationTextSpan[] = []

  presentationTextMarks.forEach((mark) => {
    let start: number | null = null
    let highlightColor: string | undefined

    for (let index = 0; index <= graphemeStyles.length; index += 1) {
      const style = graphemeStyles[index]
      const active = Boolean(style?.marks.has(mark))
      const activeHighlightColor =
        mark === 'highlight' && active
          ? (style?.highlightColor ?? defaultPresentationHighlightColor)
          : undefined
      const shouldContinue =
        active &&
        start !== null &&
        (mark !== 'highlight' || activeHighlightColor === highlightColor)

      if (shouldContinue) {
        continue
      }

      if (start !== null) {
        spans.push({
          id: `span:${mark}:${spans.length + 1}`,
          start,
          end: index,
          marks: [mark],
          ...(highlightColor ? { highlightColor } : {}),
        })
        start = null
        highlightColor = undefined
      }

      if (active) {
        start = index
        highlightColor = activeHighlightColor
      }
    }
  })

  return (
    createPresentationTextDocument({
      plainText,
      spans,
    }).document ?? { plainText, spans: [] }
  )
}

function getHighlightColor(span: PresentationTextSpan): string {
  return span.highlightColor ?? defaultPresentationHighlightColor
}

function arrayValuesEqual(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length && left.every((value, index) => value === right[index])
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function readInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}

function readHexColor(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const normalized = value.trim().toLowerCase()

  return /^#[\da-f]{6}$/.test(normalized) ? normalized : null
}

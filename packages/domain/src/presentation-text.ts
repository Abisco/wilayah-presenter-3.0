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

import {
  createPresentationTextDocument,
  getPresentationTextRangeFromCodeUnitSelection,
  togglePresentationTextMark,
} from '@wilayah/domain'
import type {
  ContentItem,
  PresentationTextDocument,
  PresentationTextMark,
  PresentationTextRange,
  TextSegment,
} from '@wilayah/domain'

export interface PresentationTextLayer {
  direction: TextSegment['direction']
  group: 'source' | 'readable' | 'other'
  id: string
  label: string
  language: string
  originalText: string
  preparedText: PresentationTextDocument
  segmentId: string
}

export function getPresentationTextLayers(
  content: ContentItem | null,
): readonly PresentationTextLayer[] {
  if (!content) {
    return []
  }

  return content.segments
    .filter((segment) => segment.text.trim().length > 0)
    .map((segment, index) => createPresentationTextLayer(segment, index))
}

export function updatePresentationTextLayerPlainText(input: {
  content: ContentItem
  plainText: string
  segmentId: string
}): ContentItem {
  const document = createPresentationTextDocument({
    plainText: input.plainText,
  }).document

  if (!document) {
    return input.content
  }

  return updatePresentationTextLayerDocument({
    content: input.content,
    document,
    segmentId: input.segmentId,
  })
}

export function togglePresentationTextLayerMark(input: {
  codeUnitSelectionEnd: number
  codeUnitSelectionStart: number
  content: ContentItem
  highlightColor?: string
  mark: PresentationTextMark
  segmentId: string
}): ContentItem {
  const segment = input.content.segments.find(
    (candidate) => candidate.id === input.segmentId,
  )

  if (!segment) {
    return input.content
  }

  const document = getSegmentPresentationText(segment)
  const range = getPresentationTextRangeFromCodeUnitSelection(
    document.plainText,
    input.codeUnitSelectionStart,
    input.codeUnitSelectionEnd,
  )

  if (!range) {
    return input.content
  }

  return updatePresentationTextLayerDocument({
    content: input.content,
    document: togglePresentationTextMark({
      document,
      mark: input.mark,
      range,
      ...(input.highlightColor ? { highlightColor: input.highlightColor } : {}),
    }),
    segmentId: input.segmentId,
  })
}

export function resetPresentationTextLayer(input: {
  content: ContentItem
  segmentId: string
}): ContentItem {
  return updatePresentationTextLayerDocument({
    content: input.content,
    document: null,
    segmentId: input.segmentId,
  })
}

export function clearPresentationTextLayerMarks(input: {
  content: ContentItem
  segmentId: string
}): ContentItem {
  const segment = input.content.segments.find(
    (candidate) => candidate.id === input.segmentId,
  )

  if (!segment?.presentationText) {
    return input.content
  }

  const document = createPresentationTextDocument({
    plainText: segment.presentationText.plainText,
  }).document

  if (!document) {
    return input.content
  }

  return updatePresentationTextLayerDocument({
    content: input.content,
    document,
    segmentId: input.segmentId,
  })
}

export function hasPresentationTextLayerChanges(layer: PresentationTextLayer): boolean {
  return (
    layer.preparedText.plainText !== layer.originalText ||
    layer.preparedText.spans.length > 0
  )
}

export function getPresentationTextSelectionLabel(
  range: PresentationTextRange | null,
): string {
  if (!range) {
    return 'Select text'
  }

  const count = range.end - range.start

  return `${count} character${count === 1 ? '' : 's'} selected`
}

function createPresentationTextLayer(
  segment: TextSegment,
  index: number,
): PresentationTextLayer {
  const group = getPresentationTextLayerGroup(segment)

  return {
    direction: segment.direction,
    group,
    id: segment.id,
    label: getPresentationTextLayerLabel(segment, group, index),
    language: segment.language,
    originalText: segment.text,
    preparedText: getSegmentPresentationText(segment),
    segmentId: segment.id,
  }
}

function getSegmentPresentationText(segment: TextSegment): PresentationTextDocument {
  return (
    segment.presentationText ?? {
      plainText: segment.text,
      spans: [],
    }
  )
}

function updatePresentationTextLayerDocument(input: {
  content: ContentItem
  document: PresentationTextDocument | null
  segmentId: string
}): ContentItem {
  return {
    ...input.content,
    segments: input.content.segments.map((segment) => {
      if (segment.id !== input.segmentId) {
        return segment
      }

      const segmentWithoutPresentationText = removeSegmentPresentationText(segment)

      if (!input.document || isDefaultPresentationText(segment, input.document)) {
        return segmentWithoutPresentationText
      }

      return {
        ...segmentWithoutPresentationText,
        presentationText: input.document,
      }
    }),
  }
}

function removeSegmentPresentationText(segment: TextSegment): TextSegment {
  const nextSegment = { ...segment }

  delete nextSegment.presentationText

  return nextSegment
}

function isDefaultPresentationText(
  segment: TextSegment,
  document: PresentationTextDocument,
): boolean {
  return document.plainText === segment.text && document.spans.length === 0
}

function getPresentationTextLayerGroup(
  segment: TextSegment,
): PresentationTextLayer['group'] {
  if (
    segment.language.toLowerCase() === 'ar' ||
    (segment.direction === 'rtl' && segment.role !== 'translation')
  ) {
    return 'source'
  }

  if (
    segment.role === 'translation' ||
    segment.role === 'primary' ||
    segment.role === 'transliteration' ||
    segment.role === 'chorus' ||
    segment.role === 'response'
  ) {
    return 'readable'
  }

  return 'other'
}

function getPresentationTextLayerLabel(
  segment: TextSegment,
  group: PresentationTextLayer['group'],
  index: number,
): string {
  if (group === 'source') {
    return 'Arabic / source'
  }

  if (segment.role === 'translation') {
    return 'English / readable'
  }

  if (segment.role === 'primary') {
    return 'Main text'
  }

  if (segment.role === 'transliteration') {
    return 'Transliteration'
  }

  if (segment.role === 'chorus') {
    return 'Chorus'
  }

  if (segment.role === 'response') {
    return 'Response'
  }

  return `Text ${index + 1}`
}

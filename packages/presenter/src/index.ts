import type { ContentItem, OutputLook, OutputLookKind, RenderBlock } from '@wilayah/domain'

export interface PresentationFrame {
  contentId: string
  title: string
  look: OutputLook
  blocks: readonly RenderBlock[]
  safety: {
    allowsLoadingState: boolean
    maxVisibleTextLines: number
  }
}

export interface BuildPresentationFrameInput {
  content: ContentItem
  look: OutputLook
}

export const defaultOutputLooks: Record<OutputLookKind, OutputLook> = {
  full: {
    kind: 'full',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: false,
  },
  'presenter-left': {
    kind: 'presenter-left',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: false,
  },
  'lower-third': {
    kind: 'lower-third',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'lower-third-left': {
    kind: 'lower-third-left',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'transparent-key': {
    kind: 'transparent-key',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'alert-banner': {
    kind: 'alert-banner',
    textFitMode: 'bounded-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
}

export function buildPresentationFrame({
  content,
  look,
}: BuildPresentationFrameInput): PresentationFrame {
  return {
    contentId: content.id,
    title: content.title,
    look,
    blocks: [
      ...content.segments.map((segment) => segmentToRenderBlock(segment, content.kind)),
      {
        type: 'sourceCitation',
        id: `${content.id}:source`,
        label: content.source.label,
      },
    ],
    safety: {
      allowsLoadingState: false,
      maxVisibleTextLines: look.kind === 'alert-banner' ? 2 : 6,
    },
  }
}

export function validateFrameForLiveOutput(frame: PresentationFrame): readonly string[] {
  const violations: string[] = []

  if (frame.blocks.length === 0) {
    violations.push('frame must contain at least one render block')
  }

  if (frame.safety.allowsLoadingState) {
    violations.push('live output must not show loading states')
  }

  return violations
}

function segmentToRenderBlock(
  segment: ContentItem['segments'][number],
  contentKind: ContentItem['kind'],
): RenderBlock {
  if (segment.role === 'primary' && segment.direction === 'rtl') {
    return {
      type: 'arabicLine',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: 'rtl',
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  if (segment.role === 'translation') {
    return {
      type: 'translationLine',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  if (segment.role === 'transliteration') {
    return {
      type: 'transliterationLine',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  if (segment.role === 'chorus') {
    return {
      type: 'chorusLine',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  if (contentKind === 'announcement') {
    return {
      type: 'announcementText',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  if (segment.role === 'instruction') {
    return {
      type: 'instruction',
      id: segment.id,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
    }
  }

  return {
    type: 'metadata',
    id: segment.id,
    text: segment.text,
    language: segment.language,
    direction: segment.direction,
    ...(segment.style ? { style: segment.style } : {}),
  }
}

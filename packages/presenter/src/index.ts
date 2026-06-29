import { isActiveManualCountdownTimer } from '@wilayah/domain'
import type {
  ContentItem,
  OutputLook,
  OutputLookKind,
  RenderBlock,
} from '@wilayah/domain'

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
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: false,
  },
  'presenter-left': {
    kind: 'presenter-left',
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: false,
  },
  'lower-third': {
    kind: 'lower-third',
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'lower-third-left': {
    kind: 'lower-third-left',
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'transparent-key': {
    kind: 'transparent-key',
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
  'alert-banner': {
    kind: 'alert-banner',
    textFitMode: 'target-region-autofit',
    safeArea: 'broadcast',
    allowTransparentBackground: true,
  },
}

export function buildPresentationFrame({
  content,
  look,
}: BuildPresentationFrameInput): PresentationFrame {
  const referenceMetadata = getReferenceMetadata(content)

  return {
    contentId: content.id,
    title: content.title,
    look,
    blocks: [
      ...createCountdownTimerBlocks(content),
      ...content.segments.map((segment) =>
        segmentToRenderBlock(segment, content.kind, referenceMetadata),
      ),
      {
        type: 'sourceCitation',
        id: `${content.id}:source`,
        label: content.source.label,
      },
      ...createWorkIdentityBlocks(content),
    ],
    safety: {
      allowsLoadingState: false,
      maxVisibleTextLines: look.kind === 'alert-banner' ? 2 : 6,
    },
  }
}

function createCountdownTimerBlocks(content: ContentItem): readonly RenderBlock[] {
  if (
    content.kind !== 'announcement' ||
    !isActiveManualCountdownTimer(content.announcementTimer)
  ) {
    return []
  }

  const timer = content.announcementTimer

  return [
    {
      type: 'countdownTimer',
      id: `${content.id}:timer`,
      label: timer.label,
      durationSeconds: timer.durationSeconds,
      startedAt: timer.startedAt,
      endsAt: timer.endsAt,
      language: timer.language,
      direction: timer.direction,
      ...(timer.supportingText ? { supportingText: timer.supportingText } : {}),
      ...(timer.style ? { style: timer.style } : {}),
    },
  ]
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
  referenceMetadata: ReferenceMetadata,
): RenderBlock {
  const text = segment.presentationText?.plainText ?? segment.text
  const presentationText = segment.presentationText

  if (segment.role === 'transliteration') {
    return {
      type: 'transliterationLine',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (segment.role === 'chorus') {
    return {
      type: 'chorusLine',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (contentKind === 'announcement' && segment.role === 'primary') {
    return {
      type: 'announcementText',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (segment.role === 'primary' && segment.direction === 'rtl') {
    return {
      type: 'arabicLine',
      id: segment.id,
      text,
      language: segment.language,
      direction: 'rtl',
      ...(referenceMetadata.arabicReferenceMarker
        ? { referenceMarker: referenceMetadata.arabicReferenceMarker }
        : {}),
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (segment.role === 'primary') {
    return {
      type: 'primaryLine',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (segment.role === 'translation') {
    return {
      type: 'translationLine',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(referenceMetadata.translationReferenceLabel
        ? { referenceLabel: referenceMetadata.translationReferenceLabel }
        : {}),
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  if (segment.role === 'instruction') {
    return {
      type: 'instruction',
      id: segment.id,
      text,
      language: segment.language,
      direction: segment.direction,
      ...(segment.style ? { style: segment.style } : {}),
      ...(presentationText ? { presentationText } : {}),
    }
  }

  return {
    type: 'metadata',
    id: segment.id,
    text,
    language: segment.language,
    direction: segment.direction,
    ...(segment.style ? { style: segment.style } : {}),
    ...(presentationText ? { presentationText } : {}),
  }
}

interface ReferenceMetadata {
  arabicReferenceMarker?: string
  translationReferenceLabel?: string
}

function getReferenceMetadata(content: ContentItem): ReferenceMetadata {
  if (content.source.sourceKind !== 'quran') {
    return {}
  }

  const referenceLabel = getQuranReferenceLabel(content)

  if (!referenceLabel) {
    return {}
  }

  const ayahNumber = Number(referenceLabel.split(':')[1])
  const arabicReferenceMarker = Number.isFinite(ayahNumber)
    ? `(${toArabicIndicDigits(ayahNumber)})`
    : undefined

  return {
    ...(arabicReferenceMarker ? { arabicReferenceMarker } : {}),
    translationReferenceLabel: `(${referenceLabel})`,
  }
}

function getQuranReferenceLabel(content: ContentItem): string | undefined {
  if (content.source.referenceLabel?.match(/^\d+:\d+$/)) {
    return content.source.referenceLabel
  }

  const contentIdMatch = /^quran:(\d+:\d+)$/.exec(content.id)

  return contentIdMatch?.[1]
}

function toArabicIndicDigits(value: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

  return String(value)
    .split('')
    .map((digit) => digits[Number(digit)] ?? digit)
    .join('')
}

function createWorkIdentityBlocks(content: ContentItem): readonly RenderBlock[] {
  if (!content.source.workLabel) {
    return []
  }

  return [
    {
      type: 'workIdentity',
      id: `${content.id}:work`,
      primaryLabel: content.source.workLabel,
      ...(content.source.workSecondaryLabel
        ? { secondaryLabel: content.source.workSecondaryLabel }
        : {}),
      ...(content.source.sourceDetailLabel
        ? { sourceDetailLabel: content.source.sourceDetailLabel }
        : {}),
    },
  ]
}

import type { RenderBlock } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'

import type { PresenterDisplaySettings } from '../services'

export interface VisibleOutputLines {
  announcements: readonly Extract<RenderBlock, { type: 'announcementText' }>[]
  arabic: readonly Extract<RenderBlock, { type: 'arabicLine' }>[]
  primary: readonly Extract<RenderBlock, { type: 'primaryLine' }>[]
  translations: readonly Extract<RenderBlock, { type: 'translationLine' }>[]
  instructions: readonly Extract<RenderBlock, { type: 'instruction' }>[]
  metadata: readonly Extract<RenderBlock, { type: 'metadata' }>[]
  workIdentity: readonly Extract<RenderBlock, { type: 'workIdentity' }>[]
}

export function getVisibleLines(
  blocks: readonly RenderBlock[],
  display: PresenterDisplaySettings,
): VisibleOutputLines {
  return {
    announcements: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'announcementText' }> =>
        block.type === 'announcementText',
    ),
    arabic: display.showArabic
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'arabicLine' }> =>
            block.type === 'arabicLine',
        )
      : [],
    primary: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'primaryLine' }> =>
        block.type === 'primaryLine',
    ),
    translations: display.showTranslation
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'translationLine' }> =>
            block.type === 'translationLine',
        )
      : [],
    instructions: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'instruction' }> =>
        block.type === 'instruction',
    ),
    metadata: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'metadata' }> =>
        block.type === 'metadata',
    ),
    workIdentity: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'workIdentity' }> =>
        block.type === 'workIdentity',
    ),
  }
}

export function getBoundedTextScale(
  frame: PresentationFrame,
  display: PresenterDisplaySettings,
): number {
  if (!display.autoResize || display.textFitMode === 'fixed') {
    return 1
  }

  const visibleLines = getVisibleLines(frame.blocks, display)
  const visibleTextLength = [
    ...visibleLines.announcements,
    ...visibleLines.arabic,
    ...visibleLines.primary,
    ...visibleLines.translations,
    ...visibleLines.instructions,
    ...visibleLines.metadata,
    ...visibleLines.workIdentity,
  ].reduce((total, block) => {
    if (block.type === 'workIdentity') {
      return (
        total +
        block.primaryLabel.length +
        (block.secondaryLabel?.length ?? 0) +
        (block.sourceDetailLabel?.length ?? 0)
      )
    }

    return total + block.text.length
  }, 0)
  const smallestConfiguredFontSize = Math.min(
    display.showArabic ? display.arabicFontSize : Number.POSITIVE_INFINITY,
    display.showTranslation ? display.translationFontSize : Number.POSITIVE_INFINITY,
  )
  const configuredMinimum = clamp(
    display.minimumAutoResizeFontSize,
    8,
    Number.isFinite(smallestConfiguredFontSize) ? smallestConfiguredFontSize : 48,
  )
  const minimumScale = Number.isFinite(smallestConfiguredFontSize)
    ? configuredMinimum / smallestConfiguredFontSize
    : 1

  if (visibleTextLength > 700) {
    return minimumScale
  }

  if (visibleTextLength > 480) {
    return Math.max(minimumScale, 0.36)
  }

  if (visibleTextLength > 360) {
    return Math.max(minimumScale, 0.48)
  }

  if (visibleTextLength > 220) {
    return Math.max(minimumScale, 0.68)
  }

  return 1
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

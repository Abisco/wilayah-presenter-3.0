import type { RenderBlock } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'

import type { PresenterDisplaySettings } from '../services'

export interface VisibleOutputLines {
  arabic: readonly Extract<RenderBlock, { type: 'arabicLine' }>[]
  translations: readonly Extract<RenderBlock, { type: 'translationLine' }>[]
  metadata: readonly Extract<RenderBlock, { type: 'metadata' }>[]
  workIdentity: readonly Extract<RenderBlock, { type: 'workIdentity' }>[]
}

export function getVisibleLines(
  blocks: readonly RenderBlock[],
  display: PresenterDisplaySettings,
): VisibleOutputLines {
  return {
    arabic: display.showArabic
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'arabicLine' }> =>
            block.type === 'arabicLine',
        )
      : [],
    translations: display.showTranslation
      ? blocks.filter(
          (block): block is Extract<RenderBlock, { type: 'translationLine' }> =>
            block.type === 'translationLine',
        )
      : [],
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
    ...visibleLines.arabic,
    ...visibleLines.translations,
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
    display.showTranslation
      ? display.translationFontSize
      : Number.POSITIVE_INFINITY,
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

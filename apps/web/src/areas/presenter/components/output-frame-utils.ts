import type { RenderBlock } from '@wilayah/domain'
import type { PresentationFrame } from '@wilayah/presenter'

import type { PresenterDisplaySettings } from '../services'

export interface VisibleOutputLines {
  arabic: readonly Extract<RenderBlock, { type: 'arabicLine' }>[]
  translations: readonly Extract<RenderBlock, { type: 'translationLine' }>[]
  metadata: readonly Extract<RenderBlock, { type: 'metadata' | 'sourceCitation' }>[]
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
      (block): block is Extract<RenderBlock, { type: 'metadata' | 'sourceCitation' }> =>
        block.type === 'metadata' || block.type === 'sourceCitation',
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

  const visibleTextLength = frame.blocks.reduce((total, block) => {
    if ('text' in block) {
      return total + block.text.length
    }

    if ('label' in block) {
      return total + block.label.length
    }

    return total
  }, 0)

  if (visibleTextLength > 360) {
    return 0.72
  }

  if (visibleTextLength > 220) {
    return 0.84
  }

  return 1
}

import type { RenderBlock } from '@wilayah/domain'

import type { PresenterDisplaySettings } from '../services'

export interface VisibleOutputLines {
  announcements: readonly Extract<RenderBlock, { type: 'announcementText' }>[]
  countdowns: readonly Extract<RenderBlock, { type: 'countdownTimer' }>[]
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
    countdowns: blocks.filter(
      (block): block is Extract<RenderBlock, { type: 'countdownTimer' }> =>
        block.type === 'countdownTimer',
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

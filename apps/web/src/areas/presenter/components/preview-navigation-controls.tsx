import { ArrowLeft, ArrowRight } from 'lucide-react'

import type { ContentItem } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'

import {
  buildPresenterContentPreviewText,
  getShortContentTitle,
  isRtlPreviewText,
} from '../services'

export interface PreviewNavigationControlsProps {
  blanked: boolean
  nextContent: ContentItem | null
  onNext: () => void
  onPrevious: () => void
  onToggleBlank: () => void
  previousContent: ContentItem | null
}

export function PreviewNavigationControls({
  blanked,
  nextContent,
  onNext,
  onPrevious,
  onToggleBlank,
  previousContent,
}: PreviewNavigationControlsProps) {
  return (
    <div className="flex w-full min-w-0 shrink-0 items-stretch gap-1.5 sm:w-auto">
      <PreviewStepButton
        direction="previous"
        item={previousContent}
        onClick={onPrevious}
      />
      <Button
        aria-keyshortcuts="B"
        aria-pressed={blanked}
        className={[
          'h-14 shrink-0 flex-col gap-0 px-3',
          blanked ? 'border-red bg-red text-surface hover:bg-red/90' : '',
        ].join(' ')}
        onClick={onToggleBlank}
        title={blanked ? 'Unblank the output (B)' : 'Blank the output (B)'}
        type="button"
      >
        <span aria-hidden="true" className="text-[9px] font-bold uppercase opacity-65">
          B
        </span>
        <span className="text-[11px] font-bold">Blank</span>
      </Button>
      <PreviewStepButton direction="next" item={nextContent} onClick={onNext} primary />
    </div>
  )
}

function PreviewStepButton({
  direction,
  item,
  onClick,
  primary = false,
}: {
  direction: 'previous' | 'next'
  item: ContentItem | null
  onClick: () => void
  primary?: boolean
}) {
  const label = direction === 'previous' ? 'Previous' : 'Next'
  const itemTitle = item
    ? getShortContentTitle(item)
    : direction === 'previous'
      ? 'Start'
      : 'End'
  const previewText = item ? buildPresenterContentPreviewText(item) : null
  const originalPreview = previewText?.originalText || itemTitle

  return (
    <Button
      aria-label={
        item && previewText
          ? `${label}: ${item.title}. ${previewText.originalText} ${previewText.translationText}`
          : `${label}: no item`
      }
      className="h-14 min-w-0 flex-1 justify-start gap-1 overflow-hidden px-1.5 py-1 sm:w-44 sm:flex-none sm:px-2"
      disabled={!item}
      intent={primary ? 'primary' : 'secondary'}
      onClick={onClick}
      title={
        item && previewText
          ? `${label}\n${previewText.hoverText}`
          : `No ${label.toLowerCase()} item`
      }
      type="button"
    >
      {direction === 'previous' ? (
        <ArrowLeft aria-hidden="true" className="shrink-0" size={15} />
      ) : null}
      <span className="min-w-0 max-w-full flex-1 overflow-hidden text-left leading-tight">
        <span className="block max-w-full truncate text-[9px] font-bold uppercase opacity-65">
          {label}
        </span>
        <span className="block max-w-full truncate text-[10px] font-bold sm:text-[11px]">
          {itemTitle}
        </span>
        {item ? (
          <span
            className={[
              'block max-w-full truncate text-[10px] font-semibold opacity-75',
              previewText && isRtlPreviewText(previewText.originalDirection)
                ? 'font-arabic text-right'
                : '',
            ].join(' ')}
            dir={
              previewText?.originalDirection === 'auto'
                ? undefined
                : previewText?.originalDirection
            }
            lang={previewText?.originalLanguage}
          >
            {originalPreview}
          </span>
        ) : null}
      </span>
      {direction === 'next' ? (
        <ArrowRight aria-hidden="true" className="shrink-0" size={15} />
      ) : null}
    </Button>
  )
}

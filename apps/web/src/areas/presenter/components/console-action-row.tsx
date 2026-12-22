import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useId } from 'react'
import type { Ref } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import {
  buildPresenterContentPreviewText,
  getShortContentTitle,
  isRtlPreviewText,
} from '../services'

export interface ConsoleActionRowProps {
  blanked: boolean
  nextContent: ContentItem | null
  onNext: () => void
  onPresent: () => void
  onPrevious: () => void
  onToggleBlank: () => void
  /** Where focus goes after a select-only action, so Enter presents instead of re-clicking it. */
  presentButtonRef?: Ref<HTMLButtonElement>
  previousContent: ContentItem | null
  selectionOnAir: boolean
}

// One fixed row in a fixed order: Present is always in the same place.
export function ConsoleActionRow({
  blanked,
  nextContent,
  onNext,
  onPresent,
  onPrevious,
  onToggleBlank,
  presentButtonRef,
  previousContent,
  selectionOnAir,
}: ConsoleActionRowProps) {
  const presentHintId = useId()

  return (
    // Below 640px: Previous and Next on one line, Blank and Present on the next, so each
    // card keeps room for its label. From 640px it is one fixed line in a fixed order.
    <div
      className="grid h-[7.5rem] shrink-0 grid-cols-2 gap-2 sm:flex sm:h-14 sm:items-stretch"
      data-console-action-row="true"
    >
      <StepButton direction="previous" item={previousContent} onClick={onPrevious} />
      <Button
        aria-keyshortcuts="B"
        aria-pressed={blanked}
        className={cn(
          'order-3 h-14 w-full shrink-0 flex-col gap-0 px-2 sm:order-none sm:w-20',
          blanked && 'border-red bg-red text-surface hover:bg-red/90',
        )}
        onClick={onToggleBlank}
        title={blanked ? 'Unblank the output (B)' : 'Blank the output (B)'}
        type="button"
      >
        <span aria-hidden="true" className="text-[9px] font-bold uppercase opacity-65">
          B
        </span>
        <span className="text-[11px] font-bold">Blank</span>
      </Button>
      <Button
        aria-describedby={presentHintId}
        aria-keyshortcuts="Enter"
        className={cn(
          'order-4 h-14 w-full shrink-0 flex-col gap-0 px-2 sm:order-none sm:w-28',
          selectionOnAir && 'border-line bg-soft text-muted shadow-none',
        )}
        data-present-state={selectionOnAir ? 'on-air' : 'pending'}
        intent={selectionOnAir ? 'secondary' : 'success'}
        onClick={onPresent}
        ref={presentButtonRef}
        title={
          selectionOnAir
            ? 'The selected slide is already on air (Enter)'
            : 'Put the selected slide on air (Enter)'
        }
        type="button"
      >
        <span aria-hidden="true" className="text-[9px] font-bold uppercase opacity-65">
          {selectionOnAir ? 'On air' : 'Enter'}
        </span>
        <span className="text-[11px] font-bold">Present</span>
      </Button>
      {/* The small visible tag is decoration; this is how the state reaches a screen reader. */}
      <span className="sr-only" id={presentHintId}>
        {selectionOnAir
          ? 'The selected slide is already on air.'
          : 'The selected slide is not on air. Press to put it on air.'}
      </span>
      <StepButton direction="next" item={nextContent} onClick={onNext} primary />
    </div>
  )
}

function StepButton({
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
      className={cn(
        'h-14 min-w-[5.5rem] flex-1 justify-start gap-1 overflow-hidden px-2 py-1 sm:order-none',
        direction === 'previous' ? 'order-1' : 'order-2',
      )}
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
        <span className="block max-w-full truncate text-[11px] font-bold">
          {itemTitle}
        </span>
        {item ? (
          <span
            className={cn(
              'block max-w-full truncate text-[10px] font-semibold opacity-75',
              previewText && isRtlPreviewText(previewText.originalDirection)
                ? 'font-arabic text-right'
                : '',
            )}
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

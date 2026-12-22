import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useId } from 'react'
import type { MouseEvent, RefObject } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import {
  buildPresenterContentPreviewText,
  isRtlPreviewText,
  shouldMovePresentFocus,
  splitTitleReference,
} from '../services'

export interface ConsoleActionRowProps {
  blanked: boolean
  nextContent: ContentItem | null
  onNext: () => void
  onPresent: () => void
  onPrevious: () => void
  onToggleBlank: () => void
  /** Where focus goes after a pointer click, so Enter presents instead of re-clicking it. */
  presentButtonRef: RefObject<HTMLButtonElement | null>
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
  // Only a pointer click moves focus; Enter or Space on a focused button leaves it there.
  const afterClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (shouldMovePresentFocus(event)) {
      presentButtonRef.current?.focus({ preventScroll: true })
    }
  }

  return (
    // Below 640px two rows of two; from 640px one line. Tab order is the visual order in
    // both: Previous, Blank, Present, Next.
    <div
      className="grid h-[7.5rem] shrink-0 grid-cols-2 gap-2 sm:flex sm:h-14 sm:items-stretch"
      data-console-action-row="true"
    >
      <StepButton
        direction="previous"
        item={previousContent}
        onClick={(event) => {
          onPrevious()
          afterClick(event)
        }}
      />
      <Button
        aria-keyshortcuts="B"
        aria-pressed={blanked}
        className={cn(
          'h-14 w-full shrink-0 flex-col gap-0 px-2 sm:w-20',
          blanked && 'border-red bg-red text-surface hover:bg-red/90',
        )}
        onClick={(event) => {
          onToggleBlank()
          afterClick(event)
        }}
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
          'h-14 w-full shrink-0 flex-col gap-0 px-2 sm:w-28',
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
      <StepButton
        direction="next"
        item={nextContent}
        onClick={(event) => {
          onNext()
          afterClick(event)
        }}
        primary
      />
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
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
  primary?: boolean
}) {
  const label = direction === 'previous' ? 'Previous' : 'Next'
  const itemTitle = item ? item.title : direction === 'previous' ? 'Start' : 'End'
  const previewText = item ? buildPresenterContentPreviewText(item) : null
  const titleParts = splitTitleReference(itemTitle)
  const originalPreview = previewText?.originalText || itemTitle

  return (
    <Button
      aria-label={
        item && previewText
          ? `${label}: ${item.title}. ${previewText.originalText} ${previewText.translationText}`
          : `${label}: no item`
      }
      className="h-14 min-w-[5.5rem] flex-1 justify-start gap-1 overflow-hidden px-2 py-1"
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
        <span className="flex max-w-full text-[11px] font-bold">
          <span className="min-w-0 truncate">{titleParts.name}</span>
          {titleParts.reference ? (
            <span className="shrink-0 whitespace-pre">{` ${titleParts.reference}`}</span>
          ) : null}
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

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
  /** Which list Next and Previous follow, named on both buttons so it is never a surprise. */
  arrowsFollow: 'library' | 'queue'
  blanked: boolean
  nextContent: ContentItem | null
  onNext: () => void
  onPresent: () => void
  onPrevious: () => void
  onToggleBlank: () => void
  /** Why Present does nothing right now, or null. Shown on the status row too. */
  presentBlock?: string | null
  /** Where focus goes after a pointer click, so Enter presents instead of re-clicking it. */
  presentButtonRef: RefObject<HTMLButtonElement | null>
  previousContent: ContentItem | null
  selectionOnAir: boolean
}

// One fixed row in a fixed order: Present is always in the same place.
export function ConsoleActionRow({
  arrowsFollow,
  blanked,
  nextContent,
  onNext,
  onPresent,
  onPrevious,
  onToggleBlank,
  presentBlock = null,
  presentButtonRef,
  previousContent,
  selectionOnAir,
}: ConsoleActionRowProps) {
  const presentHintId = useId()
  const presentBlocked = presentBlock !== null && !selectionOnAir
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
        arrowsFollow={arrowsFollow}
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
        aria-disabled={presentBlocked}
        aria-keyshortcuts="Enter"
        className={cn(
          'h-14 w-full shrink-0 flex-col gap-0 px-2 sm:w-28',
          selectionOnAir && 'border-line bg-soft text-muted shadow-none',
          // Not `disabled`, which would drop keyboard focus; hover keeps the resting fill.
          presentBlocked && 'cursor-default opacity-50 hover:bg-green hover:border-green',
        )}
        data-present-blocked={presentBlocked ? 'true' : undefined}
        data-present-state={selectionOnAir ? 'on-air' : 'pending'}
        intent={selectionOnAir ? 'secondary' : 'success'}
        onClick={presentBlocked ? undefined : onPresent}
        ref={presentButtonRef}
        title={
          presentBlocked
            ? presentBlock
            : selectionOnAir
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
        {presentBlock && !selectionOnAir
          ? presentBlock
          : selectionOnAir
            ? 'The selected slide is already on air.'
            : 'The selected slide is not on air. Press to put it on air.'}
      </span>
      <StepButton
        arrowsFollow={arrowsFollow}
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
  arrowsFollow,
  direction,
  item,
  onClick,
  primary = false,
}: {
  arrowsFollow: 'library' | 'queue'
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
  const list = arrowsFollow === 'queue' ? 'Queue' : 'Library'

  return (
    <Button
      aria-label={
        item && previewText
          ? `${label}: ${item.title}. ${previewText.originalText} ${previewText.translationText} (follows the ${list})`
          : `${label}: no item (end of the ${list})`
      }
      className={cn(
        'h-14 min-w-[5.5rem] flex-1 justify-start gap-1 overflow-hidden px-2 py-1',
        // aria-disabled, not disabled: a disabled button drops keyboard focus to the page.
        // Hover keeps the resting colours: the primary fill is the page colour in the other
        // theme, so a surface hover fill would hide its surface-coloured text.
        !item &&
          (primary
            ? 'cursor-default opacity-50 hover:border-ink hover:bg-ink'
            : 'cursor-default opacity-50 hover:border-line hover:bg-surface'),
      )}
      aria-disabled={!item}
      data-arrows-follow={arrowsFollow}
      intent={primary ? 'primary' : 'secondary'}
      onClick={(event) => {
        if (item) {
          onClick(event)
        }
      }}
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
      <span className="@container min-w-0 max-w-full flex-1 overflow-hidden text-left leading-tight">
        <span className="flex max-w-full items-center gap-1 text-[9px] font-bold uppercase">
          {/* The list tag always fits; the Previous or Next word only when the button is wide enough. */}
          <span className="hidden opacity-65 @[7rem]:inline">{label}</span>
          <span
            data-step-tag="true"
            className={cn(
              'shrink-0 rounded-compact px-1 py-px text-[9px] leading-none tracking-wide',
              // Solid fills with their own text colour: readable on the light and the dark button.
              arrowsFollow === 'queue'
                ? 'bg-blue text-surface'
                : 'bg-saffron text-[#101418]',
            )}
          >
            {list}
          </span>
        </span>
        <span className="flex max-w-full text-[11px] font-bold">
          <span className="min-w-0 truncate">{titleParts.name}</span>
          {titleParts.reference ? (
            <span
              className="shrink-0 whitespace-pre"
              data-step-reference="true"
            >{` ${titleParts.reference}`}</span>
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

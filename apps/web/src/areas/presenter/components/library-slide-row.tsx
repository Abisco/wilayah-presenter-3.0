import { memo, useId, useMemo } from 'react'
import type { MouseEvent, ReactNode, Ref } from 'react'

import type { ContentItem } from '@wilayah/domain'
import { cn } from '@wilayah/ui/lib/cn'

import {
  buildPresenterContentPreviewText,
  isInstructionContent,
  isRtlPreviewText,
} from '../services'
import { LibraryHighlightedText } from './library-highlighted-text'

export type LibraryOnAirMark = 'live' | 'blank' | null

export interface LibrarySlideRowProps {
  /** Buttons beside the row, such as Add to the Queue. They stay outside the select button. */
  actions?: ReactNode
  content: ContentItem
  highlighted?: boolean
  /** What stands in the label column: a verse number in a browse list, the title in results. */
  label: string
  onAir: LibraryOnAirMark
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  query?: string
  rowRef?: Ref<HTMLButtonElement>
  selected: boolean
  /** Browse lists keep one tab stop and move focus with the arrow keys. */
  tabIndex?: 0 | -1
  variant: 'browse' | 'result'
}

export const LibrarySlideRow = memo(function LibrarySlideRow({
  actions,
  content,
  highlighted = false,
  label,
  onAir,
  onSelect,
  query = '',
  rowRef,
  selected,
  tabIndex,
  variant,
}: LibrarySlideRowProps) {
  const textId = useId()
  const text = useMemo(() => buildPresenterContentPreviewText(content), [content])
  const translation =
    text.translationText && text.translationText !== text.originalText
      ? text.translationText
      : ''
  const showSummary = !text.originalText && !translation
  const instruction = useMemo(() => isInstructionContent(content), [content])

  return (
    <li className="flex items-stretch gap-1">
      <button
        aria-current={selected ? 'true' : undefined}
        aria-describedby={textId}
        aria-label={`Show ${content.title}.${onAir === 'live' ? ' On air.' : ''}${onAir === 'blank' ? ' On air, blanked.' : ''}`}
        className={cn(
          'grid min-w-0 flex-1 cursor-pointer gap-x-2 gap-y-0.5 rounded-compact border px-2 py-1.5 text-left transition-colors focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-saffron',
          variant === 'browse' ? 'grid-cols-[3.5rem_minmax(0,1fr)]' : 'grid-cols-1',
          selected ? 'border-ink bg-soft' : 'border-transparent hover:bg-soft',
          highlighted && !selected && 'border-saffron bg-saffron/10',
        )}
        data-library-highlighted={highlighted ? 'true' : undefined}
        data-library-on-air={onAir ?? undefined}
        data-library-slide-id={content.id}
        onClick={(event) => onSelect(content, event)}
        ref={rowRef}
        tabIndex={tabIndex}
        type="button"
      >
        <span
          className={cn(
            'flex min-w-0 text-xs font-bold text-muted',
            variant === 'browse' ? 'flex-col items-start gap-0.5' : 'flex-wrap gap-x-2',
          )}
        >
          <span className="min-w-0 break-words">
            {variant === 'result' ? (
              <LibraryHighlightedText query={query} text={label} />
            ) : (
              label
            )}
          </span>
          {instruction ? (
            <span
              className="rounded-full bg-saffron/15 px-1 py-px text-[9px] font-bold text-ink"
              data-library-instruction="true"
            >
              Instruction
            </span>
          ) : null}
          <OnAirMark mark={onAir} />
        </span>
        <span className="grid min-w-0 gap-0.5" id={textId}>
          {text.originalText ? (
            <span
              className={cn(
                'line-clamp-2 break-words text-sm font-semibold text-ink',
                instruction && 'font-normal italic',
                isRtlPreviewText(text.originalDirection) &&
                  'font-arabic text-right text-base',
              )}
              dir={text.originalDirection === 'auto' ? undefined : text.originalDirection}
              lang={text.originalLanguage}
            >
              <LibraryHighlightedText query={query} text={text.originalText} />
            </span>
          ) : null}
          {translation ? (
            <span
              className="line-clamp-2 break-words text-xs text-muted"
              dir={
                text.translationDirection === 'auto'
                  ? undefined
                  : text.translationDirection
              }
              lang={text.translationLanguage}
            >
              <LibraryHighlightedText query={query} text={translation} />
            </span>
          ) : null}
          {showSummary ? (
            <span className="line-clamp-2 break-words text-xs text-muted">
              {text.summaryText}
            </span>
          ) : null}
        </span>
      </button>
      {actions}
    </li>
  )
})

function OnAirMark({ mark }: { mark: LibraryOnAirMark }) {
  if (!mark) {
    return null
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-bold uppercase',
        mark === 'live' ? 'text-green' : 'text-red',
      )}
    >
      <span
        className={cn(
          'size-2 shrink-0 rounded-full',
          mark === 'live' ? 'bg-green' : 'bg-red',
        )}
      />
      {mark === 'live' ? 'On air' : 'Blank'}
    </span>
  )
}

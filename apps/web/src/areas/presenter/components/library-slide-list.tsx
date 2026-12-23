import { useEffect, useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { revealListItem, scrollTopKeepingRow } from '../services'
import { LibrarySlideRow } from './library-slide-row'
import type { LibraryOnAirMark } from './library-slide-row'

export interface LibrarySlideListProps {
  ariaLabel: string
  /** Inside the scrolling area, below the list: paging controls and what ended the list. */
  after?: ReactNode
  /** Inside the scrolling area, above the list. Rows added here keep what the operator is reading in place. */
  before?: ReactNode
  /** Names the list; a new key is a different list, so the view starts again at the selection. */
  listKey: string
  labelFor: (slide: ContentItem) => string
  /** A notice above the list, such as verses that did not load. */
  notice?: ReactNode
  onAirContentId: string | null
  onAirMark: Exclude<LibraryOnAirMark, null>
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  selectedContentId: string
  slides: readonly ContentItem[]
}

/** A list of slides with one tab stop. The selected row is kept in view; the list is the only thing that scrolls. */
export function LibrarySlideList({
  after,
  ariaLabel,
  before,
  labelFor,
  listKey,
  notice,
  onAirContentId,
  onAirMark,
  onSelect,
  selectedContentId,
  slides,
}: LibrarySlideListProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const firstRow = useRef<{ id: string; top: number } | null>(null)
  const shownListKey = useRef<string | null>(null)
  const selectedInList = slides.some((slide) => slide.id === selectedContentId)
  const tabStopId = selectedInList ? selectedContentId : slides[0]?.id

  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const row = listRef.current?.querySelector('[aria-current="true"]')

    if (!scroller) {
      return
    }

    if (row instanceof HTMLElement) {
      revealListItem(scroller, row)
    } else if (shownListKey.current !== listKey) {
      // A different list starts at the top. A pick that belongs to another tab leaves this one alone.
      scroller.scrollTop = 0
    }

    shownListKey.current = listKey
    // Not on a count change: paging in more rows must not pull the view back to the selection.
  }, [selectedContentId, listKey, selectedInList])

  // Rows added above the one the operator is reading push it down; put it back where it was.
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const before = firstRow.current
    const row = before
      ? listRef.current?.querySelector(
          `[data-library-slide-id="${CSS.escape(before.id)}"]`,
        )
      : null

    if (scroller && before && row instanceof HTMLElement && slides[0]?.id !== before.id) {
      scroller.scrollTop = scrollTopKeepingRow({
        rowTopAfter: row.getBoundingClientRect().top,
        rowTopBefore: before.top,
        scrollTop: scroller.scrollTop,
      })
    }

    rememberFirstRow()
  }, [slides])

  function rememberFirstRow(): void {
    const row = listRef.current?.querySelector('button[data-library-slide-id]')

    firstRow.current =
      row instanceof HTMLElement
        ? {
            id: row.getAttribute('data-library-slide-id') ?? '',
            top: row.getBoundingClientRect().top,
          }
        : null
  }

  // A taller or shorter panel (a resized window, the console re-flowing) can push the
  // selected row out of view without the selection changing.
  useEffect(() => {
    const scroller = scrollRef.current

    if (!scroller || typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(() => {
      const row = listRef.current?.querySelector('[aria-current="true"]')

      if (row instanceof HTMLElement) {
        revealListItem(scroller, row)
      }
    })

    observer.observe(scroller)

    return () => observer.disconnect()
  }, [])

  function moveFocus(event: KeyboardEvent<HTMLUListElement>): void {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp']

    if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) {
      return
    }

    const rows = [
      ...(listRef.current?.querySelectorAll('button[data-library-slide-id]') ?? []),
    ]
    const current = rows.findIndex((row) => row === document.activeElement)

    if (current === -1 || !scrollRef.current) {
      return
    }

    event.preventDefault()
    const target = Math.min(
      Math.max(current + focusStep(event.key, rows, current, scrollRef.current), 0),
      rows.length - 1,
    )
    const row = rows[target]

    if (row instanceof HTMLElement) {
      row.focus({ preventScroll: true })
      revealListItem(scrollRef.current, row)
    }
  }

  return (
    <div
      className="min-h-0 flex-1 scroll-py-10 overflow-y-auto overscroll-contain"
      data-library-slide-list="true"
      onScroll={rememberFirstRow}
      ref={scrollRef}
    >
      {notice}
      {before}
      <ul
        aria-label={ariaLabel}
        className="grid gap-0.5"
        onKeyDown={moveFocus}
        ref={listRef}
        role="list"
      >
        {slides.map((slide) => (
          <LibrarySlideRow
            content={slide}
            key={slide.id}
            label={labelFor(slide)}
            onAir={slide.id === onAirContentId ? onAirMark : null}
            onSelect={onSelect}
            selected={slide.id === selectedContentId}
            tabIndex={slide.id === tabStopId ? 0 : -1}
            variant="browse"
          />
        ))}
      </ul>
      {after}
    </div>
  )
}

// How far a key moves focus from the current row: a row, or about a screenful for paging.
function focusStep(
  key: string,
  rows: readonly Element[],
  current: number,
  scroller: HTMLElement,
): number {
  if (key === 'Home') {
    return -current
  }

  if (key === 'End') {
    return rows.length - 1 - current
  }

  if (key === 'ArrowDown') {
    return 1
  }

  if (key === 'ArrowUp') {
    return -1
  }

  const rowHeight = rows[current]?.getBoundingClientRect().height || 1
  const page = Math.max(1, Math.floor(scroller.clientHeight / rowHeight) - 1)

  return key === 'PageDown' ? page : -page
}

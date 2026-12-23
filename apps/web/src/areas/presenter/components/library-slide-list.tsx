import { useEffect, useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { revealListItem } from '../services'
import type { QuranSurahSlides } from '../services'
import { LibrarySlideRow } from './library-slide-row'
import type { LibraryOnAirMark } from './library-slide-row'

export interface LibrarySlideListProps {
  ariaLabel: string
  /** The panel already says the Quran failed to load, so the list does not say it again. */
  hideMissingNotice?: boolean
  onAirContentId: string | null
  onAirMark: Exclude<LibraryOnAirMark, null>
  onSelect: (content: ContentItem, event: MouseEvent<HTMLElement>) => void
  selectedContentId: string
  slides: QuranSurahSlides
}

/** Every slide of one surah. The selected row is kept in view; the list is the only thing that scrolls. */
export function LibrarySlideList({
  ariaLabel,
  hideMissingNotice = false,
  onAirContentId,
  onAirMark,
  onSelect,
  selectedContentId,
  slides,
}: LibrarySlideListProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const slideCount = slides.slides.length
  const selectedInList = slides.slides.some((slide) => slide.id === selectedContentId)
  const tabStopId = selectedInList ? selectedContentId : slides.slides[0]?.id

  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const row = listRef.current?.querySelector('[aria-current="true"]')

    if (!scroller) {
      return
    }

    if (row instanceof HTMLElement) {
      revealListItem(scroller, row)
    } else {
      scroller.scrollTop = 0
    }
  }, [selectedContentId, slides.surahNumber, slideCount])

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
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      data-library-slide-list="true"
      ref={scrollRef}
    >
      {slides.missingVerses > 0 && !hideMissingNotice ? (
        <p
          className="mb-1 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
          data-library-missing-verses={slides.missingVerses}
          role="alert"
        >
          Only {slides.expectedVerses - slides.missingVerses} of {slides.expectedVerses}{' '}
          verses are loaded here. Reload the page to load the rest.
        </p>
      ) : null}
      <ul
        aria-label={ariaLabel}
        className="grid gap-0.5"
        onKeyDown={moveFocus}
        ref={listRef}
        role="list"
      >
        {slides.slides.map((slide) => (
          <LibrarySlideRow
            content={slide}
            key={slide.id}
            label={slideLabel(slide)}
            onAir={slide.id === onAirContentId ? onAirMark : null}
            onSelect={onSelect}
            selected={slide.id === selectedContentId}
            tabIndex={slide.id === tabStopId ? 0 : -1}
            variant="browse"
          />
        ))}
      </ul>
    </div>
  )
}

function slideLabel(slide: ContentItem): string {
  return slide.id.startsWith('quran:bismillah:')
    ? 'Bismillah'
    : (slide.id.split(':')[2] ?? slide.title)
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

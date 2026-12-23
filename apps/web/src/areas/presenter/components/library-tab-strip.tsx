import type { CSSProperties } from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { cn } from '@wilayah/ui/lib/cn'

import { revealStripItem } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'

export interface LibraryTabStripProps {
  activeId: LibraryTabId
  className?: string | undefined
  onChange: (id: LibraryTabId) => void
  tabs: readonly LibraryTab[]
}

/**
 * One toggle button (aria-pressed) per registered tab, in a nav: not ARIA tabs, because all of
 * them share one search box and one Library group, which is named after the active tab.
 * It scrolls sideways when they do not fit and keeps the active one in view.
 */
export function LibraryTabStrip({
  activeId,
  className,
  onChange,
  tabs,
}: LibraryTabStripProps) {
  const stripRef = useRef<HTMLElement>(null)
  const [hiddenEnds, setHiddenEnds] = useState({ end: false, start: false })
  const measure = useCallback(() => {
    const strip = stripRef.current

    if (strip) {
      setHiddenEnds({
        end: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
        start: strip.scrollLeft > 1,
      })
    }
  }, [])

  useEffect(() => {
    const strip = stripRef.current

    measure()

    if (!strip || typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(measure)

    observer.observe(strip)

    return () => observer.disconnect()
  }, [measure, tabs])

  useLayoutEffect(() => {
    const active = stripRef.current?.querySelector('[aria-pressed="true"]')

    if (stripRef.current && active instanceof HTMLElement) {
      revealStripItem(stripRef.current, active)
    }
  }, [activeId])

  return (
    <nav
      aria-label="Library content types"
      className={cn(
        'flex shrink-0 gap-1 overflow-x-auto overscroll-x-contain pb-0.5',
        className,
      )}
      data-library-tab-strip="true"
      data-tabs-hidden-end={hiddenEnds.end || undefined}
      data-tabs-hidden-start={hiddenEnds.start || undefined}
      onScroll={measure}
      ref={stripRef}
      style={fadeStyle(hiddenEnds)}
    >
      {tabs.map((tab) => (
        <button
          aria-keyshortcuts={tab.shortcut ? `Alt+${tab.shortcut}` : undefined}
          aria-pressed={tab.id === activeId}
          className={cn(
            'min-h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-compact border px-2 text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
            tab.id === activeId
              ? 'border-ink bg-ink text-surface'
              : 'border-line bg-surface text-muted hover:border-saffron hover:text-ink',
          )}
          data-library-tab={tab.id}
          key={tab.id}
          onClick={() => onChange(tab.id)}
          title={tab.shortcut ? `${tab.label} (Alt+${tab.shortcut})` : tab.label}
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

/** A soft fade on the side with more tabs, so a strip that scrolls never looks cut off. */
function fadeStyle(ends: { end: boolean; start: boolean }): CSSProperties | undefined {
  if (!ends.end && !ends.start) {
    return undefined
  }

  const from = ends.start ? 'transparent, black 20px' : 'black, black 0'
  const to = ends.end ? 'black calc(100% - 20px), transparent' : 'black, black'
  const mask = `linear-gradient(to right, ${from}, ${to})`

  return { maskImage: mask, WebkitMaskImage: mask }
}

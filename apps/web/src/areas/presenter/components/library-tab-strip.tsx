import { useLayoutEffect, useRef } from 'react'

import { cn } from '@wilayah/ui/lib/cn'

import { revealStripItem } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'

export interface LibraryTabStripProps {
  activeId: LibraryTabId
  onChange: (id: LibraryTabId) => void
  tabs: readonly LibraryTab[]
}

/**
 * One toggle button (aria-pressed) per registered tab, in a nav: not ARIA tabs, because all of
 * them share one search box and one Library group, which is named after the active tab.
 * It scrolls sideways when they do not fit and keeps the active one in view.
 */
export function LibraryTabStrip({ activeId, onChange, tabs }: LibraryTabStripProps) {
  const stripRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const active = stripRef.current?.querySelector('[aria-pressed="true"]')

    if (stripRef.current && active instanceof HTMLElement) {
      revealStripItem(stripRef.current, active)
    }
  }, [activeId])

  return (
    <nav
      aria-label="Library content types"
      className="flex shrink-0 gap-1 overflow-x-auto overscroll-x-contain pb-0.5"
      data-library-tab-strip="true"
      ref={stripRef}
    >
      {tabs.map((tab) => (
        <button
          aria-keyshortcuts={tab.shortcut ? `Alt+${tab.shortcut}` : undefined}
          aria-pressed={tab.id === activeId}
          className={cn(
            'min-h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-compact border px-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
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

import { cn } from '@wilayah/ui/lib/cn'

import type { LibraryTab, LibraryTabId } from '../services'

export interface LibraryTabStripProps {
  activeId: LibraryTabId
  className?: string | undefined
  onChange: (id: LibraryTabId) => void
  tabs: readonly LibraryTab[]
}

/**
 * One toggle button (aria-pressed) per tab, in a nav: not ARIA tabs, since all share one search
 * box. Tabs wrap onto a second row instead of scrolling, so none is ever cut off.
 */
export function LibraryTabStrip({
  activeId,
  className,
  onChange,
  tabs,
}: LibraryTabStripProps) {
  return (
    <nav
      aria-label="Library content types"
      className={cn('flex shrink-0 flex-wrap content-start gap-1', className)}
      data-library-tab-strip="true"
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

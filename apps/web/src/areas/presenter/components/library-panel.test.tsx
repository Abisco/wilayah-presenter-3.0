import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import type { LibrarySearchController } from '../hooks'
import { getLibraryTab, libraryTabs } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'
import { phaseOneFallbackQuranLibrary } from '../services/phase-one-content'
import { LibraryPanel } from './library-panel'
import type { LibraryPanelProps } from './library-panel'

const search: LibrarySearchController = {
  clear: () => undefined,
  focusInput: () => undefined,
  onKeyDown: () => undefined,
  presentResult: () => undefined,
  query: '',
  registerInput: () => undefined,
  setQuery: () => undefined,
  startWith: () => undefined,
  view: { highlightedIndex: -1, results: [], status: 'idle' },
}

const readyLibrary: LibraryPanelProps['library'] = {
  getContentItem: () => Promise.resolve(null),
  quran: phaseOneFallbackQuranLibrary,
  reloadQuran: vi.fn(),
  status: 'ready',
}

function render(overrides: Partial<LibraryPanelProps> = {}): string {
  return renderToStaticMarkup(
    <LibraryPanel
      blanked={false}
      library={{
        getContentItem: () => Promise.resolve(null),
        quran: phaseOneFallbackQuranLibrary,
        reloadQuran: vi.fn(),
        status: 'error',
      }}
      onAdd={() => undefined}
      onAirContentId={null}
      onSelect={() => undefined}
      onTabChange={() => undefined}
      search={search}
      selectedContentId="quran:2:255"
      tab={getLibraryTab('quran')}
      {...overrides}
    />,
  )
}

describe('LibraryPanel when the Quran text failed to load', () => {
  it('says so, offers Retry and never leaves the list blank, for a selection the fallback lacks', () => {
    const html = render()

    expect(html).toContain('role="alert"')
    expect(html).toContain('Quran text could not be loaded')
    expect(html).toContain('of 6236 verses are available')
    expect(html).toContain('aria-label="Retry loading the Quran"')
    expect(html).toContain('data-library-state="empty"')
    expect(html).toContain('Surah 2 is not available until the Quran text loads.')
    expect(html).not.toContain('Loading the Quran')
  })

  it('keeps the picker on the selected surah instead of showing Al-Fatihah', () => {
    const html = render()

    expect(html).toContain('Surah 2 (not loaded)')
    expect(html).toMatch(
      /<option[^>]*value="2"[^>]*selected|<option[^>]*selected[^>]*value="2"/,
    )
  })

  it('shows the same notice with Retry above search results', () => {
    const html = render({
      search: {
        ...search,
        query: 'Kawthar',
        view: { highlightedIndex: -1, results: [], status: 'empty' },
      },
    })

    expect(html).toContain('Quran text could not be loaded')
    expect(html).toContain('data-library-retry="true"')
  })

  it('shows the notice once for a surah the fallback holds partly', () => {
    const html = render({ selectedContentId: 'quran:1:1' })

    expect(html.match(/Quran text could not be loaded/g)).toHaveLength(1)
    expect(html).not.toContain('Only 3 of')
  })

  it('shows no notice when the Quran loaded', () => {
    const html = render({
      library: {
        getContentItem: () => Promise.resolve(null),
        quran: phaseOneFallbackQuranLibrary,
        reloadQuran: vi.fn(),
        status: 'ready',
      },
      selectedContentId: 'quran:1:1',
    })

    expect(html).not.toContain('could not be loaded')
  })
})

describe('LibraryPanel tabs from the registry', () => {
  it('draws one button per registered tab, with its Alt shortcut, and marks the open one', () => {
    const html = render({ library: readyLibrary })

    for (const tab of libraryTabs) {
      expect(html).toContain(`data-library-tab="${tab.id}"`)
      expect(html).toContain(`aria-keyshortcuts="Alt+${tab.shortcut}"`)
    }
    expect(html).toMatch(/aria-pressed="true"[^>]*data-library-tab="quran"/)
    expect(html).toContain('data-library-tab-strip="true"')
    expect(html).toContain('overflow-x-auto')
  })

  it('shows a tab added to the registry with no change to the panel', () => {
    const extra: LibraryTab = {
      ...getLibraryTab('more'),
      id: 'duas' as LibraryTabId,
      label: 'Duas',
      lookup: { ...getLibraryTab('more').lookup, searchLabel: 'Search duas' },
      shortcut: 4,
    }
    const html = render({
      library: readyLibrary,
      tab: extra,
      tabs: [...libraryTabs, extra],
    })

    expect(html).toContain('data-library-tab="duas"')
    expect(html).toContain('aria-keyshortcuts="Alt+4"')
    expect(html).toContain('aria-label="Search duas"')
  })

  it('labels the search box and list of the open tab', () => {
    const html = render({ library: readyLibrary, tab: getLibraryTab('hadith') })

    expect(html).toContain('aria-label="Search hadith"')
    expect(html).toContain('aria-label="Hadith library"')
  })

  it('says a hadith list is loading before it has anything, never an empty list', () => {
    const html = render({ library: readyLibrary, tab: getLibraryTab('hadith') })

    expect(html).toContain('data-library-state="loading"')
    expect(html).not.toContain('data-library-slide-id="hadith:')
  })

  it('shows the Quran reference hint in a non-Quran tab and not in the Quran tab', () => {
    const typed = (tab: LibraryTabId) =>
      render({
        library: readyLibrary,
        search: {
          ...search,
          query: '2:255',
          view: { highlightedIndex: -1, results: [], status: 'empty' },
        },
        tab: getLibraryTab(tab),
      })

    expect(typed('hadith')).toContain('data-library-hint="quran-reference"')
    expect(typed('hadith')).toContain('Looks like a Quran reference')
    expect(typed('more')).toContain('data-library-hint="quran-reference"')
    expect(typed('quran')).not.toContain('data-library-hint="quran-reference"')
  })

  it('shows no hint for words typed in another tab', () => {
    const html = render({
      library: readyLibrary,
      search: {
        ...search,
        query: 'knowledge',
        view: { highlightedIndex: -1, results: [], status: 'empty' },
      },
      tab: getLibraryTab('hadith'),
    })

    expect(html).not.toContain('data-library-hint')
  })
})

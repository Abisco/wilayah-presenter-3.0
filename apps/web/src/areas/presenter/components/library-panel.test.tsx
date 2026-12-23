import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import type { LibrarySearchController } from '../hooks'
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

function render(overrides: Partial<LibraryPanelProps> = {}): string {
  return renderToStaticMarkup(
    <LibraryPanel
      blanked={false}
      library={{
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
      tab="quran"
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
        quran: phaseOneFallbackQuranLibrary,
        reloadQuran: vi.fn(),
        status: 'ready',
      },
      selectedContentId: 'quran:1:1',
    })

    expect(html).not.toContain('could not be loaded')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../lib/browser-storage'
import type { KeyValueStorage } from '../../lib/browser-storage'
import type { ContentItem } from '@wilayah/domain'
import {
  createContentItemsFromDeckSetDraft,
  createLocalDeckLibrary,
  deckValidationSamples,
  parseDeckSetDraft,
} from '../deck-builder'
import {
  blank,
  createPresenterSessionState,
  defaultPresenterDisplaySettings,
  present,
  savePresenterSessionState,
  select,
  unblank,
  writePresenterContentCache,
} from './services'
import { PresenterOutput } from './presenter-output'

describe('PresenterOutput', () => {
  it('resolves saved local deck slides from the output window content library', () => {
    const storage = createMemoryStorage()
    const sample = deckValidationSamples[0]

    if (!sample) {
      throw new Error('Missing deck validation sample.')
    }

    const draft = parseDeckSetDraft(sample.rawText, {
      id: 'deck:sample:fatimiyyah-noha',
      now: new Date('2026-06-21T00:00:00.000Z'),
    }).draft
    createLocalDeckLibrary(storage).save(draft)

    const firstSlide = createContentItemsFromDeckSetDraft(draft)[0]

    if (!firstSlide) {
      throw new Error('Sample deck did not compile to a presenter slide.')
    }
    const visibleSegment =
      firstSlide.segments.find((segment) => segment.role === 'translation') ??
      firstSlide.segments[0]

    savePresenterSessionState(
      storage,
      createPresenterSessionState({
        selectedContentId: firstSlide.id,
      }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).not.toContain('No live content selected')
    expect(html).toContain(firstSlide.title)
    expect(html).toContain(visibleSegment?.text)
  })

  it('resolves recently discovered corpus content from the output window cache', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    savePresenterSessionState(
      storage,
      createPresenterSessionState({
        selectedContentId: item.id,
        browseContentId: item.id,
      }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).not.toContain('No live content selected')
    expect(html).toContain(item.title)
    expect(html).toContain(item.segments[0]?.text)
  })

  it('uses a scrollable scaled mobile shell for live output', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    savePresenterSessionState(
      storage,
      createPresenterSessionState({
        selectedContentId: item.id,
        browseContentId: item.id,
        display: {
          ...defaultPresenterDisplaySettings,
          outputLook: 'full',
        },
      }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('overflow-y-auto')
    expect(html).toContain('lg:overflow-hidden')
    expect(html).toContain('data-mobile-output-mode="scaled-scroll"')
    expect(html).toContain('max-lg:[--presenter-output-font-scale:0.72]')
    expect(html).toContain('font-size:calc(')
  })

  it('keeps lower-third output in a fixed overlay slot', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    savePresenterSessionState(
      storage,
      createPresenterSessionState({
        selectedContentId: item.id,
        browseContentId: item.id,
        display: {
          ...defaultPresenterDisplaySettings,
          outputLook: 'lower-third',
        },
      }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('data-layout="lower-third"')
    expect(html).toContain('grid h-[28%] w-full')
    expect(html).toContain('overflow-hidden')
    expect(html).not.toContain('grid min-h-[28%] w-full')
  })

  it('keeps showing what is on air while the operator selects something else', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    const onAir = present(
      select(createPresenterSessionState(), { kind: 'source', contentId: item.id }),
    )
    savePresenterSessionState(
      storage,
      select(onAir, { kind: 'source', contentId: 'quran:1:1' }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain(item.title)
    expect(html).not.toContain('Al-Fatihah')
  })

  it('shows the existing idle output, not a loading state, when nothing is on air', () => {
    const storage = createMemoryStorage()

    savePresenterSessionState(storage, {
      ...createPresenterSessionState({ selectedContentId: 'quran:1:1' }),
      live: null,
    })

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('No live content selected')
    expect(html).not.toMatch(/loading/i)
    expect(html).not.toContain('Al-Fatihah')
  })

  it('tells an on-air item that is still hydrating apart from nothing on air', () => {
    const storage = createMemoryStorage()

    savePresenterSessionState(storage, {
      ...createPresenterSessionState({ selectedContentId: 'quran:1:1' }),
      live: { contentId: 'announcement:not-hydrated-yet', mode: 'source-browse' },
    })

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('data-output-state="hydrating"')
    expect(html).toContain('style="background:#000000"')
    expect(html).not.toContain('No live content selected')
    // Named for assistive tech like the blank output, but nothing visible says "loading".
    expect(html).toContain('aria-label="Output loading"')
    expect(html.replace(/<[^>]*>/g, '').trim()).toBe('')
  })

  it('shows only the background, with no text and no loading state, when the operator blanked the output', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    savePresenterSessionState(
      storage,
      blank(
        present(
          select(createPresenterSessionState(), { kind: 'source', contentId: item.id }),
        ),
      ),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('data-output-state="blank"')
    expect(html).not.toContain(item.title)
    expect(html).not.toContain('No live content selected')
    expect(html).not.toMatch(/loading/i)
    expect(html.replace(/<[^>]*>/g, '').trim()).toBe('')
  })

  it('shows a blank with nothing on air as blank, not as the idle message', () => {
    const storage = createMemoryStorage()

    savePresenterSessionState(
      storage,
      blank({ ...createPresenterSessionState(), live: null }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('data-output-state="blank"')
    expect(html).not.toContain('No live content selected')
  })

  it('paints the blank itself in the output colour, black by default, from the first render', () => {
    const blankedWith = (display: Partial<typeof defaultPresenterDisplaySettings>) => {
      const storage = createMemoryStorage()

      savePresenterSessionState(
        storage,
        blank({
          ...createPresenterSessionState(),
          display: { ...defaultPresenterDisplaySettings, ...display },
        }),
      )

      return withBrowserStorage(storage, () => renderToStaticMarkup(<PresenterOutput />))
    }

    expect(blankedWith({})).toContain('style="background:#000000"')
    expect(blankedWith({ outputBackgroundColor: '#00ff00' })).toContain(
      'style="background:#00ff00"',
    )
    // The operator chose the style background, which is transparent for a keyed output.
    expect(blankedWith({ outputBackgroundColor: null })).toContain(
      'style="background:transparent"',
    )
  })

  it('brings the item back when the output is unblanked', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    const onAir = present(
      select(createPresenterSessionState(), { kind: 'source', contentId: item.id }),
    )
    savePresenterSessionState(storage, unblank(blank(onAir)))

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain(item.title)
    expect(html).not.toContain('data-output-state="blank"')
  })

  it('shows a present-now look on the output window while keeping the operator layout', () => {
    const storage = createMemoryStorage()
    const item = createCorpusContentItem()

    writePresenterContentCache(storage, [item])
    savePresenterSessionState(
      storage,
      createPresenterSessionState({
        selectedContentId: item.id,
        display: { ...defaultPresenterDisplaySettings, outputLook: 'lower-third' },
        live: { contentId: item.id, mode: 'source-browse', outputLook: 'full' },
      }),
    )

    const html = withBrowserStorage(storage, () =>
      renderToStaticMarkup(<PresenterOutput />),
    )

    expect(html).toContain('data-layout="full"')
    expect(html).not.toContain('data-layout="lower-third"')
  })
})

function createCorpusContentItem(): ContentItem {
  return {
    id: 'corpus:hadith:knowledge:1',
    kind: 'hadith',
    title: 'Al-Kafi - Knowledge 1',
    segments: [
      {
        id: 'corpus:hadith:knowledge:1:primary',
        role: 'primary',
        text: 'Knowledge gives life to the heart.',
        language: 'en',
        direction: 'ltr',
      },
    ],
    source: {
      sourceKind: 'thaqalayn',
      label: 'Al-Kafi',
      referenceLabel: 'Book of Knowledge',
    },
    tags: [],
    moderationState: 'approved_public',
    createdAt: '2026-06-22T00:00:00.000Z',
    updatedAt: '2026-06-22T00:00:00.000Z',
    sequence: {
      id: 'al-kafi:book-of-knowledge',
      sortKey: '001',
    },
  }
}

function withBrowserStorage<T>(storage: KeyValueStorage, render: () => T): T {
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window')
  const previousWindow = globalThis.window

  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: storage,
    },
    configurable: true,
  })

  try {
    return render()
  } finally {
    if (hadWindow) {
      Object.defineProperty(globalThis, 'window', {
        value: previousWindow,
        configurable: true,
      })
    } else {
      Reflect.deleteProperty(globalThis, 'window')
    }
  }
}

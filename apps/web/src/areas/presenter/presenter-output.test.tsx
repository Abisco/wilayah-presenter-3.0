import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../lib/browser-storage'
import type { KeyValueStorage } from '../../lib/browser-storage'
import {
  createContentItemsFromDeckSetDraft,
  createLocalDeckLibrary,
  deckValidationSamples,
  parseDeckSetDraft,
} from '../deck-builder'
import { createPresenterSessionState, savePresenterSessionState } from './services'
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
})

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

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import { parseDeckSetDraft } from '../services'
import { deckValidationSamples } from '../services'
import { DeckBuilderPanel } from './deck-builder-panel'

describe('DeckBuilderPanel', () => {
  it('renders a compact noha and marshiya builder surface', () => {
    const savedDeck = parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
      id: 'sample:fatimiyyah-noha',
      now: new Date('2026-06-21T00:00:00.000Z'),
    }).draft
    const syncedSavedDeck = {
      ...savedDeck,
      sync: {
        status: 'synced',
        syncedAt: '2026-06-21T00:00:00.000Z',
      },
    } as const
    const html = renderToStaticMarkup(
      <DeckBuilderPanel
        createTemporaryDeckResult={(draft) => ({
          draft,
          items: [createPreviewItem()],
        })}
        onAddSetToPlaylist={() => undefined}
        onPresentSetNow={() => undefined}
        onSaveDeck={(draft) => ({ draft, items: [createPreviewItem()] })}
        savedDecks={[syncedSavedDeck]}
      />,
    )

    expect(html).toContain('Load sample')
    expect(html).toContain('Noha')
    expect(html).toContain('Matam')
    expect(html).toContain('Marshiya')
    expect(html).toContain('Qasida')
    expect(html).toContain('Structured text')
    expect(html).toContain('Details')
    expect(html).toContain('Save set')
    expect(html).toContain('Add all')
    expect(html).toContain('Present')
    expect(html).toContain('Saved sets (1)')
    expect(html).toContain('Synced')
    expect(html).toContain('max-h-40 overflow-y-auto')
    expect(html).toContain(
      'Present and Add all refuse a set the output window cannot load.',
    )
  })
})

function createPreviewItem(): ContentItem {
  return {
    id: 'deck:preview:slide:01',
    kind: 'noha',
    title: 'Preview slide',
    segments: [
      {
        id: 'deck:preview:segment:primary',
        role: 'primary',
        text: 'Preview line',
        language: 'en',
        direction: 'ltr',
      },
    ],
    source: {
      sourceKind: 'manual',
      label: 'Local deck',
      referenceLabel: 'Slide 1',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-21T00:00:00.000Z',
    updatedAt: '2026-06-21T00:00:00.000Z',
  }
}

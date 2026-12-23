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

  describe('with a set to edit', () => {
    const draft = parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
      id: 'deck:abc:def',
      now: new Date('2026-06-21T00:00:00.000Z'),
    }).draft
    const render = (extra: Partial<Parameters<typeof DeckBuilderPanel>[0]> = {}) =>
      renderToStaticMarkup(
        <DeckBuilderPanel
          createTemporaryDeckResult={(value) => ({ draft: value, items: [] })}
          initialDeck={draft}
          onAddSetToPlaylist={() => undefined}
          onPresentSetNow={() => undefined}
          onSaveDeck={(value) => ({ draft: value, items: [] })}
          savedDecks={[draft]}
          {...extra}
        />,
      )

    it('opens with the set title and its text in the fields', () => {
      const html = render()

      expect(html).toContain(`value="${draft.title}"`)
      const textarea = /<textarea[^>]*>([^<]*)<\/textarea>/.exec(html)?.[1] ?? ''

      expect(textarea).toContain('[Verse')
      expect(textarea.length).toBeGreaterThan(40)
    })

    it('shows the notice and names the Save button as given, else Save set', () => {
      expect(render()).toContain('Save set')

      const html = render({
        notice: 'This set lives only in this browser.',
        saveLabel: 'Save copy to cloud',
      })

      expect(html).toContain('This set lives only in this browser.')
      expect(html).toContain('Save copy to cloud')
      expect(html).not.toContain('Save set<')
    })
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

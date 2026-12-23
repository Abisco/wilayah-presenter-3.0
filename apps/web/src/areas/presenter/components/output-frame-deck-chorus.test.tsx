import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import {
  createContentItemsFromDeckSetDraft,
  parseDeckSetDraft,
} from '../../deck-builder/services'
import { defaultPresenterDisplaySettings } from '../services'
import { OutputFrame } from './index'

const chorusSource = 'Ya Hussain, ya Hussain'
const chorusTranslation = 'O Hussain, O Hussain'

function renderSlides(language: string) {
  const { draft } = parseDeckSetDraft(
    `Title: Chorus set\nType: noha\nLanguage: ${language}\n\n[Chorus]\n${chorusSource}\nTranslation: ${chorusTranslation}\n\n[Verse 1]\nYa Fatima, ya Zahra\nTranslation: O Fatima, O Zahra`,
    { id: 'deck:chorus-render', now: new Date('2026-06-21T00:00:00.000Z') },
  )

  return createContentItemsFromDeckSetDraft(draft).map((item) => ({
    html: renderToStaticMarkup(
      <OutputFrame
        display={defaultPresenterDisplaySettings}
        frame={buildPresentationFrame({ content: item, look: defaultOutputLooks.full })}
      />,
    ),
    item,
  }))
}

describe('a deck slide that repeats a chorus on the output', () => {
  it.each(['ur', 'en'])(
    'shows the chorus source line and its translation, as a verse slide does (%s)',
    (language) => {
      const [chorus, verse] = renderSlides(language)

      expect(chorus!.item.segments.map((segment) => segment.text)).toEqual([
        chorusSource,
        chorusTranslation,
      ])
      expect(chorus!.html).toContain(chorusSource)
      expect(chorus!.html).toContain(chorusTranslation)
      expect(verse!.html).toContain('Ya Fatima, ya Zahra')
      expect(verse!.html).toContain('O Fatima, O Zahra')
    },
  )
})

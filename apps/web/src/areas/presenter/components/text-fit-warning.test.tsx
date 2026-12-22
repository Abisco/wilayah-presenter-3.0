import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import { defaultPresenterDisplaySettings, textFitAtMaximum } from '../services'
import { TextFitWarning } from './text-fit-warning'

const content = quranVerseToContentItem(quranFixtureVerses[1]!, {
  now: '2026-06-20T00:00:00.000Z',
})
const frame = buildPresentationFrame({
  content,
  look: defaultOutputLooks['lower-third'],
})
const noop = () => undefined

describe('TextFitWarning', () => {
  it('shows an alert with both one-click actions when the text is under the floor', () => {
    const html = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={{ kind: 'below_floor', px: 10 }}
      />,
    )

    expect(html).toContain('role="alert"')
    expect(html).toContain('data-text-fit-warning="below_floor"')
    expect(html).toContain('Too small to read.')
    expect(html).toContain('10px, under the 12px minimum')
    expect(html).toMatch(/data-text-fit-show-only="arabic"[^>]*>Show only Arabic/)
    expect(html).toMatch(/data-text-fit-show-only="translation"[^>]*>Show only English/)
    expect(html).not.toMatch(/data-text-fit-show-only="arabic"[^>]*disabled/)
  })

  it('says so when nothing fits even at the last-resort size', () => {
    const html = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={{ kind: 'overflow', px: 8 }}
      />,
    )

    expect(html).toContain('data-text-fit-warning="overflow"')
    expect(html).toContain('Text does not fit.')
    expect(html).toContain('even at 8px')
  })

  it('disables the action for the language that is already the only one showing', () => {
    const html = renderToStaticMarkup(
      <TextFitWarning
        display={{ ...defaultPresenterDisplaySettings, showTranslation: false }}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={{ kind: 'below_floor', px: 9 }}
      />,
    )

    expect(html).toMatch(/data-text-fit-show-only="arabic"[^>]*disabled/)
    expect(html).not.toMatch(/data-text-fit-show-only="translation"[^>]*disabled/)
  })

  it('keeps a same-height slot, with no alert and no actions, while the text fits', () => {
    const fitting = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={textFitAtMaximum}
      />,
    )
    const warning = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={{ kind: 'below_floor', px: 10 }}
      />,
    )
    const slotClass = /data-text-fit-warning-slot="true"/

    expect(fitting).not.toContain('role="alert"')
    expect(fitting).not.toContain('data-text-fit-show-only')
    expect(fitting).toMatch(slotClass)
    expect(fitting.match(/class="([^"]*)" data-text-fit-warning-slot/)?.[1]).toBe(
      warning.match(/class="([^"]*)" data-text-fit-warning-slot/)?.[1],
    )
  })

  it('disables both actions with a visible reason while the selection is not on air', () => {
    const html = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir={false}
        textFit={{ kind: 'below_floor', px: 10 }}
      />,
    )

    expect(html).toMatch(/data-text-fit-show-only="arabic"[^>]*disabled/)
    expect(html).toMatch(/data-text-fit-show-only="translation"[^>]*disabled/)
    expect(html).toContain('data-text-fit-show-only-reason="not-on-air"')
    expect(html).toContain('Changes the live output: present it first.')
  })

  it('shows no reason and enables the actions when the selection is on air', () => {
    const html = renderToStaticMarkup(
      <TextFitWarning
        display={defaultPresenterDisplaySettings}
        frame={frame}
        onChange={noop}
        selectionOnAir
        textFit={{ kind: 'below_floor', px: 10 }}
      />,
    )

    expect(html).not.toContain('data-text-fit-show-only-reason')
    expect(html).not.toMatch(/data-text-fit-show-only="arabic"[^>]*disabled/)
  })
})

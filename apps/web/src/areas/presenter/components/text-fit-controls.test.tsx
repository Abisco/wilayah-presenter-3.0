import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { defaultPresenterDisplaySettings } from '../services'
import { getNextTextFitAutoResizeSettings } from './text-fit-control-state'
import { TextFitControls } from './text-fit-controls'

const noop = () => undefined

describe('TextFitControls', () => {
  it('keeps the default auto-fit path to text amount and balance controls', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={defaultPresenterDisplaySettings}
        hasVisibleReadableText
        hasVisibleSourceText
        onChange={noop}
      />,
    )

    expect(html).toContain('Text fit')
    expect(html).toContain('Arabic')
    expect(html).toContain('English/readable')
    expect(html).toContain('Auto')
    expect(html).toContain('Arabic auto text fit')
    expect(html).toContain('English/readable auto text fit')
    expect(html).toContain('Text amount')
    expect(html).toContain('80%')
    expect(html).toContain('Balance')
    expect(html).toContain('Arabic 40% / English/readable')
    expect(html).toContain('Readable floor')
    expect(html).not.toContain('data-font-stepper')
  })

  it('shows a manual Arabic stepper when only Arabic auto fit is disabled', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          autoResizeArabic: false,
        }}
        hasVisibleReadableText
        hasVisibleSourceText
        onChange={noop}
      />,
    )

    expect(html).toContain('Text amount')
    expect(html).toContain('Balance')
    expect(html).toContain('data-font-stepper="Arabic"')
    expect(html).not.toContain('data-font-stepper="English/readable"')
  })

  it('shows a manual English/readable stepper when only readable auto fit is disabled', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          autoResizeTranslation: false,
        }}
        hasVisibleReadableText
        hasVisibleSourceText
        onChange={noop}
      />,
    )

    expect(html).toContain('Text amount')
    expect(html).toContain('Balance')
    expect(html).not.toContain('data-font-stepper="Arabic"')
    expect(html).toContain('data-font-stepper="English/readable"')
  })

  it('keeps hidden language controls mounted and disabled when one group is visible', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={defaultPresenterDisplaySettings}
        hasVisibleReadableText
        hasVisibleSourceText={false}
        onChange={noop}
      />,
    )

    expect(html).toContain('Text amount')
    expect(html).toContain('Arabic auto text fit')
    expect(html).toContain('English/readable auto text fit')
    expect(html).toContain('Hidden')
    expect(html).toContain('Available when both are visible')
    expect(html).toContain('Arabic focus')
    expect(html).toContain('disabled=""')
  })

  it('shows manual font steppers when fixed-size mode disables both language autos', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          autoResize: false,
          autoResizeArabic: false,
          autoResizeTranslation: false,
          textFitMode: 'fixed',
        }}
        hasVisibleReadableText
        hasVisibleSourceText
        onChange={noop}
      />,
    )

    expect(html).not.toContain('Text amount')
    expect(html).not.toContain('Balance')
    expect(html).toContain('data-font-stepper="Arabic"')
    expect(html).toContain('data-font-stepper="English/readable"')
  })

  it('preserves hidden per-group auto-fit intent when re-enabling fixed mode', () => {
    const next = getNextTextFitAutoResizeSettings(
      {
        ...defaultPresenterDisplaySettings,
        autoResize: false,
        autoResizeArabic: false,
        autoResizeTranslation: true,
        textFitMode: 'fixed',
      },
      'arabic',
      true,
    )

    expect(next).toEqual({
      autoResize: true,
      autoResizeArabic: true,
      autoResizeTranslation: true,
      textFitMode: 'target-region-autofit',
    })
  })
})

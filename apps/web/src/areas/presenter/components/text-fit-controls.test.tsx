import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { defaultPresenterDisplaySettings } from '../services'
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
    expect(html).toContain('Auto')
    expect(html).toContain('Text amount')
    expect(html).toContain('80%')
    expect(html).toContain('Balance')
    expect(html).toContain('Arabic 40% / Translation')
    expect(html).toContain('Readable floor')
    expect(html).not.toContain('data-font-stepper')
  })

  it('hides the balance slider when only one text group is visible', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={defaultPresenterDisplaySettings}
        hasVisibleReadableText
        hasVisibleSourceText={false}
        onChange={noop}
      />,
    )

    expect(html).toContain('Text amount')
    expect(html).not.toContain('Arabic 40% / Translation')
    expect(html).not.toContain('Arabic focus')
  })

  it('shows manual font steppers only in fixed-size mode', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          autoResize: false,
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
    expect(html).toContain('data-font-stepper="Translation"')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { defaultPresenterDisplaySettings } from '../services'
import { TextFitControls } from './text-fit-controls'

const noop = () => undefined

describe('TextFitControls', () => {
  it('shows one maximum size per language and no sliders or auto toggles', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          arabicMaxFontSize: 52,
          translationMaxFontSize: 34,
        }}
        hasVisibleReadableText
        hasVisibleSourceText
        onChange={noop}
      />,
    )

    expect(html).toContain('Text size')
    expect(html).toContain('down to 12px')
    expect(html).toMatch(/data-max-font-size-stepper="arabic".*52px/)
    expect(html).toMatch(/data-max-font-size-stepper="translation".*34px/)
    expect(html).toContain('aria-label="Increase Arabic maximum size"')
    expect(html).toContain('aria-label="Decrease English/readable maximum size"')
    expect(html).not.toContain('type="range"')
    expect(html).not.toContain('type="checkbox"')
    expect(html).not.toContain('Hidden')
  })

  it('marks a hidden language and disables steps past the 14px to 120px range', () => {
    const html = renderToStaticMarkup(
      <TextFitControls
        display={{
          ...defaultPresenterDisplaySettings,
          arabicMaxFontSize: 120,
          translationMaxFontSize: 14,
        }}
        hasVisibleReadableText
        hasVisibleSourceText={false}
        onChange={noop}
      />,
    )

    expect(html).toMatch(/data-max-font-size-stepper="arabic".*Hidden/)
    expect(html).toMatch(/aria-label="Increase Arabic maximum size"[^>]*disabled/)
    expect(html).toMatch(
      /aria-label="Decrease English\/readable maximum size"[^>]*disabled/,
    )
    expect(html).not.toMatch(/aria-label="Decrease Arabic maximum size"[^>]*disabled/)
  })
})

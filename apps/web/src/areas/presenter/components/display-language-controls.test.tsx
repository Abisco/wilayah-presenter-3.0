import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { defaultPresenterDisplaySettings } from '../services'
import { getLanguageOutputDisplayPatch } from './display-language-control-state'
import { DisplayLanguageControls } from './display-language-controls'

describe('DisplayLanguageControls', () => {
  it('renders output language mode as one native radio group', () => {
    const html = renderToStaticMarkup(
      <DisplayLanguageControls
        display={{
          ...defaultPresenterDisplaySettings,
          showArabic: false,
          showTranslation: true,
        }}
        onChange={() => undefined}
      />,
    )

    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('name="presenter-output-language-mode"')
    expect(html).toContain('type="radio"')
    expect(html).toContain('value="both"')
    expect(html).toContain('value="arabic"')
    expect(html).toContain('value="english"')
    expect(html).toContain('data-language-output-mode="english"')
    expect(html).toContain('data-state="checked"')
    expect(html).not.toContain('aria-pressed')
    expect(html.match(/checked=""/g)).toHaveLength(1)
  })

  it('maps each radio mode to an exclusive display patch', () => {
    expect(getLanguageOutputDisplayPatch('both')).toEqual({
      showArabic: true,
      showTranslation: true,
    })
    expect(getLanguageOutputDisplayPatch('arabic')).toEqual({
      showArabic: true,
      showTranslation: false,
    })
    expect(getLanguageOutputDisplayPatch('english')).toEqual({
      showArabic: false,
      showTranslation: true,
    })
  })
})

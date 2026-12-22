import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BlankedPreview, OnAirStatus } from './on-air-status'
import { PreviewNavigationControls } from './preview-navigation-controls'

const noop = () => undefined

function renderControls(blanked: boolean) {
  return renderToStaticMarkup(
    <PreviewNavigationControls
      blanked={blanked}
      nextContent={null}
      onNext={noop}
      onPrevious={noop}
      onToggleBlank={noop}
      previousContent={null}
    />,
  )
}

describe('on-air status', () => {
  it('says what is on air', () => {
    const html = renderToStaticMarkup(
      <OnAirStatus blanked={false} title="Al-Fatihah 1:1" />,
    )

    expect(html).toContain('On air: Al-Fatihah 1:1')
    expect(html).not.toContain('Blank')
  })

  it('says "On air: Blank" in a live region so the blank is never silent', () => {
    const html = renderToStaticMarkup(<OnAirStatus blanked title="Al-Fatihah 1:1" />)

    expect(html).toContain('On air: Blank')
    expect(html).toContain('role="status"')
    expect(html).not.toContain('Al-Fatihah')
  })

  it('shows a visible blank preview that keeps the stage size', () => {
    const html = renderToStaticMarkup(<BlankedPreview />)

    expect(html).toContain('aspect-video')
    expect(html).toContain('Output is blank')
  })
})

describe('Blank control', () => {
  it('reads as pressed only while blanked', () => {
    expect(renderControls(true)).toContain('aria-pressed="true"')
    expect(renderControls(false)).toContain('aria-pressed="false"')
  })

  it('names the shortcut for the operator', () => {
    expect(renderControls(false)).toContain('Blank the output (B)')
    expect(renderControls(true)).toContain('Unblank the output (B)')
  })
})

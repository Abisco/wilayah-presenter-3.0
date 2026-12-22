import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BlankedPreview } from './blanked-preview'
import { OnAirStatus } from './on-air-status'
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

  it('says "On air: Blank" and announces only the blank and unblank transitions', () => {
    const blanked = renderToStaticMarkup(<OnAirStatus blanked title="Al-Fatihah 1:1" />)
    const live = renderToStaticMarkup(
      <OnAirStatus blanked={false} title="Al-Fatihah 1:1" />,
    )

    expect(blanked).toContain('On air: Blank')
    expect(blanked).toContain('role="status"')
    expect(blanked).not.toContain('Al-Fatihah')
    expect(blanked).not.toContain('aria-live')
    expect(blanked.match(/role="status"/g)).toHaveLength(1)
    // The announced text depends on blank, never on the slide title.
    expect(live).toContain('Output is live')
    expect(live.replace(/Al-Fatihah 1:1/, '')).toContain('role="status">Output is live')
  })

  it('shows a visible blank preview that keeps the stage size', () => {
    const html = renderToStaticMarkup(<BlankedPreview />)

    expect(html).toContain('aspect-video')
    expect(html).toContain('Output is blank')
    expect(html).toMatch(/class="[^"]*\bp-4\b/)
  })
})

describe('Blank control', () => {
  it('reads as pressed only while blanked', () => {
    expect(renderControls(true)).toContain('aria-pressed="true"')
    expect(renderControls(false)).toContain('aria-pressed="false"')
  })

  it('names the control Blank, with the key as a shortcut and not part of the name', () => {
    const html = renderControls(false)

    expect(html).toContain('aria-keyshortcuts="B"')
    expect(html).toContain(
      '<span aria-hidden="true" class="text-[9px] font-bold uppercase opacity-65">B</span>',
    )
  })

  it('names the shortcut for the operator', () => {
    expect(renderControls(false)).toContain('Blank the output (B)')
    expect(renderControls(true)).toContain('Unblank the output (B)')
  })
})

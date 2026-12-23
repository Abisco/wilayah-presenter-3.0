import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ConsoleActionRow } from './console-action-row'
import { ConsoleStatusRow } from './console-status-row'
import { OnAirStatus } from './on-air-status'

const noop = () => undefined

function renderControls(
  blanked: boolean,
  selectionOnAir = true,
  presentBlock: string | null = null,
) {
  return renderToStaticMarkup(
    <ConsoleActionRow
      arrowsFollow="library"
      blanked={blanked}
      nextContent={null}
      onNext={noop}
      onPresent={noop}
      onPrevious={noop}
      onToggleBlank={noop}
      presentBlock={presentBlock}
      presentButtonRef={{ current: null }}
      previousContent={null}
      selectionOnAir={selectionOnAir}
    />,
  )
}

describe('on-air status', () => {
  it('says what is on air', () => {
    const html = renderToStaticMarkup(<OnAirStatus state="live" title="Al-Fatihah 1:1" />)

    expect(html).toContain('On air: Al-Fatihah 1:1')
    expect(html).toContain('data-on-air-state="live"')
    expect(html).toContain('bg-green')
    expect(html).not.toContain('Blank')
  })

  it('says nothing is on air, with its own dot and announcement, before anything is presented', () => {
    const html = renderToStaticMarkup(<OnAirStatus state="empty" title="Nothing yet" />)

    expect(html).toContain('Nothing on air yet')
    expect(html).toContain('data-on-air-state="empty"')
    expect(html).toContain('role="status">Nothing is on air')
    expect(html).not.toContain('bg-green')
    expect(html).not.toContain('On air:')
    expect(html).not.toContain('Output is live')
  })

  it('says "On air: Blank" and announces only the blank and unblank transitions', () => {
    const blanked = renderToStaticMarkup(
      <OnAirStatus state="blank" title="Al-Fatihah 1:1" />,
    )
    const live = renderToStaticMarkup(<OnAirStatus state="live" title="Al-Fatihah 1:1" />)

    expect(blanked).toContain('On air: Blank')
    expect(blanked).toContain('role="status"')
    expect(blanked).not.toContain('Al-Fatihah')
    expect(blanked).not.toContain('aria-live')
    expect(blanked.match(/role="status"/g)).toHaveLength(1)
    // The announced text depends on blank, never on the slide title.
    expect(live).toContain('Output is live')
    expect(live.replace(/Al-Fatihah 1:1/, '')).toContain('role="status">Output is live')
  })
})

describe('Present control', () => {
  it('keeps the tag out of the name and describes the state for a screen reader', () => {
    const pending = renderControls(false, false)
    const onAir = renderControls(false, true)

    expect(pending).toContain('aria-describedby=')
    expect(pending).toContain('The selected slide is not on air. Press to put it on air.')
    expect(onAir).toContain('The selected slide is already on air.')
    expect(onAir).not.toContain('not on air')
    expect(pending).toContain('aria-keyshortcuts="Enter"')
  })
})

describe('Selected card', () => {
  const render = (selectionOnAir: boolean, onAirState: 'live' | 'blank' = 'live') =>
    renderToStaticMarkup(
      <ConsoleStatusRow
        liveDetail="Quran"
        liveTitle="Al-Fatihah 1:1"
        onAirState={onAirState}
        selectedTitle="Al-Baqarah 2:255"
        selectionOnAir={selectionOnAir}
      />,
    )

  it('announces the selection and whether Enter would change the hall', () => {
    expect(render(false)).toContain(
      'role="status">Selected Al-Baqarah 2:255. Not on air. Enter presents it.',
    )
    expect(render(true)).toContain('role="status">Selected Al-Baqarah 2:255. On air')
    expect(render(false, 'blank')).toContain('Enter presents it and unblanks')
  })

  it('shows the loading warning in the on-air card and not the usual detail', () => {
    const html = renderToStaticMarkup(
      <ConsoleStatusRow
        liveDetail="Content is still loading"
        liveTitle="Loading"
        liveWarning="Hall shows background only."
        onAirState="live"
        selectedTitle="Al-Baqarah 2:255"
        selectionOnAir={false}
      />,
    )

    expect(html).toContain('data-on-air-warning="true"')
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('Content is still loading')
    expect(render(false)).not.toContain('data-on-air-warning')
  })
})

describe('Present when the selection cannot load', () => {
  const reason = 'Quran text not loaded. Retry from the Library.'

  it('marks Present as unavailable and says why, on the button and on the card', () => {
    const controls = renderControls(false, false, reason)
    const card = renderToStaticMarkup(
      <ConsoleStatusRow
        liveDetail="Quran"
        liveTitle="Al-Fatihah 1:1"
        onAirState="live"
        presentBlock={reason}
        selectedTitle="Not loaded"
        selectionOnAir={false}
      />,
    )

    expect(controls).toContain('aria-disabled="true"')
    expect(controls).toContain('data-present-blocked="true"')
    expect(controls).toContain(reason)
    expect(card).toContain('data-present-block="true"')
    expect(card).toContain(`Selected Not loaded. ${reason}`)
    expect(card).not.toContain('Enter presents it')
  })

  it('leaves Present alone when nothing blocks it', () => {
    expect(renderControls(false, false)).not.toContain('data-present-blocked')
  })
})

describe('Edited marker', () => {
  const row = (liveEdited: boolean, selectedEdited: boolean) =>
    renderToStaticMarkup(
      <ConsoleStatusRow
        liveDetail="Hadith"
        liveEdited={liveEdited}
        liveTitle="Hadith 1"
        onAirState="live"
        selectedEdited={selectedEdited}
        selectedTitle="Hadith 2"
        selectionOnAir={false}
      />,
    )

  it('tags the hall when it shows edited text, and the selection when it does', () => {
    expect(row(true, false)).toContain('data-edited-marker="on-air"')
    expect(row(true, false)).not.toContain('data-edited-marker="selected"')
    expect(row(false, true)).toContain('data-edited-marker="selected"')
  })

  it('keeps the tag out of the clamped title, with a space before it', () => {
    const html = row(true, true)

    expect(html).toMatch(
      /data-on-air-label="true">On air: Hadith 1<\/span> <span[^>]*data-edited-marker="on-air"/,
    )
    expect(html).toMatch(
      /Selected: Hadith 2<\/span> <span[^>]*data-edited-marker="selected"/,
    )
  })

  it('shows no tag for library text', () => {
    expect(row(false, false)).not.toContain('data-edited-marker')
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

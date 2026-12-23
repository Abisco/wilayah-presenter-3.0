import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CustomContentPanel } from './custom-content-panel'
import {
  createContentItemFromCustomDraft,
  createCustomContentDraft,
  starterCustomContentTemplates,
} from '../services'
import type { CustomContentDraftInput } from '../services'

const input: CustomContentDraftInput = {
  kind: 'announcement',
  title: 'Parking notice',
  primaryText: 'Mercedes CWWX 995 towing now',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}

describe('CustomContentPanel', () => {
  it('renders a compact custom text form', () => {
    const html = renderToStaticMarkup(
      <CustomContentPanel
        createTemporaryContent={() => createPreviewCustomContentItem()}
        onAddToPlaylist={() => undefined}
        onPresentNow={() => undefined}
        onSave={() => createPreviewCustomContentItem()}
        onSaveTemplate={() => starterCustomContentTemplates[0]!}
        savedContent={[
          {
            ...createCustomContentDraft(input, {
              id: 'custom-content:saved:parking',
              now: new Date('2026-06-21T00:00:00.000Z'),
            }),
            sync: {
              status: 'synced',
              syncedAt: '2026-06-21T00:00:00.000Z',
            },
          },
        ]}
        templates={starterCustomContentTemplates}
      />,
    )

    expect(html).toContain('Quick starts')
    expect(html).toContain('Parking / towing')
    expect(html).toContain('Alert')
    expect(html).toContain('Text')
    expect(html).toContain('Note')
    expect(html).toContain('Mode')
    expect(html).toContain('Timer')
    expect(html).toContain('More options')
    expect(html).toContain('Alert banner')
    expect(html).toContain('Save this draft as a quick start')
    expect(html).toContain('Saved items (1)')
    expect(html).toContain('Synced')
    expect(html).toContain('max-h-28 overflow-y-auto')
    expect(html).toContain('Present')
    expect(html).not.toContain('Supporting text')
    expect(html).not.toContain('Countdown to Salaat')
  })

  it('has no submit button, so Enter in a field cannot put text on air', () => {
    const html = renderToStaticMarkup(
      <CustomContentPanel
        createTemporaryContent={() => createPreviewCustomContentItem()}
        onAddToPlaylist={() => undefined}
        onPresentNow={() => undefined}
        onSave={() => createPreviewCustomContentItem()}
        templates={starterCustomContentTemplates}
      />,
    )

    expect(html).not.toContain('type="submit"')
    const presentButton = /<button[^>]*data-custom-content-action="present"[^>]*>/.exec(
      html,
    )

    expect(presentButton?.[0]).toContain('type="button"')
  })

  it('renders salaat timing controls inside manual timer mode', () => {
    const html = renderToStaticMarkup(
      <CustomContentPanel
        createTemporaryContent={() => createPreviewCustomContentItem()}
        initialInput={{
          ...input,
          mode: 'manual_timer',
          primaryText: '',
          timer: {
            durationSeconds: 600,
            label: 'Maghreb in:',
            supportingText: 'Please prepare for salah.',
          },
        }}
        onAddToPlaylist={() => undefined}
        onPresentNow={() => undefined}
        onSave={() => createPreviewCustomContentItem()}
        onSaveTemplate={() => starterCustomContentTemplates[0]!}
        salaatLocationStorage={null}
      />,
    )

    expect(html).toContain('Supporting text')
    expect(html).toContain('Countdown to Salaat')
    expect(html).toContain('Sample mosque')
    expect(html).toContain('43.8417281')
    expect(html).toContain('-79.4607315')
    expect(html).toContain('Use current location')
    expect(html).toContain('Load timings')
  })
})

function createPreviewCustomContentItem() {
  return createContentItemFromCustomDraft(
    createCustomContentDraft(input, {
      id: 'custom-content:preview',
      now: new Date('2026-06-21T00:00:00.000Z'),
    }),
  )
}

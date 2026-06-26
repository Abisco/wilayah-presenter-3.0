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
    expect(html).toContain('Built-in')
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

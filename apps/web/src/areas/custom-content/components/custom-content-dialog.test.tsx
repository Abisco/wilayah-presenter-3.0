import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CustomContentDialog } from './custom-content-dialog'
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

describe('CustomContentDialog', () => {
  it('renders a compact custom text form when open', () => {
    const html = renderToStaticMarkup(
      <CustomContentDialog
        onAddToPlaylist={() => undefined}
        onClose={() => undefined}
        onPresentNow={() => undefined}
        onSave={() => createPreviewCustomContentItem()}
        onSaveTemplate={() => starterCustomContentTemplates[0]!}
        open
        templates={starterCustomContentTemplates}
      />,
    )

    expect(html).toContain('role="dialog"')
    expect(html).toContain('Custom text')
    expect(html).toContain('Templates')
    expect(html).toContain('Parking / towing')
    expect(html).toContain('Alert')
    expect(html).toContain('Text')
    expect(html).toContain('Note')
    expect(html).toContain('Alert banner')
    expect(html).toContain('Save template')
    expect(html).toContain('Present')
  })

  it('does not render when closed', () => {
    const html = renderToStaticMarkup(
      <CustomContentDialog
        onAddToPlaylist={() => undefined}
        onClose={() => undefined}
        onPresentNow={() => undefined}
        onSave={() => createPreviewCustomContentItem()}
        open={false}
      />,
    )

    expect(html).toBe('')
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

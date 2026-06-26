import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createEmptyBackgroundAssetIntakeFormState } from '../services/background-asset-intake'
import { BackgroundImageEditor } from './background-image-editor'

describe('BackgroundImageEditor', () => {
  it('renders the export-only editor shell without browser image state', () => {
    const html = renderToStaticMarkup(
      <BackgroundImageEditor
        form={createEmptyBackgroundAssetIntakeFormState()}
        onFormChange={() => {}}
      />,
    )

    expect(html).toContain('Image editor')
    expect(html).toContain('No image selected')
    expect(html).toContain('Choose image')
    expect(html).not.toContain('data:image')
    expect(html).not.toContain('blob:')
  })
})

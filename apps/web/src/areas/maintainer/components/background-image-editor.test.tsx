import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createEmptyBackgroundAssetIntakeFormState } from '../services/background-asset-intake'
import { BackgroundImageEditor } from './background-image-editor'
import { BackgroundImageEditorSmokePage } from './background-image-editor-smoke-page'

describe('BackgroundImageEditor', () => {
  it('renders the export-only editor shell without browser image state', () => {
    const html = renderToStaticMarkup(
      <BackgroundImageEditor
        form={createEmptyBackgroundAssetIntakeFormState()}
        onFormChange={() => {}}
      />,
    )

    expect(html).toContain('Image editor')
    expect(html).toContain('data-testid="background-image-editor"')
    expect(html).toContain('data-testid="background-image-editor-file-input"')
    expect(html).toContain('No image selected')
    expect(html).toContain('Choose image')
    expect(html).not.toContain('data:image')
    expect(html).not.toContain('blob:')
  })

  it('renders the dev-only browser smoke harness with safe default metadata', () => {
    const html = renderToStaticMarkup(<BackgroundImageEditorSmokePage />)

    expect(html).toContain('Background image editor smoke')
    expect(html).toContain('Browser smoke fixture')
    expect(html).toContain('Internal smoke fixture')
    expect(html).toContain('data-testid="background-image-smoke-ready"')
    expect(html).toContain('data-testid="background-image-smoke-state"')
    expect(html).not.toContain('data:image')
    expect(html).not.toContain('blob:')
  })
})

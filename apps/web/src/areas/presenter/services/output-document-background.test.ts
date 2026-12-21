import { describe, expect, it } from 'vitest'

import { getOutputDocumentBackgroundColor } from './output-document-background'
import { defaultPresenterDisplaySettings } from './presenter-state'

describe('output document background', () => {
  it('paints the default black behind the whole output document', () => {
    expect(getOutputDocumentBackgroundColor(defaultPresenterDisplaySettings)).toBe(
      '#000000',
    )
  })

  it('follows a changed output colour', () => {
    expect(
      getOutputDocumentBackgroundColor({
        ...defaultPresenterDisplaySettings,
        outputBackgroundColor: '#00ff00',
      }),
    ).toBe('#00ff00')
  })

  it('stays transparent, never the operator cream, when a style background is chosen', () => {
    expect(
      getOutputDocumentBackgroundColor({
        ...defaultPresenterDisplaySettings,
        outputBackgroundColor: null,
      }),
    ).toBe('transparent')
  })
})

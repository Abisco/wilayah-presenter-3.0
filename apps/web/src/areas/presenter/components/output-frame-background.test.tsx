import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import { OutputFrame } from './index'
import {
  defaultPresenterDisplaySettings,
  resolvePresenterDisplayTemplate,
} from '../services'

const content = quranVerseToContentItem(quranFixtureVerses[1]!, {
  now: '2026-06-20T00:00:00.000Z',
})

describe('OutputFrame background', () => {
  it('renders the default output as plain black with no pattern, image or ornament', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        busyBackground
        template={template}
      />,
    )

    expect(html).toContain('background-color:#000000')
    expect(html).not.toContain('background-image')
    expect(html).not.toContain('linear-gradient')
    expect(html).not.toContain('url(')
    expect(html).not.toContain('rounded-t-full')
  })

  it('renders the template pattern only when a style background is chosen', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={{ ...defaultPresenterDisplaySettings, outputBackgroundColor: null }}
        busyBackground
        template={template}
      />,
    )

    expect(html).not.toContain('background-color:#000000')
    expect(html).toContain('rounded-t-full')
  })
})

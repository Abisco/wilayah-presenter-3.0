import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CustomContentRestoredNote, CustomContentStatus } from './custom-content-notes'

describe('CustomContentStatus', () => {
  it('announces a refusal as an alert so it cannot go unseen', () => {
    const html = renderToStaticMarkup(
      <CustomContentStatus
        message={{ text: 'Maghrib has already passed.', tone: 'error' }}
      />,
    )

    expect(html).toContain('role="alert"')
    expect(html).toContain('Maghrib has already passed.')
  })

  it('reports a normal answer politely and renders nothing without one', () => {
    const info = renderToStaticMarkup(
      <CustomContentStatus message={{ text: 'Presented.', tone: 'info' }} />,
    )

    expect(info).toContain('role="status"')
    expect(renderToStaticMarkup(<CustomContentStatus message={null} />)).toBe('')
  })
})

describe('CustomContentRestoredNote', () => {
  it('says whether the restored draft was already sent', () => {
    expect(renderToStaticMarkup(<CustomContentRestoredNote sent />)).toContain(
      'already presented or queued',
    )
    expect(renderToStaticMarkup(<CustomContentRestoredNote sent={false} />)).toContain(
      'unsent draft',
    )
  })
})

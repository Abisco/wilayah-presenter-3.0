import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FeedbackDialog } from './feedback-dialog'
import type { FeedbackAppContext, FeedbackService } from '../services'

const context: FeedbackAppContext = {
  schemaVersion: 1,
  appVersion: '0.0.0-test',
  appSurface: 'operator',
  route: '/',
  path: '/',
  userAgent: 'vitest',
  language: 'en',
  viewport: {
    width: 1280,
    height: 720,
  },
  presentationMode: 'source-browse',
  outputLook: 'lower-third',
  createdAtIso: '2026-06-21T00:00:00.000Z',
}

const feedbackService: FeedbackService = {
  submit() {
    return Promise.reject(new Error('not used by server render'))
  },
}

describe('FeedbackDialog', () => {
  it('renders a compact bug and feedback intake form when open', () => {
    const html = renderToStaticMarkup(
      <FeedbackDialog
        createContext={() => context}
        feedbackService={feedbackService}
        onClose={() => undefined}
        open
      />,
    )

    expect(html).toContain('role="dialog"')
    expect(html).toContain('Beta feedback')
    expect(html).toContain('Bug')
    expect(html).toContain('Feedback')
    expect(html).toContain('Religious or presentation text is not attached')
    expect(html).toContain('Submit')
  })

  it('does not render when closed', () => {
    const html = renderToStaticMarkup(
      <FeedbackDialog
        createContext={() => context}
        feedbackService={feedbackService}
        onClose={() => undefined}
        open={false}
      />,
    )

    expect(html).toBe('')
  })
})

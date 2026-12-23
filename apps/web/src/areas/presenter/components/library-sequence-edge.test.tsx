import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SparseEdgeStatus } from '../services'
import { LibrarySequenceEdge } from './library-sequence-edge'

function render(status: SparseEdgeStatus, direction: 'earlier' | 'later' = 'later') {
  return renderToStaticMarkup(
    <LibrarySequenceEdge
      direction={direction}
      itemLabel="hadith"
      onLoad={() => undefined}
      onRecheck={() => undefined}
      onRetry={() => undefined}
      status={status}
    />,
  )
}

describe('LibrarySequenceEdge', () => {
  it('offers to load more when there may be more', () => {
    const html = render('idle', 'earlier')

    expect(html).toContain('Load earlier hadith')
    expect(html).toContain('data-library-edge-state="idle"')
  })

  it('says it is loading, so a slow page is never mistaken for the end', () => {
    const html = render('loading')

    expect(html).toContain('Loading later hadith')
    expect(html).toContain('aria-busy="true"')
    expect(html).not.toContain('Load later hadith')
  })

  it('says why the list stops and lets the operator check again', () => {
    const html = render('ended')

    expect(html).toContain('No later hadith found')
    expect(html).toContain('Check again')
  })

  it('shows a failed page as an alert with Retry', () => {
    const html = render('error', 'earlier')

    expect(html).toContain('role="alert"')
    expect(html).toContain('Could not load earlier hadith')
    expect(html).toContain('data-library-retry="true"')
  })
})

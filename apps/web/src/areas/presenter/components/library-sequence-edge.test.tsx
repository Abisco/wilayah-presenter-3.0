import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SparseEdgeCheck, SparseEdgeStatus } from '../services'
import { LibrarySequenceEdge } from './library-sequence-edge'

function render(
  status: SparseEdgeStatus,
  direction: 'earlier' | 'later' = 'later',
  extra: { check?: SparseEdgeCheck | null; gap?: boolean } = {},
) {
  return renderToStaticMarkup(
    <LibrarySequenceEdge
      check={extra.check ?? null}
      direction={direction}
      edgeNumber={9}
      gap={extra.gap ?? false}
      labels={{ item: 'hadith', items: 'hadith', whole: 'chapter' }}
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

  it('keeps its button through loading, only marked busy, so focus is never dropped', () => {
    const html = render('loading')

    expect(html).toContain('Loading later hadith…')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('<button')
    expect(html).toContain('aria-disabled="true"')
  })

  it('says it may be a slow or failed connection, with the last number, and offers Check again', () => {
    const html = render('ended')

    expect(html).toContain('Nothing found after hadith 9.')
    expect(html).toContain('slow or failed connection')
    expect(html).toContain('Check again')
  })

  it('reports what Check again found', () => {
    expect(render('ended', 'later', { check: { number: 10, result: 'none' } })).toContain(
      'Checked again: no hadith 10 either.',
    )
    expect(render('idle', 'later', { check: { number: 10, result: 'found' } })).toContain(
      'Found hadith 10.',
    )
  })

  it('says a gap is not the end of the chapter', () => {
    expect(render('ended', 'later', { gap: true })).toContain(
      'a gap or a slow connection',
    )
  })

  it('shows a failed page as an alert with Retry', () => {
    const html = render('error', 'earlier')

    expect(html).toContain('role="alert"')
    expect(html).toContain('Could not load earlier hadith')
    expect(html).toContain('data-library-retry="true"')
  })

  it('always renders one button, whatever the state', () => {
    for (const status of ['idle', 'loading', 'ended', 'error'] as const) {
      expect(render(status).match(/<button/g)).toHaveLength(1)
    }
  })
})

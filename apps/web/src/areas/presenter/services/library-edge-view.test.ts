import { describe, expect, it } from 'vitest'

import { getLibraryEdgeView } from './library-edge-view'
import type { LibraryEdgeViewInput } from './library-edge-view'

const base: LibraryEdgeViewInput = {
  check: null,
  direction: 'later',
  edgeNumber: 9,
  gap: false,
  labels: { item: 'hadith', items: 'hadith', whole: 'chapter' },
  status: 'idle',
}

describe('getLibraryEdgeView', () => {
  it('words the earlier end as the start and the later end as the end', () => {
    expect(
      getLibraryEdgeView({
        ...base,
        direction: 'earlier',
        edgeNumber: 3,
        status: 'ended',
      }).message,
    ).toBe(
      'Nothing found before hadith 3. This may be the start of the chapter, or a slow or failed connection.',
    )
    expect(getLibraryEdgeView({ ...base, status: 'ended' }).message).toContain(
      'Nothing found after hadith 9. This may be the end of the chapter',
    )
  })

  it('says it is the start, with no failed-connection wording, when line 1 is loaded', () => {
    const earlier = {
      ...base,
      direction: 'earlier' as const,
      edgeNumber: 1,
      labels: { item: 'line', items: 'lines', whole: 'dua or ziyarat' },
      workName: 'Ziyarat Ashura · Imam Hussain (as)',
    }

    for (const status of ['idle', 'ended'] as const) {
      const view = getLibraryEdgeView({ ...earlier, status })

      expect(view).toMatchObject({
        action: 'none',
        buttonLabel: 'Start of Ziyarat Ashura · Imam Hussain (as)',
        message: null,
      })
    }
    expect(
      getLibraryEdgeView({ ...earlier, status: 'ended', workName: '' }).buttonLabel,
    ).toBe('Start of the dua or ziyarat')
    expect(
      getLibraryEdgeView({
        ...earlier,
        check: { number: 0, result: 'none' },
        status: 'ended',
      }).message,
    ).toBeNull()
  })

  it('keeps the failed-connection wording where an earlier item could exist', () => {
    const view = getLibraryEdgeView({
      ...base,
      direction: 'earlier',
      edgeNumber: 11,
      status: 'ended',
    })

    expect(view.message).toContain('slow or failed connection')
    expect(view.action).toBe('recheck')
    expect(
      getLibraryEdgeView({
        ...base,
        direction: 'earlier',
        edgeNumber: 1,
        status: 'error',
      }).action,
    ).toBe('retry')
    expect(
      getLibraryEdgeView({ ...base, direction: 'later', edgeNumber: 1, status: 'ended' })
        .action,
    ).toBe('recheck')
  })

  it('is busy only while loading, and still has a label for the button', () => {
    expect(getLibraryEdgeView({ ...base, status: 'loading' })).toMatchObject({
      busy: true,
      buttonLabel: 'Loading…',
    })
    expect(getLibraryEdgeView({ ...base, status: 'idle' }).busy).toBe(false)
  })

  it('maps each state to its action', () => {
    expect(getLibraryEdgeView(base).action).toBe('load')
    expect(getLibraryEdgeView({ ...base, status: 'ended' }).action).toBe('recheck')
    expect(getLibraryEdgeView({ ...base, status: 'error' }).action).toBe('retry')
  })

  it('leaves out the number when none is loaded', () => {
    expect(
      getLibraryEdgeView({ ...base, edgeNumber: null, status: 'ended' }).message,
    ).toContain('Nothing found after hadith.')
  })

  it('speaks of lines and of the dua or ziyarat for the Duas tab', () => {
    const duas = {
      ...base,
      labels: { item: 'line', items: 'lines', whole: 'dua or ziyarat' },
      edgeNumber: 140,
    }

    expect(getLibraryEdgeView({ ...duas, status: 'ended' }).message).toBe(
      'Nothing found after line 140. This may be the end of the dua or ziyarat, or a slow or failed connection.',
    )
    expect(getLibraryEdgeView(duas).buttonLabel).toBe('Load later lines')
    expect(getLibraryEdgeView({ ...duas, status: 'loading' }).message).toBe(
      'Loading later lines…',
    )
    expect(getLibraryEdgeView({ ...duas, status: 'error' }).message).toBe(
      'Could not load later lines.',
    )
    expect(
      getLibraryEdgeView({
        ...duas,
        check: { number: 141, result: 'none' },
        status: 'ended',
      }).message,
    ).toContain('Checked again: no line 141 either.')
    expect(getLibraryEdgeView({ ...duas, gap: true, status: 'ended' }).message).toContain(
      'not the end of the dua or ziyarat',
    )
  })
})

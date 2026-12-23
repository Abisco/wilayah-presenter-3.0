import { describe, expect, it } from 'vitest'

import { getLibraryEdgeView } from './library-edge-view'
import type { LibraryEdgeViewInput } from './library-edge-view'

const base: LibraryEdgeViewInput = {
  check: null,
  direction: 'later',
  edgeNumber: 9,
  gap: false,
  itemLabel: 'hadith',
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
})

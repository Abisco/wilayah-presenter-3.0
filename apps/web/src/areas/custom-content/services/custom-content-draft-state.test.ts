import { describe, expect, it } from 'vitest'

import {
  defaultCustomContentInput,
  isCustomContentDraftPristine,
} from './custom-content-draft-state'

const parking = {
  ...defaultCustomContentInput,
  title: 'Parking notice',
  primaryText: 'Please move your car.',
}

describe('isCustomContentDraftPristine', () => {
  it('treats the empty default draft as pristine', () => {
    expect(isCustomContentDraftPristine(defaultCustomContentInput)).toBe(true)
    expect(
      isCustomContentDraftPristine({ ...defaultCustomContentInput, mode: 'static_text' }),
    ).toBe(true)
  })

  it('treats any typed text, title or timer as unsaved work', () => {
    expect(
      isCustomContentDraftPristine({ ...defaultCustomContentInput, title: 'x' }),
    ).toBe(false)
    expect(
      isCustomContentDraftPristine({ ...defaultCustomContentInput, primaryText: 'x' }),
    ).toBe(false)
    expect(
      isCustomContentDraftPristine({
        ...defaultCustomContentInput,
        mode: 'manual_timer',
        timer: { label: 'Maghrib in:', durationSeconds: 0, supportingText: '' },
      }),
    ).toBe(false)
    expect(
      isCustomContentDraftPristine({
        ...defaultCustomContentInput,
        mode: 'manual_timer',
        timer: { label: '', durationSeconds: 300, supportingText: '' },
      }),
    ).toBe(false)
  })

  it('is pristine again against the item it was loaded from, until it is edited', () => {
    expect(isCustomContentDraftPristine({ ...parking }, parking)).toBe(true)
    expect(
      isCustomContentDraftPristine({ ...parking, primaryText: 'Moved.' }, parking),
    ).toBe(false)
    expect(isCustomContentDraftPristine(parking)).toBe(false)
  })

  it('keeps text typed before switching to a timer as unsaved work', () => {
    expect(
      isCustomContentDraftPristine(
        { ...parking, mode: 'manual_timer' },
        defaultCustomContentInput,
      ),
    ).toBe(false)
  })
})

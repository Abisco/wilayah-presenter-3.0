import { describe, expect, it } from 'vitest'

import { getCloudDeckSaveMessage } from './cloud-deck-save-message'

describe('why a set cannot be saved to the cloud', () => {
  it('says cloud saves are not configured only when the environment has none', () => {
    expect(getCloudDeckSaveMessage({ setupOk: false, signedIn: false })).toMatch(
      /not configured/i,
    )
    expect(getCloudDeckSaveMessage({ setupOk: false, signedIn: true })).toMatch(
      /not configured/i,
    )
  })

  it('tells a signed-out operator to sign in when cloud saves are configured', () => {
    const message = getCloudDeckSaveMessage({ setupOk: true, signedIn: false })

    expect(message).toMatch(/^Sign in/)
    expect(message).not.toMatch(/not configured/i)
  })

  it('has nothing to say once configured and signed in', () => {
    expect(getCloudDeckSaveMessage({ setupOk: true, signedIn: true })).toBe('')
  })
})

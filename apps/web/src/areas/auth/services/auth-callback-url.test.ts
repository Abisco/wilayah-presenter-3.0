import { describe, expect, it } from 'vitest'

import {
  getCloudAuthCallbackNextPath,
  hasCloudAuthCallbackDetails,
  parseCloudAuthCallbackUrl,
} from './auth-callback-url'

describe('parseCloudAuthCallbackUrl', () => {
  it('reads PKCE code callbacks', () => {
    expect(
      parseCloudAuthCallbackUrl('http://127.0.0.1:5173/auth/callback?code=abc123'),
    ).toEqual({
      type: 'pkce',
      code: 'abc123',
    })
  })

  it('reads implicit hash session callbacks', () => {
    expect(
      parseCloudAuthCallbackUrl(
        'http://127.0.0.1:5173/auth/callback#access_token=access-1&expires_in=3600&refresh_token=refresh-1&type=signup',
      ),
    ).toEqual({
      type: 'implicit',
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
    })
  })

  it('marks callbacks without session details as missing', () => {
    expect(parseCloudAuthCallbackUrl('http://127.0.0.1:5173/auth/callback')).toEqual({
      type: 'missing',
    })
  })
})

describe('hasCloudAuthCallbackDetails', () => {
  it('recognizes callbacks on the app root hash', () => {
    expect(
      hasCloudAuthCallbackDetails(
        'https://wilayah-presenter-3-0.pages.dev/#access_token=access-1&refresh_token=refresh-1&type=magiclink',
      ),
    ).toBe(true)
  })

  it('ignores ordinary app URLs', () => {
    expect(hasCloudAuthCallbackDetails('https://wilayah-presenter-3-0.pages.dev/')).toBe(
      false,
    )
  })
})

describe('getCloudAuthCallbackNextPath', () => {
  it('allows same-site path redirects', () => {
    expect(
      getCloudAuthCallbackNextPath(
        'https://wilayahpresenter.com/auth/callback?next=%2Fworkspaces%2Finvite%3Ftoken%3Dabc',
      ),
    ).toBe('/workspaces/invite?token=abc')
  })

  it('rejects absolute or protocol-relative redirects', () => {
    expect(
      getCloudAuthCallbackNextPath(
        'https://wilayahpresenter.com/auth/callback?next=https%3A%2F%2Fbad.example',
      ),
    ).toBeNull()
    expect(
      getCloudAuthCallbackNextPath(
        'https://wilayahpresenter.com/auth/callback?next=%2F%2Fbad.example',
      ),
    ).toBeNull()
  })
})

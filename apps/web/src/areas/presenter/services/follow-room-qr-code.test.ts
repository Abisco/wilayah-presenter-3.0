import { describe, expect, it } from 'vitest'

import { createFollowRoomQrCodeSvgDataUrl } from './follow-room-qr-code'

describe('follow room QR code service', () => {
  it('creates a browser-safe SVG data URL', () => {
    const dataUrl = createFollowRoomQrCodeSvgDataUrl({
      joinUrl: 'https://wilayahpresenter.com/follow?code=AB7KM9',
    })

    expect(dataUrl).toMatch(/^data:image\/svg\+xml;charset=utf-8,/)
    expect(decodeURIComponent(dataUrl)).toContain('<svg')
    expect(decodeURIComponent(dataUrl)).not.toContain('require(')
  })
})

import { renderSVG } from 'uqr'

export interface CreateFollowRoomQrCodeSvgDataUrlInput {
  joinUrl: string
}

export function createFollowRoomQrCodeSvgDataUrl({
  joinUrl,
}: CreateFollowRoomQrCodeSvgDataUrlInput): string {
  const svg = renderSVG(joinUrl, {
    blackColor: '#101418',
    border: 2,
    ecc: 'M',
    pixelSize: 8,
    whiteColor: '#fffdfa',
  })

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

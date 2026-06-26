import { describe, expect, it } from 'vitest'

import {
  createBackgroundAssetObjectKey,
  createBackgroundAssetUploadResponse,
  isSafeBackgroundAssetObjectKey,
  parseUploadVariantMetadata,
} from './background-assets'

describe('background asset Pages Function helpers', () => {
  it('creates persisted upload metadata with stable public routes', () => {
    const response = createBackgroundAssetUploadResponse({
      assetId: 'background:uploaded:Majlis Pattern:20260626120000',
      variants: [
        {
          blob: new Blob(['desktop-variant'], { type: 'image/webp' }),
          metadata: {
            blurRadius: 6,
            focalPoint: { x: 0.42, y: 0.58 },
            height: 1080,
            mime: 'image/webp',
            quality: 0.86,
            variant: 'desktop',
            width: 1920,
            zoom: 1.42,
          },
        },
        {
          blob: new Blob(['mobile-variant'], { type: 'image/webp' }),
          metadata: {
            blurRadius: 0,
            focalPoint: { x: 0.5, y: 0.5 },
            height: 1920,
            mime: 'image/webp',
            quality: 0.86,
            variant: 'mobile',
            width: 1080,
            zoom: 1,
          },
        },
      ],
    })

    expect(response).toMatchObject({
      persisted: true,
      primaryVariant: {
        blurRadius: 6,
        objectKey:
          'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
        publicUrl:
          '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
        variant: 'desktop',
        zoom: 1.42,
      },
      variants: [
        {
          byteSize: 15,
          focalPoint: { x: 0.42, y: 0.58 },
          variant: 'desktop',
        },
        {
          byteSize: 14,
          focalPoint: { x: 0.5, y: 0.5 },
          variant: 'mobile',
        },
      ],
    })
  })

  it('validates upload metadata boundaries', () => {
    expect(
      parseUploadVariantMetadata({
        blurRadius: 24,
        focalPoint: { x: 1, y: 0 },
        height: 1080,
        mime: 'image/webp',
        quality: 1,
        variant: 'desktop',
        width: 1920,
        zoom: 4,
      }),
    ).toEqual({
      blurRadius: 24,
      focalPoint: { x: 1, y: 0 },
      height: 1080,
      mime: 'image/webp',
      quality: 1,
      variant: 'desktop',
      width: 1920,
      zoom: 4,
    })

    expect(() =>
      parseUploadVariantMetadata({
        blurRadius: 25,
        focalPoint: { x: 0.5, y: 0.5 },
        height: 1080,
        mime: 'image/webp',
        quality: 0.86,
        variant: 'desktop',
        width: 1920,
        zoom: 1,
      }),
    ).toThrow('Processed variant blur radius is invalid.')
  })

  it('accepts only generated background asset object keys', () => {
    expect(
      createBackgroundAssetObjectKey({
        assetId: 'background:uploaded:Majlis Pattern:20260626120000',
        mime: 'image/webp',
        variant: 'desktop',
      }),
    ).toBe(
      'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
    )
    expect(
      isSafeBackgroundAssetObjectKey(
        'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
      ),
    ).toBe(true)
    expect(isSafeBackgroundAssetObjectKey('background-assets/../secret.webp')).toBe(
      false,
    )
    expect(isSafeBackgroundAssetObjectKey('other/background.webp')).toBe(false)
  })
})

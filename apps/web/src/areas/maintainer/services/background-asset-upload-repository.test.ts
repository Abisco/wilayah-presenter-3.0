import { describe, expect, it, vi } from 'vitest'

import { createDefaultBackgroundImageEditRecipe } from './background-image-editor'
import {
  createBrowserBackgroundAssetUploadRepository,
  createBackgroundAssetObjectKey,
  createBackgroundAssetPublicUrl,
  createExportOnlyBackgroundAssetUploadRepository,
} from './background-asset-upload-repository'

describe('background asset upload repository boundary', () => {
  it('creates deterministic object keys and same-origin public URLs', () => {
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
      createBackgroundAssetPublicUrl({
        assetId: 'background:uploaded:Majlis Pattern:20260626120000',
        mime: 'image/webp',
        variant: 'desktop',
      }),
    ).toBe(
      '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
    )
  })

  it('keeps export-only processed variants behind the upload interface', async () => {
    const repository = createExportOnlyBackgroundAssetUploadRepository()

    await expect(
      repository.uploadProcessedAsset({
        assetId: 'background:uploaded:majlis-pattern:20260626120000',
        variants: [
          {
            blob: new Blob(['desktop-variant'], { type: 'image/webp' }),
            recipe: createDefaultBackgroundImageEditRecipe('desktop'),
            variant: 'desktop',
          },
          {
            blob: new Blob(['mobile-variant'], { type: 'image/webp' }),
            recipe: createDefaultBackgroundImageEditRecipe('mobile'),
            variant: 'mobile',
          },
        ],
      }),
    ).resolves.toMatchObject({
      persisted: false,
      primaryVariant: {
        variant: 'desktop',
        publicUrl:
          '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
      },
      variants: [
        {
          byteSize: 15,
          height: 1080,
          objectKey:
            'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
          publicUrl:
            '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
          variant: 'desktop',
          width: 1920,
          zoom: 1,
        },
        {
          byteSize: 14,
          height: 1920,
          objectKey:
            'background-assets/background-uploaded-majlis-pattern-20260626120000/mobile.webp',
          publicUrl:
            '/background-assets/background-uploaded-majlis-pattern-20260626120000/mobile.webp',
          variant: 'mobile',
          width: 1080,
          zoom: 1,
        },
      ],
    })
  })

  it('rejects empty processed uploads', async () => {
    const repository = createExportOnlyBackgroundAssetUploadRepository()

    await expect(
      repository.uploadProcessedAsset({
        assetId: 'background:uploaded:majlis-pattern:20260626120000',
        variants: [],
      }),
    ).rejects.toThrow('At least one processed background variant is required.')
  })

  it('posts processed variants to the same-origin upload endpoint with auth', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        persisted: true,
        primaryVariant: {
          blurRadius: 0,
          byteSize: 15,
          focalPoint: { x: 0.5, y: 0.5 },
          height: 1080,
          mime: 'image/webp',
          objectKey:
            'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
          publicUrl:
            '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
          quality: 0.86,
          variant: 'desktop',
          width: 1920,
          zoom: 1,
        },
        variants: [
          {
            blurRadius: 0,
            byteSize: 15,
            focalPoint: { x: 0.5, y: 0.5 },
            height: 1080,
            mime: 'image/webp',
            objectKey:
              'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
            publicUrl:
              '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
            quality: 0.86,
            variant: 'desktop',
            width: 1920,
            zoom: 1,
          },
        ],
      }),
    )
    const repository = createBrowserBackgroundAssetUploadRepository({
      accessToken: 'access-token',
      endpoint: '/api/background-assets/upload',
      fetcher,
    })

    await expect(
      repository.uploadProcessedAsset({
        assetId: 'background:uploaded:majlis-pattern:20260626120000',
        variants: [
          {
            blob: new Blob(['desktop-variant'], { type: 'image/webp' }),
            recipe: createDefaultBackgroundImageEditRecipe('desktop'),
            variant: 'desktop',
          },
        ],
      }),
    ).resolves.toMatchObject({
      persisted: true,
      primaryVariant: {
        publicUrl:
          '/background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
        variant: 'desktop',
      },
    })

    expect(fetcher).toHaveBeenCalledOnce()

    const [, requestInit] = fetcher.mock.calls[0] ?? []
    expect(requestInit?.method).toBe('POST')
    expect(requestInit?.headers).toEqual({
      Authorization: 'Bearer access-token',
    })
    expect(requestInit?.body).toBeInstanceOf(FormData)

    const body = requestInit?.body as FormData
    expect(body.get('assetId')).toBe(
      'background:uploaded:majlis-pattern:20260626120000',
    )
    expect(body.get('variant:desktop')).toBeInstanceOf(Blob)
    const variantsValue = body.get('variants')

    expect(typeof variantsValue).toBe('string')
    expect(JSON.parse(typeof variantsValue === 'string' ? variantsValue : '')).toEqual([
      {
        blurRadius: 0,
        focalPoint: { x: 0.5, y: 0.5 },
        height: 1080,
        mime: 'image/webp',
        quality: 0.86,
        variant: 'desktop',
        width: 1920,
        zoom: 1,
      },
    ])
  })

  it('requires an access token for browser uploads', async () => {
    const repository = createBrowserBackgroundAssetUploadRepository({})

    await expect(
      repository.uploadProcessedAsset({
        assetId: 'background:uploaded:majlis-pattern:20260626120000',
        variants: [
          {
            blob: new Blob(['desktop-variant'], { type: 'image/webp' }),
            recipe: createDefaultBackgroundImageEditRecipe('desktop'),
            variant: 'desktop',
          },
        ],
      }),
    ).rejects.toThrow('Sign in before uploading processed background variants.')
  })
})

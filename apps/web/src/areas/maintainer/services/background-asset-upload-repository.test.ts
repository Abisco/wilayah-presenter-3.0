import { describe, expect, it } from 'vitest'

import { createDefaultBackgroundImageEditRecipe } from './background-image-editor'
import {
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
      '/background-assets/background%3Auploaded%3AMajlis%20Pattern%3A20260626120000/desktop.webp',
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
          '/background-assets/background%3Auploaded%3Amajlis-pattern%3A20260626120000/desktop.webp',
      },
      variants: [
        {
          byteSize: 15,
          height: 1080,
          objectKey:
            'background-assets/background-uploaded-majlis-pattern-20260626120000/desktop.webp',
          variant: 'desktop',
          width: 1920,
        },
        {
          byteSize: 14,
          height: 1920,
          objectKey:
            'background-assets/background-uploaded-majlis-pattern-20260626120000/mobile.webp',
          variant: 'mobile',
          width: 1080,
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
})

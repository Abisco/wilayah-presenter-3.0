import type {
  BackgroundImageEditRecipe,
  BackgroundImageEditVariant,
  BackgroundImageOutputMime,
} from './background-image-editor'

export interface ProcessedBackgroundAssetVariant {
  blob: Blob
  recipe: BackgroundImageEditRecipe
  variant: BackgroundImageEditVariant
}

export interface UploadedBackgroundAssetVariant {
  blurRadius: number
  byteSize: number
  height: number
  mime: BackgroundImageOutputMime
  objectKey: string
  publicUrl: string
  quality: number
  variant: BackgroundImageEditVariant
  width: number
}

export interface BackgroundAssetUploadInput {
  assetId: string
  variants: readonly ProcessedBackgroundAssetVariant[]
}

export interface BackgroundAssetUploadResult {
  persisted: boolean
  primaryVariant: UploadedBackgroundAssetVariant
  variants: readonly UploadedBackgroundAssetVariant[]
}

export interface BackgroundAssetUploadRepository {
  uploadProcessedAsset(
    input: BackgroundAssetUploadInput,
  ): Promise<BackgroundAssetUploadResult>
}

export function createExportOnlyBackgroundAssetUploadRepository(): BackgroundAssetUploadRepository {
  return {
    uploadProcessedAsset(input) {
      if (input.variants.length === 0) {
        return Promise.reject(
          new Error('At least one processed background variant is required.'),
        )
      }

      const variants = input.variants.map((variant) =>
        createUploadedBackgroundAssetVariant({
          assetId: input.assetId,
          variant,
        }),
      )
      const primaryVariant =
        variants.find((variant) => variant.variant === 'desktop') ?? variants[0]

      if (!primaryVariant) {
        return Promise.reject(
          new Error('At least one processed background variant is required.'),
        )
      }

      return Promise.resolve({
        persisted: false,
        primaryVariant,
        variants,
      })
    },
  }
}

export function createUploadedBackgroundAssetVariant(input: {
  assetId: string
  variant: ProcessedBackgroundAssetVariant
}): UploadedBackgroundAssetVariant {
  const recipe = input.variant.recipe

  return {
    blurRadius: recipe.blurRadius,
    byteSize: input.variant.blob.size,
    height: recipe.output.height,
    mime: recipe.output.mime,
    objectKey: createBackgroundAssetObjectKey({
      assetId: input.assetId,
      mime: recipe.output.mime,
      variant: input.variant.variant,
    }),
    publicUrl: createBackgroundAssetPublicUrl({
      assetId: input.assetId,
      mime: recipe.output.mime,
      variant: input.variant.variant,
    }),
    quality: recipe.output.quality,
    variant: input.variant.variant,
    width: recipe.output.width,
  }
}

export function createBackgroundAssetObjectKey(input: {
  assetId: string
  mime: BackgroundImageOutputMime
  variant: BackgroundImageEditVariant
}): string {
  return [
    'background-assets',
    slugifyObjectKeySegment(input.assetId),
    `${input.variant}.${backgroundImageMimeToExtension(input.mime)}`,
  ].join('/')
}

export function createBackgroundAssetPublicUrl(input: {
  assetId: string
  mime: BackgroundImageOutputMime
  variant: BackgroundImageEditVariant
}): string {
  return `/background-assets/${encodeURIComponent(input.assetId)}/${input.variant}.${backgroundImageMimeToExtension(input.mime)}`
}

export function backgroundImageMimeToExtension(
  mime: BackgroundImageOutputMime,
): 'jpg' | 'png' | 'webp' {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
  }
}

function slugifyObjectKeySegment(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'asset'
  )
}

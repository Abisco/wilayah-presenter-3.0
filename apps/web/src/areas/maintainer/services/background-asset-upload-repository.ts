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
  focalPoint: {
    x: number
    y: number
  }
  height: number
  mime: BackgroundImageOutputMime
  objectKey: string
  publicUrl: string
  quality: number
  variant: BackgroundImageEditVariant
  width: number
  zoom: number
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

export interface BrowserBackgroundAssetUploadRepositoryInput {
  accessToken?: string
  endpoint?: string
  fetcher?: typeof fetch
}

interface UploadVariantRequestMetadata {
  blurRadius: number
  focalPoint: {
    x: number
    y: number
  }
  height: number
  mime: BackgroundImageOutputMime
  quality: number
  variant: BackgroundImageEditVariant
  width: number
  zoom: number
}

const defaultUploadEndpoint = '/api/background-assets/upload'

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

export function createBrowserBackgroundAssetUploadRepository(
  input: BrowserBackgroundAssetUploadRepositoryInput,
): BackgroundAssetUploadRepository {
  const endpoint = input.endpoint ?? defaultUploadEndpoint
  const fetcher = input.fetcher ?? fetch

  return {
    async uploadProcessedAsset(uploadInput) {
      if (!input.accessToken) {
        throw new Error('Sign in before uploading processed background variants.')
      }

      if (uploadInput.variants.length === 0) {
        throw new Error('At least one processed background variant is required.')
      }

      const body = new FormData()
      const metadata = uploadInput.variants.map((variant) =>
        processedVariantToRequestMetadata(variant),
      )

      body.set('assetId', uploadInput.assetId)
      body.set('variants', JSON.stringify(metadata))

      for (const variant of uploadInput.variants) {
        body.set(
          `variant:${variant.variant}`,
          variant.blob,
          `${variant.variant}.${backgroundImageMimeToExtension(variant.recipe.output.mime)}`,
        )
      }

      const response = await fetcher(endpoint, {
        body,
        headers: {
          Authorization: `Bearer ${input.accessToken}`,
        },
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(await readUploadErrorMessage(response))
      }

      const responseBody: unknown = await response.json()

      return parseBackgroundAssetUploadResult(responseBody)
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
    focalPoint: recipe.focalPoint,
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
    zoom: recipe.zoom,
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
  return `/${createBackgroundAssetObjectKey(input)}`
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

function processedVariantToRequestMetadata(
  variant: ProcessedBackgroundAssetVariant,
): UploadVariantRequestMetadata {
  return {
    blurRadius: variant.recipe.blurRadius,
    focalPoint: variant.recipe.focalPoint,
    height: variant.recipe.output.height,
    mime: variant.recipe.output.mime,
    quality: variant.recipe.output.quality,
    variant: variant.variant,
    width: variant.recipe.output.width,
    zoom: variant.recipe.zoom,
  }
}

async function readUploadErrorMessage(response: Response): Promise<string> {
  const fallback = `Unable to upload processed background variants (${response.status}).`

  try {
    const body: unknown = await response.json()

    if (isRecord(body) && typeof body.error === 'string' && body.error.trim()) {
      return body.error
    }
  } catch {
    // Use the fallback below when the server does not return JSON.
  }

  return fallback
}

function parseBackgroundAssetUploadResult(
  body: unknown,
): BackgroundAssetUploadResult {
  if (!isRecord(body)) {
    throw new Error('Background upload endpoint returned an invalid response.')
  }

  if (body.persisted !== true) {
    throw new Error('Background upload endpoint did not persist the variants.')
  }

  const variants = readUploadedVariants(body.variants)
  const primaryVariant = readUploadedVariant(body.primaryVariant)

  if (!variants.some((variant) => variant.objectKey === primaryVariant.objectKey)) {
    throw new Error('Background upload endpoint returned an unknown primary variant.')
  }

  return {
    persisted: true,
    primaryVariant,
    variants,
  }
}

function readUploadedVariants(value: unknown): readonly UploadedBackgroundAssetVariant[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Background upload endpoint returned no processed variants.')
  }

  return value.map(readUploadedVariant)
}

function readUploadedVariant(value: unknown): UploadedBackgroundAssetVariant {
  if (!isRecord(value)) {
    throw new Error('Background upload endpoint returned invalid variant metadata.')
  }

  const focalPoint = readFocalPoint(value.focalPoint)
  const blurRadius = readNumber(value.blurRadius, 'blur radius')
  const byteSize = readNumber(value.byteSize, 'byte size')
  const height = readNumber(value.height, 'height')
  const mime = readMime(value.mime)
  const objectKey = readString(value.objectKey, 'object key')
  const publicUrl = readString(value.publicUrl, 'public URL')
  const quality = readNumber(value.quality, 'quality')
  const variant = readVariant(value.variant)
  const width = readNumber(value.width, 'width')
  const zoom = readNumber(value.zoom, 'zoom')

  return {
    blurRadius,
    byteSize,
    focalPoint,
    height,
    mime,
    objectKey,
    publicUrl,
    quality,
    variant,
    width,
    zoom,
  }
}

function readFocalPoint(value: unknown): UploadedBackgroundAssetVariant['focalPoint'] {
  if (!isRecord(value)) {
    throw new Error('Background upload endpoint returned an invalid focal point.')
  }

  return {
    x: readNumber(value.x, 'focal x'),
    y: readNumber(value.y, 'focal y'),
  }
}

function readMime(value: unknown): BackgroundImageOutputMime {
  if (value === 'image/webp' || value === 'image/jpeg' || value === 'image/png') {
    return value
  }

  throw new Error('Background upload endpoint returned an unsupported MIME type.')
}

function readVariant(value: unknown): BackgroundImageEditVariant {
  if (value === 'desktop' || value === 'mobile') {
    return value
  }

  throw new Error('Background upload endpoint returned an unsupported variant.')
}

function readNumber(value: unknown, label: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  throw new Error(`Background upload endpoint returned an invalid ${label}.`)
}

function readString(value: unknown, label: string): string {
  if (typeof value === 'string' && value.trim()) {
    return value
  }

  throw new Error(`Background upload endpoint returned an invalid ${label}.`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

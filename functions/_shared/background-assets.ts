export type BackgroundImageEditVariant = 'desktop' | 'mobile'
export type BackgroundImageOutputMime = 'image/webp' | 'image/jpeg' | 'image/png'

export interface BackgroundAssetUploadVariantMetadata {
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

export interface UploadedBackgroundAssetVariantMetadata extends BackgroundAssetUploadVariantMetadata {
  byteSize: number
  objectKey: string
  publicUrl: string
}

export interface BackgroundAssetUploadResponse {
  persisted: true
  primaryVariant: UploadedBackgroundAssetVariantMetadata
  variants: readonly UploadedBackgroundAssetVariantMetadata[]
}

export interface R2BucketBinding {
  get(key: string): Promise<R2ObjectBody | null>
  put(
    key: string,
    value: Blob | ArrayBuffer | ReadableStream | string,
    options?: {
      customMetadata?: Record<string, string>
      httpMetadata?: {
        cacheControl?: string
        contentType?: string
      }
    },
  ): Promise<unknown>
}

export interface R2ObjectBody {
  body: ReadableStream
  httpEtag?: string
  size?: number
  writeHttpMetadata?: (headers: Headers) => void
}

export interface PagesFunctionContext<Env> {
  env: Env
  params: Record<string, string | string[] | undefined>
  request: Request
}

export type PagesFunction<Env> = (
  context: PagesFunctionContext<Env>,
) => Promise<Response> | Response

const maxAssetIdLength = 200
const maxVariantCount = 2
const maxVariantByteSize = 8 * 1024 * 1024
const backgroundAssetObjectPrefix = 'background-assets'

export function createBackgroundAssetUploadResponse(input: {
  assetId: string
  variants: readonly {
    blob: Blob
    metadata: BackgroundAssetUploadVariantMetadata
  }[]
}): BackgroundAssetUploadResponse {
  if (input.variants.length === 0 || input.variants.length > maxVariantCount) {
    throw new Error('Upload one desktop and/or mobile processed variant.')
  }

  const variants = input.variants.map((variant) =>
    createUploadedBackgroundAssetVariantMetadata({
      assetId: input.assetId,
      byteSize: variant.blob.size,
      metadata: variant.metadata,
    }),
  )
  const primaryVariant =
    variants.find((variant) => variant.variant === 'desktop') ?? variants[0]

  if (!primaryVariant) {
    throw new Error('Upload one desktop and/or mobile processed variant.')
  }

  return {
    persisted: true,
    primaryVariant,
    variants,
  }
}

export function createUploadedBackgroundAssetVariantMetadata(input: {
  assetId: string
  byteSize: number
  metadata: BackgroundAssetUploadVariantMetadata
}): UploadedBackgroundAssetVariantMetadata {
  assertValidAssetId(input.assetId)
  assertValidVariantMetadata(input.metadata)

  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0) {
    throw new Error('Processed background variant is empty.')
  }

  if (input.byteSize > maxVariantByteSize) {
    throw new Error('Processed background variant is too large.')
  }

  const objectKey = createBackgroundAssetObjectKey({
    assetId: input.assetId,
    mime: input.metadata.mime,
    variant: input.metadata.variant,
  })

  return {
    ...input.metadata,
    byteSize: input.byteSize,
    objectKey,
    publicUrl: `/${objectKey}`,
  }
}

export function createBackgroundAssetObjectKey(input: {
  assetId: string
  mime: BackgroundImageOutputMime
  variant: BackgroundImageEditVariant
}): string {
  assertValidAssetId(input.assetId)

  return [
    backgroundAssetObjectPrefix,
    slugifyObjectKeySegment(input.assetId),
    `${input.variant}.${backgroundImageMimeToExtension(input.mime)}`,
  ].join('/')
}

export function parseUploadVariantMetadata(
  value: unknown,
): BackgroundAssetUploadVariantMetadata {
  if (!isRecord(value)) {
    throw new Error('Processed variant metadata is invalid.')
  }

  const metadata = {
    blurRadius: readFiniteNumber(value.blurRadius, 'blur radius'),
    focalPoint: parseFocalPoint(value.focalPoint),
    height: readPositiveInteger(value.height, 'height'),
    mime: parseMime(value.mime),
    quality: readFiniteNumber(value.quality, 'quality'),
    variant: parseVariant(value.variant),
    width: readPositiveInteger(value.width, 'width'),
    zoom: readFiniteNumber(value.zoom, 'zoom'),
  }

  assertValidVariantMetadata(metadata)

  return metadata
}

export function isSafeBackgroundAssetObjectKey(objectKey: string): boolean {
  if (!objectKey.startsWith(`${backgroundAssetObjectPrefix}/`)) {
    return false
  }

  if (objectKey.includes('..') || objectKey.includes('\\')) {
    return false
  }

  const segments = objectKey.split('/')

  return (
    segments.length === 3 &&
    Boolean(segments[1]) &&
    /^(desktop|mobile)\.(webp|jpg|png)$/.test(segments[2] ?? '')
  )
}

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json; charset=utf-8')

  return new Response(JSON.stringify(body), {
    ...init,
    headers,
  })
}

export function errorResponse(error: string, status: number): Response {
  return jsonResponse({ error }, { status })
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

export function assertValidUploadBlob(input: {
  blob: File
  metadata: BackgroundAssetUploadVariantMetadata
}): void {
  if (input.blob.size <= 0) {
    throw new Error(`Processed ${input.metadata.variant} variant is empty.`)
  }

  if (input.blob.size > maxVariantByteSize) {
    throw new Error(`Processed ${input.metadata.variant} variant is too large.`)
  }

  if (input.blob.type && input.blob.type !== input.metadata.mime) {
    throw new Error(`Processed ${input.metadata.variant} variant MIME mismatch.`)
  }
}

function assertValidAssetId(assetId: string): void {
  const trimmedAssetId = assetId.trim()

  if (trimmedAssetId.length < 3 || trimmedAssetId.length > maxAssetIdLength) {
    throw new Error('Background asset ID is invalid.')
  }
}

function assertValidVariantMetadata(
  metadata: BackgroundAssetUploadVariantMetadata,
): void {
  parseVariant(metadata.variant)
  parseMime(metadata.mime)

  if (!Number.isInteger(metadata.width) || metadata.width <= 0) {
    throw new Error('Processed variant width is invalid.')
  }

  if (!Number.isInteger(metadata.height) || metadata.height <= 0) {
    throw new Error('Processed variant height is invalid.')
  }

  if (
    !Number.isFinite(metadata.quality) ||
    metadata.quality < 0.1 ||
    metadata.quality > 1
  ) {
    throw new Error('Processed variant quality is invalid.')
  }

  if (!Number.isFinite(metadata.zoom) || metadata.zoom < 1 || metadata.zoom > 4) {
    throw new Error('Processed variant zoom is invalid.')
  }

  if (
    !Number.isFinite(metadata.blurRadius) ||
    metadata.blurRadius < 0 ||
    metadata.blurRadius > 24
  ) {
    throw new Error('Processed variant blur radius is invalid.')
  }

  if (
    !Number.isFinite(metadata.focalPoint.x) ||
    metadata.focalPoint.x < 0 ||
    metadata.focalPoint.x > 1 ||
    !Number.isFinite(metadata.focalPoint.y) ||
    metadata.focalPoint.y < 0 ||
    metadata.focalPoint.y > 1
  ) {
    throw new Error('Processed variant focal point is invalid.')
  }
}

function parseFocalPoint(
  value: unknown,
): BackgroundAssetUploadVariantMetadata['focalPoint'] {
  if (!isRecord(value)) {
    throw new Error('Processed variant focal point is invalid.')
  }

  return {
    x: readFiniteNumber(value.x, 'focal x'),
    y: readFiniteNumber(value.y, 'focal y'),
  }
}

function parseMime(value: unknown): BackgroundImageOutputMime {
  if (value === 'image/webp' || value === 'image/jpeg' || value === 'image/png') {
    return value
  }

  throw new Error('Processed variant MIME type is invalid.')
}

function parseVariant(value: unknown): BackgroundImageEditVariant {
  if (value === 'desktop' || value === 'mobile') {
    return value
  }

  throw new Error('Processed variant target is invalid.')
}

function readPositiveInteger(value: unknown, label: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value
  }

  throw new Error(`Processed variant ${label} is invalid.`)
}

function readFiniteNumber(value: unknown, label: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  throw new Error(`Processed variant ${label} is invalid.`)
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

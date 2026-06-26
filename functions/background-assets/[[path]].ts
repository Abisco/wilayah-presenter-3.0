import {
  errorResponse,
  isSafeBackgroundAssetObjectKey,
  type PagesFunction,
  type R2BucketBinding,
} from '../_shared/background-assets'

interface Env {
  BACKGROUND_ASSETS?: R2BucketBinding
}

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  if (!env.BACKGROUND_ASSETS) {
    return errorResponse('Background asset storage is not configured.', 500)
  }

  const objectKey = readObjectKey(params.path)

  if (!objectKey || !isSafeBackgroundAssetObjectKey(objectKey)) {
    return errorResponse('Background asset path is invalid.', 404)
  }

  const object = await env.BACKGROUND_ASSETS.get(objectKey)

  if (!object) {
    return errorResponse('Background asset was not found.', 404)
  }

  const headers = new Headers()
  object.writeHttpMetadata?.(headers)
  headers.set('Cache-Control', headers.get('Cache-Control') ?? 'public, max-age=3600')

  if (object.httpEtag) {
    headers.set('ETag', object.httpEtag)
  }

  if (!headers.get('Content-Type')) {
    headers.set('Content-Type', contentTypeFromObjectKey(objectKey))
  }

  return new Response(object.body, {
    headers,
    status: 200,
  })
}

function readObjectKey(pathParam: string | string[] | undefined): string | null {
  const path = Array.isArray(pathParam) ? pathParam.join('/') : pathParam

  if (!path) {
    return null
  }

  return `background-assets/${path.replace(/^\/+/, '')}`
}

function contentTypeFromObjectKey(objectKey: string): string {
  if (objectKey.endsWith('.webp')) {
    return 'image/webp'
  }

  if (objectKey.endsWith('.png')) {
    return 'image/png'
  }

  return 'image/jpeg'
}

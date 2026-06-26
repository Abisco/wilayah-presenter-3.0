import {
  assertValidUploadBlob,
  createBackgroundAssetUploadResponse,
  errorResponse,
  jsonResponse,
  parseUploadVariantMetadata,
  type BackgroundAssetUploadVariantMetadata,
  type PagesFunction,
  type R2BucketBinding,
} from '../../_shared/background-assets'
import {
  requirePlatformAdmin,
  type PlatformAdminAuthEnv,
} from '../../_shared/platform-admin-auth'

interface Env extends PlatformAdminAuthEnv {
  BACKGROUND_ASSETS?: R2BucketBinding
}

export const onRequestOptions: PagesFunction<Env> = () =>
  new Response(null, { status: 204 })

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  if (!env.BACKGROUND_ASSETS) {
    return errorResponse('Background asset R2 binding is not configured.', 500)
  }

  const authError = await requirePlatformAdmin({ env, request })

  if (authError) {
    return authError
  }

  let form: FormData

  try {
    form = await request.formData()
  } catch {
    return errorResponse('Upload processed background variants as form data.', 400)
  }

  try {
    const assetId = readFormString(form, 'assetId')
    const metadata = readUploadMetadata(form)
    const uploadVariants = metadata.map((variantMetadata) => {
      const blob = form.get(`variant:${variantMetadata.variant}`)

      if (!(blob instanceof File)) {
        throw new Error(`Processed ${variantMetadata.variant} variant is missing.`)
      }

      assertValidUploadBlob({
        blob,
        metadata: variantMetadata,
      })

      return {
        blob,
        metadata: variantMetadata,
      }
    })
    const responseBody = createBackgroundAssetUploadResponse({
      assetId,
      variants: uploadVariants,
    })

    await Promise.all(
      responseBody.variants.map(async (variant) => {
        const blob = uploadVariants.find(
          (uploadVariant) => uploadVariant.metadata.variant === variant.variant,
        )?.blob

        if (!blob) {
          throw new Error(`Processed ${variant.variant} variant is missing.`)
        }

        await env.BACKGROUND_ASSETS?.put(variant.objectKey, blob, {
          customMetadata: {
            assetId,
            blurRadius: String(variant.blurRadius),
            height: String(variant.height),
            quality: String(variant.quality),
            variant: variant.variant,
            width: String(variant.width),
            zoom: String(variant.zoom),
          },
          httpMetadata: {
            cacheControl: 'public, max-age=31536000, immutable',
            contentType: variant.mime,
          },
        })
      }),
    )

    return jsonResponse(responseBody)
  } catch (error) {
    return errorResponse(
      error instanceof Error
        ? error.message
        : 'Unable to upload processed background variants.',
      400,
    )
  }
}

function readUploadMetadata(
  form: FormData,
): readonly BackgroundAssetUploadVariantMetadata[] {
  const rawMetadata = readFormString(form, 'variants')
  const parsedMetadata: unknown = JSON.parse(rawMetadata)

  if (!Array.isArray(parsedMetadata)) {
    throw new Error('Processed variant metadata is invalid.')
  }

  return parsedMetadata.map(parseUploadVariantMetadata)
}

function readFormString(form: FormData, key: string): string {
  const value = form.get(key)

  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Missing ${key} field.`)
  }

  return value
}

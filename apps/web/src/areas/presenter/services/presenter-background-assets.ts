import {
  recommendBackgroundAssets,
  type BackgroundAsset,
  type BackgroundAssetCatalog,
  type BackgroundAssetRecommendationContext,
  type ContentItem,
  type OutputLookKind,
  type RecommendedBackgroundAsset,
} from '@wilayah/domain'

import { createBrowserBackgroundAssetRepository } from '../../background-assets/services'
import { getPresenterTemplateWorkId } from './presenter-display-template'
import type { PresenterDisplaySettings } from './presenter-state'

export type PresenterBackgroundAssetCatalogSetupResult =
  | {
      ok: true
      repository: PresenterBackgroundAssetCatalogRepository
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface PresenterBackgroundAssetCatalogRepository {
  listApprovedCatalog(): Promise<BackgroundAssetCatalog>
}

export interface PresenterBackgroundAssetOption {
  asset: BackgroundAsset
  recommendation: RecommendedBackgroundAsset | null
}

export function createBrowserPresenterBackgroundAssetCatalogRepository(
  env: ImportMetaEnv,
): PresenterBackgroundAssetCatalogSetupResult {
  const setup = createBrowserBackgroundAssetRepository(env)

  if (!setup.ok) {
    return setup
  }

  return {
    ok: true,
    repository: {
      listApprovedCatalog: () => setup.repository.listApprovedCatalog(),
    },
  }
}

export function getPresenterBackgroundAssetOptions({
  catalog,
  content,
  outputLook,
}: {
  catalog: BackgroundAssetCatalog
  content: ContentItem | null
  outputLook: OutputLookKind
}): readonly PresenterBackgroundAssetOption[] {
  const recommendations = content
    ? recommendBackgroundAssets({
        catalog,
        context: createBackgroundAssetRecommendationContext(content, outputLook),
      })
    : []
  const recommendedByAssetId = new Map(
    recommendations.map((recommendation) => [recommendation.asset.id, recommendation]),
  )
  const recommendedRankByAssetId = new Map(
    recommendations.map((recommendation, index) => [recommendation.asset.id, index]),
  )
  const recommendedAssetIds = new Set(recommendations.map(({ asset }) => asset.id))
  const remainingAssets = catalog.assets.filter((asset) => {
    return (
      !recommendedAssetIds.has(asset.id) &&
      assetCanRenderForOutputLook(asset, outputLook) &&
      assetIsApproved(asset)
    )
  })

  return [...recommendations.map(({ asset }) => asset), ...remainingAssets]
    .sort((left, right) => {
      const leftRecommended = recommendedRankByAssetId.get(left.id)
      const rightRecommended = recommendedRankByAssetId.get(right.id)

      return (
        (leftRecommended ?? Number.POSITIVE_INFINITY) -
          (rightRecommended ?? Number.POSITIVE_INFINITY) ||
        left.title.localeCompare(right.title) ||
        left.id.localeCompare(right.id)
      )
    })
    .map((asset) => ({
      asset,
      recommendation: recommendedByAssetId.get(asset.id) ?? null,
    }))
}

export function getSelectedPresenterBackgroundAsset({
  assetId,
  catalog,
  outputLook,
}: {
  assetId: string | null
  catalog: BackgroundAssetCatalog | null
  outputLook: OutputLookKind
}): BackgroundAsset | null {
  if (!assetId || !catalog) {
    return null
  }

  return (
    catalog.assets.find(
      (asset) =>
        asset.id === assetId &&
        assetIsApproved(asset) &&
        assetCanRenderForOutputLook(asset, outputLook),
    ) ?? null
  )
}

export function getEffectivePresenterBackgroundAsset({
  catalog,
  content,
  display,
}: {
  catalog: BackgroundAssetCatalog | null
  content: ContentItem | null
  display: PresenterDisplaySettings
}): BackgroundAsset | null {
  if (
    !catalog ||
    display.outputBackgroundColor ||
    display.backgroundAssetMode === 'style'
  ) {
    return null
  }

  if (display.backgroundAssetMode === 'manual') {
    return getSelectedPresenterBackgroundAsset({
      assetId: display.backgroundAssetId,
      catalog,
      outputLook: display.outputLook,
    })
  }

  if (!content) {
    return null
  }

  return (
    getPresenterBackgroundAssetOptions({
      catalog,
      content,
      outputLook: display.outputLook,
    }).find((option) => option.recommendation)?.asset ?? null
  )
}

function createBackgroundAssetRecommendationContext(
  content: ContentItem,
  outputLook: OutputLookKind,
): BackgroundAssetRecommendationContext {
  return {
    contentKind: content.kind,
    sourceKind: content.source.sourceKind,
    outputLook,
    ...(content.tags.length > 0 ? { tagIds: content.tags.map((tag) => tag.id) } : {}),
    ...createOptionalWorkContext(content),
  }
}

function createOptionalWorkContext(
  content: ContentItem,
): { workId: string } | Record<string, never> {
  const workId = getPresenterTemplateWorkId(content)

  return workId ? { workId } : {}
}

function assetCanRenderForOutputLook(
  asset: BackgroundAsset,
  outputLook: OutputLookKind,
): boolean {
  return !asset.allowedOutputLooks || asset.allowedOutputLooks.includes(outputLook)
}

function assetIsApproved(asset: BackgroundAsset): boolean {
  return !asset.moderationState || asset.moderationState === 'approved_public'
}

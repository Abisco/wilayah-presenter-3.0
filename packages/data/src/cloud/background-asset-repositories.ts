import type {
  BackgroundAsset,
  BackgroundAssetCatalog,
  BackgroundAssetRecommendationRule,
  ModerationState,
} from '@wilayah/domain'

export interface CloudBackgroundAssetRecord extends BackgroundAsset {
  createdAt: string
  updatedAt: string
  createdByUserId?: string
  reviewedByUserId?: string
  reviewNote?: string
}

export interface CloudBackgroundAssetRuleRecord extends BackgroundAssetRecommendationRule {
  createdAt: string
  updatedAt: string
}

export interface CloudBackgroundAssetListInput {
  limit?: number
  moderationState?: ModerationState | 'all'
}

export interface CloudBackgroundAssetRepository {
  listApprovedCatalog(): Promise<BackgroundAssetCatalog>
  listAssets(
    input?: CloudBackgroundAssetListInput,
  ): Promise<readonly CloudBackgroundAssetRecord[]>
  saveAsset(asset: CloudBackgroundAssetRecord): Promise<CloudBackgroundAssetRecord>
  saveRule(rule: CloudBackgroundAssetRuleRecord): Promise<CloudBackgroundAssetRuleRecord>
}

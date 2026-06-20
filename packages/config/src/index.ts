export const appConfig = {
  productName: 'Wilayah Presenter',
  projectOwnerScope: 'personal',
  domains: {
    production: 'wilayahpresenter.com',
    beta: 'beta.wilayahpresenter.com',
  },
  hosting: {
    beta: 'Cloudflare Pages',
    legacyProduction: 'Netlify',
  },
  analytics: {
    provider: 'PostHog',
    captureByDefault: false,
  },
} as const

export const defaultFeatureFlags = {
  aiAssistant: false,
  publicPublishing: false,
  audioFollowAlong: false,
  desktopTauriShell: false,
  sourceImportJobs: false,
} as const

export type FeatureFlagName = keyof typeof defaultFeatureFlags

export type FeatureFlagOverrides = Partial<Record<FeatureFlagName, boolean>>

export function isFeatureEnabled(
  flagName: FeatureFlagName,
  overrides: FeatureFlagOverrides = {},
): boolean {
  return overrides[flagName] ?? defaultFeatureFlags[flagName]
}

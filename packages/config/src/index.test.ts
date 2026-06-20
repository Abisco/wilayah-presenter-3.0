import { describe, expect, it } from 'vitest'

import { appConfig, isFeatureEnabled } from './index'

describe('app config', () => {
  it('keeps the project in personal scope and ships beta separately', () => {
    expect(appConfig.projectOwnerScope).toBe('personal')
    expect(appConfig.domains.beta).toBe('beta.wilayahpresenter.com')
    expect(appConfig.hosting.legacyProduction).toBe('Netlify')
  })

  it('keeps AI disabled unless explicitly enabled', () => {
    expect(isFeatureEnabled('aiAssistant')).toBe(false)
    expect(isFeatureEnabled('aiAssistant', { aiAssistant: true })).toBe(true)
  })
})

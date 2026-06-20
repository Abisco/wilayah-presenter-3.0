import { describe, expect, it } from 'vitest'

import { decideAiUsage } from './index'
import type { AiEntitlement } from './index'

const entitlement: AiEntitlement = {
  status: 'enabled',
  monthlyRequestLimit: 100,
  monthlyTokenLimit: 100_000,
  allowedUseCases: ['layout_suggestions'],
}

describe('AI usage decisions', () => {
  it('blocks guests even when a use case exists', () => {
    expect(
      decideAiUsage(
        { accessTier: 'guest-local', useCase: 'layout_suggestions', userGrants: [] },
        entitlement,
      ),
    ).toMatchObject({ allowed: false })
  })

  it('allows approved workspaces', () => {
    expect(
      decideAiUsage(
        {
          accessTier: 'approved-workspace',
          useCase: 'layout_suggestions',
          userGrants: [],
          workspaceId: 'mosque_1',
        },
        entitlement,
      ),
    ).toMatchObject({ allowed: true })
  })
})

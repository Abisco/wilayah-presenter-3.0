import type { AccessTier, UserGrant } from '@wilayah/domain'
import { hasPlatformSuperAdminGrant } from '@wilayah/domain'

export type AiUseCase =
  | 'draft_translation'
  | 'layout_suggestions'
  | 'source_search_expansion'
  | 'content_moderation_assist'
  | 'slide_break_suggestions'

export interface AiEntitlement {
  status: 'disabled' | 'enabled'
  monthlyRequestLimit: number
  monthlyTokenLimit: number
  allowedUseCases: readonly AiUseCase[]
}

export interface AiUsageRequest {
  accessTier: AccessTier
  useCase: AiUseCase
  userGrants: readonly UserGrant[]
  workspaceId?: string
}

export interface AiUsageDecision {
  allowed: boolean
  reason: string
}

export interface AiProviderAdapter {
  readonly name: string
  generateText(input: {
    prompt: string
    systemPolicy: string
    maxOutputTokens: number
  }): Promise<{ text: string; providerTraceId?: string }>
}

export function decideAiUsage(
  request: AiUsageRequest,
  entitlement: AiEntitlement,
): AiUsageDecision {
  if (entitlement.status === 'disabled') {
    return { allowed: false, reason: 'AI is disabled for this account or workspace.' }
  }

  if (!entitlement.allowedUseCases.includes(request.useCase)) {
    return { allowed: false, reason: 'AI use case is not enabled for this account.' }
  }

  if (hasPlatformSuperAdminGrant(request.userGrants)) {
    return { allowed: true, reason: 'Platform super admin entitlement.' }
  }

  if (request.accessTier !== 'approved-workspace') {
    return {
      allowed: false,
      reason: 'AI requires an approved mosque workspace or platform approval.',
    }
  }

  return { allowed: true, reason: 'Approved workspace entitlement.' }
}

export const shiaAiSystemPolicy =
  'You are assisting a Shia Ithna Ashari mosque presentation operator. Be cautious with religious claims, cite source needs, never invent Qur’an, hadith, du’a, ziyarat, names, events, or rulings, and keep generated output reviewable before live display.'

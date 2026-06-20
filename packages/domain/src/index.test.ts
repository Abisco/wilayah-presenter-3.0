import { describe, expect, it } from 'vitest'

import {
  createTextSegment,
  getDefaultDirection,
  hasPlatformSuperAdminGrant,
  hasWorkspaceEditorGrant,
  isReligiousContent,
} from './index'

describe('domain primitives', () => {
  it('sets expected writing direction from language codes', () => {
    expect(getDefaultDirection('ar')).toBe('rtl')
    expect(getDefaultDirection('ur')).toBe('rtl')
    expect(getDefaultDirection('en')).toBe('ltr')
  })

  it('creates text segments without leaking undefined optional fields', () => {
    expect(
      createTextSegment({
        id: 'seg_1',
        role: 'primary',
        text: 'السلام عليكم',
        language: 'ar',
      }),
    ).toEqual({
      id: 'seg_1',
      role: 'primary',
      text: 'السلام عليكم',
      language: 'ar',
      direction: 'rtl',
    })
  })

  it('distinguishes religious corpus items from operational text', () => {
    expect(isReligiousContent('quran_verse')).toBe(true)
    expect(isReligiousContent('announcement')).toBe(false)
  })

  it('allows one user to hold platform and workspace grants independently', () => {
    const grants = [
      { scope: 'platform', role: 'platform_super_admin' },
      { scope: 'workspace', workspaceId: 'mosque_1', role: 'workspace_editor' },
    ] as const

    expect(hasPlatformSuperAdminGrant(grants)).toBe(true)
    expect(hasWorkspaceEditorGrant(grants, 'mosque_1')).toBe(true)
    expect(hasWorkspaceEditorGrant(grants, 'mosque_2')).toBe(false)
  })
})

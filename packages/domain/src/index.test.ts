import { describe, expect, it } from 'vitest'

import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
  createPresentationTextDocument,
  createTextSegment,
  getDefaultDirection,
  hasPlatformSuperAdminGrant,
  isActiveManualCountdownTimer,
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

  it('keeps presentation text metadata separate from plain segment text', () => {
    const presentationText = createPresentationTextDocument({
      plainText: 'Please move forward.',
      spans: [
        {
          id: 'span:emphasis',
          start: 7,
          end: 11,
          marks: ['bold', 'highlight'],
        },
      ],
    }).document

    expect(
      createTextSegment({
        id: 'seg_1',
        role: 'primary',
        text: 'Please move forward to make room.',
        language: 'en',
        ...(presentationText ? { presentationText } : {}),
      }),
    ).toMatchObject({
      id: 'seg_1',
      text: 'Please move forward to make room.',
      presentationText: {
        plainText: 'Please move forward.',
        spans: [
          {
            id: 'span:emphasis',
            start: 7,
            end: 11,
            marks: ['bold', 'highlight'],
          },
        ],
      },
    })
  })

  it('distinguishes religious corpus items from operational text', () => {
    expect(isReligiousContent('quran_verse')).toBe(true)
    expect(isReligiousContent('announcement')).toBe(false)
  })

  it('models reusable timer specs separately from active timer instances', () => {
    const spec = createManualCountdownTimerSpec({
      label: 'Maghrib in:',
      durationSeconds: 1904,
      supportingText: 'Please prepare for salah.',
    })
    const active = activateManualCountdownTimer(spec, {
      startedAt: '2026-06-26T23:00:00.000Z',
      endsAt: '2026-06-26T23:31:44.000Z',
    })

    expect(spec).toEqual({
      type: 'manual_countdown',
      label: 'Maghrib in:',
      durationSeconds: 1904,
      language: 'en',
      direction: 'ltr',
      supportingText: 'Please prepare for salah.',
    })
    expect(isActiveManualCountdownTimer(spec)).toBe(false)
    expect(isActiveManualCountdownTimer(active)).toBe(true)
    expect(active).toMatchObject({
      startedAt: '2026-06-26T23:00:00.000Z',
      endsAt: '2026-06-26T23:31:44.000Z',
      durationSeconds: 1904,
    })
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

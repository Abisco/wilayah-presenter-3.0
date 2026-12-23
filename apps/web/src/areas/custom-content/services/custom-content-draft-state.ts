import type { CustomContentDraftInput } from './custom-content-library'

export const defaultCustomContentInput: CustomContentDraftInput = {
  kind: 'announcement',
  title: '',
  primaryText: '',
  primaryLanguage: 'en',
  translationText: '',
  translationLanguage: 'en',
  transliterationText: '',
  transliterationLanguage: 'en',
  preferredOutputLook: 'alert-banner',
}

function comparableDraft(input: CustomContentDraftInput) {
  return {
    kind: input.kind,
    mode: input.mode ?? 'static_text',
    title: input.title,
    primaryText: input.primaryText,
    primaryLanguage: input.primaryLanguage,
    translationText: input.translationText,
    translationLanguage: input.translationLanguage,
    transliterationText: input.transliterationText,
    transliterationLanguage: input.transliterationLanguage,
    preferredOutputLook: input.preferredOutputLook,
    timerLabel: input.timer?.label ?? '',
    timerDurationSeconds: input.timer?.durationSeconds ?? 0,
    timerSupportingText: input.timer?.supportingText ?? '',
  }
}

/**
 * True when the draft is exactly what was loaded into it (or is still empty), so loading
 * another quick start or saved item over it loses nothing the operator typed.
 */
export function isCustomContentDraftPristine(
  input: CustomContentDraftInput,
  baseline: CustomContentDraftInput = defaultCustomContentInput,
): boolean {
  return (
    JSON.stringify(comparableDraft(input)) === JSON.stringify(comparableDraft(baseline))
  )
}

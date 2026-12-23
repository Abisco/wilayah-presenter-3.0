export type ReplacePromptEvent = 'replace' | 'keep' | 'escape'

export interface ReplacePromptDecision {
  /** True only for an explicit Replace draft; Escape and Keep draft leave the draft alone. */
  applyLoad: boolean
  /** Where focus goes once the prompt closes, so it never falls to the page's present keys. */
  focus: 'opener' | 'title'
}

/** Escape is the same answer as Keep draft. Focus returns to the chip that asked, if it is still there. */
export function decideReplacePrompt(
  event: ReplacePromptEvent,
  openerAttached: boolean,
): ReplacePromptDecision {
  return {
    applyLoad: event === 'replace',
    focus: openerAttached ? 'opener' : 'title',
  }
}

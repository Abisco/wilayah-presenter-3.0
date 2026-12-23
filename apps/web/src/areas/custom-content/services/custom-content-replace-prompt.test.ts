import { describe, expect, it } from 'vitest'

import { decideReplacePrompt } from './custom-content-replace-prompt'

describe('decideReplacePrompt', () => {
  it('loads only on an explicit Replace draft', () => {
    expect(decideReplacePrompt('replace', true).applyLoad).toBe(true)
    expect(decideReplacePrompt('keep', true).applyLoad).toBe(false)
    expect(decideReplacePrompt('escape', true).applyLoad).toBe(false)
  })

  it('returns focus to the chip that opened the prompt, else the title', () => {
    expect(decideReplacePrompt('keep', true).focus).toBe('opener')
    expect(decideReplacePrompt('escape', true).focus).toBe('opener')
    expect(decideReplacePrompt('replace', false).focus).toBe('title')
  })
})

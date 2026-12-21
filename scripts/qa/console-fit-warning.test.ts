import { describe, expect, it } from 'vitest'

import { judgeConsoleFitWarning, type ConsoleFitWarning } from './console-fit-warning'

const alert = { kind: 'below_floor', text: 'Too small to read.' }
const actions = [
  { language: 'arabic', label: 'Show only Arabic', disabled: false },
  { language: 'translation', label: 'Show only English', disabled: false },
]

describe('judgeConsoleFitWarning', () => {
  it('accepts the warning with both actions', () => {
    expect(judgeConsoleFitWarning({ alert, actions })).toEqual([])
  })

  it('rejects a console that shows no warning', () => {
    expect(judgeConsoleFitWarning({ alert: null, actions: [] })).toEqual([
      'the console shows no text-size warning',
    ])
  })

  it('rejects a warning without the Show-only actions', () => {
    const warning: ConsoleFitWarning = { alert, actions: actions.slice(0, 1) }
    expect(judgeConsoleFitWarning(warning)).toEqual([
      'the console has no "Show only English" action',
    ])
  })

  it('accepts one disabled action when the other still works', () => {
    const warning: ConsoleFitWarning = {
      alert,
      actions: [{ ...actions[0]!, disabled: true }, actions[1]!],
    }
    expect(judgeConsoleFitWarning(warning)).toEqual([])
  })

  it('rejects a warning whose actions are all disabled', () => {
    const warning: ConsoleFitWarning = {
      alert,
      actions: actions.map((action) => ({ ...action, disabled: true })),
    }
    expect(judgeConsoleFitWarning(warning)).toEqual([
      'every Show-only action is disabled',
    ])
  })
})

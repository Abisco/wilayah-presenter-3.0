import { describe, expect, it } from 'vitest'

import { createBrowser, type Reply } from './agent-browser'

const lostReply: Reply = {
  success: false,
  data: null,
  error: 'Failed to read (the command reached the daemon but no response came back)',
}
const ok: Reply = { success: true, data: { result: 'done' }, error: null }

function scripted(replies: Reply[]) {
  const calls: string[][] = []
  const browser = createBrowser('qa-test', (args) => {
    calls.push(args)
    return replies[calls.length - 1] ?? ok
  })
  return { browser, calls }
}

describe('createBrowser', () => {
  it('sends every command to its own session', () => {
    const { browser, calls } = scripted([ok])
    expect(browser.evaluate('1 + 1')).toBe('done')
    expect(calls).toEqual([['--session', 'qa-test', 'eval', '--stdin']])
  })

  it('repeats a safe command when agent-browser loses the reply', () => {
    const { browser, calls } = scripted([lostReply, ok])
    browser.run(['tab', 'keep', 'live', 't2'])
    expect(calls).toHaveLength(2)
  })

  it('gives up after three lost replies', () => {
    const { browser, calls } = scripted([lostReply, lostReply, lostReply, ok])
    expect(() => browser.run(['screenshot', 'out.png'])).toThrow('no response came back')
    expect(calls).toHaveLength(3)
  })

  it('never repeats a click, which may already have happened', () => {
    const { browser, calls } = scripted([lostReply, ok])
    expect(() => browser.run(['click', 'button'])).toThrow('agent-browser click button')
    expect(calls).toHaveLength(1)
  })

  it('does not repeat a real failure', () => {
    const notFound: Reply = {
      success: false,
      data: null,
      error: 'Element not found: #nope',
    }
    const { browser, calls } = scripted([notFound, ok])
    expect(() => browser.run(['wait', '#nope'])).toThrow('Element not found')
    expect(calls).toHaveLength(1)
  })
})

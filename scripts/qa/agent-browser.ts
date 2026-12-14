import { execFileSync } from 'node:child_process'

export type Browser = {
  run: (args: string[], input?: string) => Record<string, unknown>
  evaluate: (script: string) => unknown
  close: () => void
}

export type Reply = {
  success: boolean
  data: Record<string, unknown> | null
  error: string | null
}

type Execute = (args: string[], input?: string) => Reply

const actionTimeoutMs = '30000'
const maxAttempts = 3
// agent-browser 0.45 sometimes drops a daemon reply or gets a CDP "Internal error"
// right after a popup opens. Only commands that are safe to repeat are retried.
const transientError = /no response came back|Internal error/
const unsafeToRepeat = new Set(['click', 'press'])

function executeAgentBrowser(args: string[], input?: string): Reply {
  try {
    return JSON.parse(
      execFileSync('agent-browser', ['--json', ...args], {
        encoding: 'utf8',
        env: { AGENT_BROWSER_DEFAULT_TIMEOUT: actionTimeoutMs, ...process.env },
        input,
        stdio: ['pipe', 'pipe', 'pipe'],
        maxBuffer: 16 * 1024 * 1024,
      }),
    ) as Reply
  } catch (error) {
    const failure = error as { code?: string; stdout?: string }
    if (failure.code === 'ENOENT') {
      throw new Error(
        'agent-browser is not on PATH: npm i -g agent-browser && agent-browser install',
        { cause: error },
      )
    }
    if (!failure.stdout) throw error
    return JSON.parse(failure.stdout) as Reply
  }
}

export function createBrowser(
  session: string,
  execute: Execute = executeAgentBrowser,
): Browser {
  function run(args: string[], input?: string) {
    const [command = ''] = args
    let reply = execute(['--session', session, ...args], input)
    for (let attempt = 1; attempt < maxAttempts; attempt += 1) {
      if (reply.success || unsafeToRepeat.has(command)) break
      if (!transientError.test(reply.error ?? '')) break
      reply = execute(['--session', session, ...args], input)
    }
    if (!reply.success) throw new Error(`agent-browser ${args.join(' ')}: ${reply.error}`)
    return reply.data ?? {}
  }

  return {
    run,
    evaluate: (script) => run(['eval', '--stdin'], script).result,
    close: () => {
      run(['close'])
    },
  }
}

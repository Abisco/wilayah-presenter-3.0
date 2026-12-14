import { execFileSync } from 'node:child_process'

export type Browser = {
  run: (args: string[], input?: string) => Record<string, unknown>
  evaluate: (script: string) => unknown
  close: () => void
}

type Reply = {
  success: boolean
  data: Record<string, unknown> | null
  error: string | null
}

const actionTimeoutMs = '30000'

export function createBrowser(session: string): Browser {
  function run(args: string[], input?: string) {
    let stdout: string
    try {
      stdout = execFileSync('agent-browser', ['--session', session, '--json', ...args], {
        encoding: 'utf8',
        env: { AGENT_BROWSER_DEFAULT_TIMEOUT: actionTimeoutMs, ...process.env },
        input,
        stdio: ['pipe', 'pipe', 'pipe'],
        maxBuffer: 16 * 1024 * 1024,
      })
    } catch (error) {
      const failure = error as { code?: string; stdout?: string }
      if (failure.code === 'ENOENT') {
        throw new Error(
          'agent-browser is not on PATH: npm i -g agent-browser && agent-browser install',
          { cause: error },
        )
      }
      if (!failure.stdout) throw error
      stdout = failure.stdout
    }
    const reply = JSON.parse(stdout) as Reply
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

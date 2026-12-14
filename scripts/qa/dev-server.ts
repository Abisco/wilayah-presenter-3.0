import { spawn } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

export type StartPlan = 'start' | 'reuse' | 'port_taken'

export function planStart(
  isServing: boolean,
  recordedPid: number | null,
  isAlive: (pid: number) => boolean,
): StartPlan {
  if (!isServing) return 'start'
  return recordedPid !== null && isAlive(recordedPid) ? 'reuse' : 'port_taken'
}

function isAlive(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

async function isServing(url: string) {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { port: { type: 'string', default: '5173' } },
  })
  const [command] = positionals
  const port = values.port
  const url = `http://127.0.0.1:${port}/`
  const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
  const stateDir = path.join(repoRoot, 'tmp', 'qa')
  const pidFile = path.join(stateDir, `dev-server-${port}.pid`)
  const logFile = path.join(stateDir, `dev-server-${port}.log`)
  const recordedPid = existsSync(pidFile) ? Number(readFileSync(pidFile, 'utf8')) : null

  if (command === 'stop') {
    rmSync(pidFile, { force: true })
    if (recordedPid === null || !isAlive(recordedPid)) {
      console.log(`no dev server recorded on port ${port}`)
      return
    }
    // Detached children lead their own process group, so this also stops Vite's esbuild workers.
    process.kill(-recordedPid, 'SIGTERM')
    console.log(`stopped dev server pid ${recordedPid}`)
    return
  }

  if (command !== 'start') {
    console.error('Usage: pnpm qa:server start|stop [--port 5173]')
    process.exit(2)
  }

  const plan = planStart(await isServing(url), recordedPid, isAlive)
  if (plan === 'reuse') {
    console.log(`already serving ${url} (pid ${recordedPid})`)
    return
  }
  if (plan === 'port_taken') {
    console.error(
      `port ${port} is in use by a process this checkout did not start; pass another --port`,
    )
    process.exit(1)
  }

  mkdirSync(stateDir, { recursive: true })
  const log = openSync(logFile, 'w')
  const vite = path.join(
    repoRoot,
    'apps',
    'web',
    'node_modules',
    'vite',
    'bin',
    'vite.js',
  )
  const child = spawn(
    process.execPath,
    [vite, '--port', port, '--host', '127.0.0.1', '--strictPort'],
    {
      cwd: path.join(repoRoot, 'apps', 'web'),
      detached: true,
      stdio: ['ignore', log, log],
    },
  )
  child.unref()
  writeFileSync(pidFile, String(child.pid))

  const deadline = Date.now() + 60_000
  while (!(await isServing(url))) {
    if (Date.now() > deadline || child.exitCode !== null) {
      if (child.exitCode === null) process.kill(-child.pid!, 'SIGTERM')
      rmSync(pidFile, { force: true })
      console.error(
        `dev server did not start on ${url}; see ${path.relative(process.cwd(), logFile)}`,
      )
      process.exit(1)
    }
    await delay(500)
  }
  console.log(`serving ${url} (pid ${child.pid})`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}

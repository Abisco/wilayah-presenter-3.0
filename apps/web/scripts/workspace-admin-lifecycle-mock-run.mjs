import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const outputDir =
  process.env.WILAYAH_WORKSPACE_ADMIN_SMOKE_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-workspace-admin-lifecycle')
const stepResults = []

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  await runStep('Workspace request review helpers pass', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/maintainer/services/workspace-request-actions.test.ts',
  ])

  await runStep('Workspace repository lifecycle mappers pass', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/workspaces/services/supabase-workspace-repositories.test.ts',
  ])

  await runStep('Workspace team and invite services pass', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/workspaces/services/workspace-team.test.ts',
    'apps/web/src/areas/workspaces/services/workspace-invitation-notification-provider.test.ts',
    'functions/_shared/workspace-invitation-notification.test.ts',
  ])

  await runStep('Workspace admin and invite screens render', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/maintainer/components/maintainer-console-page.test.tsx',
    'apps/web/src/areas/workspaces/components/workspace-shell-page.test.tsx',
    'apps/web/src/areas/workspaces/components/workspace-invitation-accept-page.test.tsx',
  ])

  await writeReport()
  console.log(`Workspace admin lifecycle mock run passed (${stepResults.length} checks).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
}

async function runStep(name, command, args) {
  const startedAt = Date.now()

  try {
    await runCommand(command, args)
    stepResults.push({
      name,
      status: 'passed',
      durationMs: Date.now() - startedAt,
    })
    console.log(`PASS ${name}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    stepResults.push({
      name,
      status: 'failed',
      durationMs: Date.now() - startedAt,
      error: message,
    })
    await writeReport()
    throw new Error(`Workspace admin lifecycle mock run failed: ${name}\n${message}`, {
      cause: error,
    })
  }
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: process.env,
      stdio: 'inherit',
    })

    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`))
    })
  })
}

async function writeReport() {
  await fsp.writeFile(
    path.join(outputDir, 'report.json'),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        steps: stepResults,
      },
      null,
      2,
    )}\n`,
  )
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error)
  process.exitCode = 1
})

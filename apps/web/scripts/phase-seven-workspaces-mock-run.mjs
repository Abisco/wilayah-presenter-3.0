import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const outputDir =
  process.env.WILAYAH_PHASE_7_SMOKE_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-7-workspaces')
const stepResults = []

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  await runStep('Phase 7 domain contracts pass', 'pnpm', [
    'vitest',
    'run',
    'packages/domain/src/workspaces.test.ts',
    'packages/domain/src/programs.test.ts',
    'packages/domain/src/audit-events.test.ts',
  ])

  await runStep('Phase 7 workspace and Program repositories pass', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/areas/workspaces/services/supabase-workspace-repositories.test.ts',
    'apps/web/src/areas/workspaces/services/program-prep.test.ts',
    'apps/web/src/areas/maintainer/services/supabase-admin-feedback-console.test.ts',
    'apps/web/src/areas/maintainer/services/supabase-maintainer-corpus-console.test.ts',
    'apps/web/src/areas/maintainer/services/supabase-content-intake-repository.test.ts',
  ])

  await runStep('Phase 7 workspace, Program, and admin routes render', 'pnpm', [
    'vitest',
    'run',
    'apps/web/src/lib/route.test.ts',
    'apps/web/src/areas/workspaces/components/workspace-shell-page.test.tsx',
    'apps/web/src/areas/workspaces/components/program-prep-page.test.tsx',
    'apps/web/src/areas/maintainer/components/maintainer-console-page.test.tsx',
  ])

  await runStep('Workspace admin lifecycle smoke passes', 'pnpm', [
    'mock-run:workspace-admin',
  ])

  await runLinkedSupabaseMigrationCheck()

  await runStep('Phase 6 and backend smoke still pass', 'pnpm', ['mock-run:phase6'])

  await writeReport()
  console.log(`Phase 7 workspaces mock run passed (${stepResults.length} checks).`)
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
    throw new Error(`Phase 7 workspaces mock run failed: ${name}\n${message}`, {
      cause: error,
    })
  }
}

async function runLinkedSupabaseMigrationCheck() {
  const name = 'Phase 7 linked Supabase migrations are up to date'

  if (process.env.WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK !== '1') {
    stepResults.push({
      name,
      status: 'skipped',
      durationMs: 0,
      reason:
        'Set WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK=1 to run the linked Supabase dry-run.',
    })
    console.log(`SKIP ${name}`)
    return
  }

  await runStep(name, 'npx', [
    '--yes',
    'supabase@latest',
    'db',
    'push',
    '--linked',
    '--dry-run',
    '--yes',
  ])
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

import { spawn } from 'node:child_process'
import fsp from 'node:fs/promises'
import path from 'node:path'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const outputDir =
  process.env.WILAYAH_PHASE_6_SMOKE_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-6-sync-foundation')
const stepResults = []

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  await runStep('Phase 6 cache and fallback contracts pass', [
    'vitest',
    'run',
    'packages/data/src/corpus/corpus-manifest.test.ts',
    'packages/data/src/corpus/corpus-cache-repository.test.ts',
    'packages/data/src/browser/corpus-indexeddb-cache.test.ts',
  ])

  await runStep('Phase 6 personal sync and persistence contracts pass', [
    'vitest',
    'run',
    'packages/data/src/cloud/cloud-repositories.test.ts',
    'apps/web/src/lib/cloud-sync-status.test.ts',
    'apps/web/src/areas/feedback/services/feedback-service.test.ts',
    'apps/web/src/areas/feedback/services/supabase-feedback-provider.test.ts',
    'apps/web/src/areas/custom-content/services/supabase-custom-content-library.test.ts',
    'apps/web/src/areas/deck-builder/services/supabase-deck-library.test.ts',
    'apps/web/src/areas/custom-content/components/custom-content-panel.test.tsx',
    'apps/web/src/areas/deck-builder/components/deck-builder-panel.test.tsx',
  ])

  await runStep('Phase 6 presenter corpus cache resolution passes', [
    'vitest',
    'run',
    'apps/web/src/areas/presenter/services/presenter-content-cache.test.ts',
    'apps/web/src/areas/presenter/presenter-output.test.tsx',
  ])

  await runStep('Phase 5.2 backend smoke still passes', ['mock-run:phase5.2:backend'])

  await writeReport()
  console.log(`Phase 6 sync foundation mock run passed (${stepResults.length} checks).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
}

async function runStep(name, command) {
  const startedAt = Date.now()

  try {
    await runPnpm(command)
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
    throw new Error(`Phase 6 sync foundation mock run failed: ${name}\n${message}`, {
      cause: error,
    })
  }
}

function runPnpm(command) {
  return new Promise((resolve, reject) => {
    const child = spawn('pnpm', command, {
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

      reject(new Error(`pnpm ${command.join(' ')} exited with code ${code}`))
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

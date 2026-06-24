import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const envPaths = [
  path.join(repoRoot, 'apps/web/.env.local'),
  path.join(repoRoot, 'apps/web/.env'),
]
const outputDir =
  process.env.WILAYAH_BACKEND_SMOKE_OUTPUT_DIR ??
  path.join('/tmp', 'wilayah-presenter-phase-5-2-backend-smoke-run')

const stepResults = []

async function main() {
  await fsp.rm(outputDir, { force: true, recursive: true })
  await fsp.mkdir(outputDir, { recursive: true })

  const config = readSupabaseConfig()
  const rest = createRestClient(config)
  const accessToken = await readSmokeAccessToken(config)

  await runStep('Supabase browser environment is configured', async () => {
    assertSupabaseUrl(config.url)

    if (!config.publishableKey.startsWith('sb_publishable_')) {
      throw new Error(
        'VITE_SUPABASE_PUBLISHABLE_KEY should use a Supabase publishable key.',
      )
    }
  })

  await runStep('public corpus table is reachable', async () => {
    await rest.get('corpus_items', {
      select: 'id,work_kind,work_title,reference_label,moderation_state',
      moderation_state: 'eq.approved_public',
      limit: '1',
    })
  })

  await runStep('public corpus includes Quran, Ziyarat, and Hadith rows', async () => {
    const expectedKinds = ['quran', 'ziyarat', 'hadith']

    for (const workKind of expectedKinds) {
      const rows = await rest.get('corpus_items', {
        select: 'id,work_kind,work_title,reference_label',
        moderation_state: 'eq.approved_public',
        work_kind: `eq.${workKind}`,
        limit: '1',
      })

      if (!Array.isArray(rows) || rows.length === 0) {
        throw new Error(`Expected at least one approved ${workKind} corpus row.`)
      }
    }
  })

  await runStep('public corpus search finds Ashura text', async () => {
    const rows = await rest.get('corpus_items', {
      select: 'id,work_kind,work_title,reference_label',
      moderation_state: 'eq.approved_public',
      search_text: 'ilike.*Ashura*',
      limit: '5',
    })

    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error('Expected Ashura search to return public corpus rows.')
    }
  })

  await runStep('signed-out users can submit write-only feedback', async () => {
    await rest.postMinimal(
      'feedback_reports',
      createFeedbackSmokeRow({
        clientReportId: `feedback:smoke:${Date.now()}`,
        userId: null,
      }),
    )
  })

  await runStep('signed-out users cannot read feedback reports', async () => {
    await rest.expectForbidden('feedback_reports', {
      method: 'GET',
      params: {
        select: 'id,kind,created_at',
        limit: '1',
      },
    })
  })

  await runStep('signed-out users cannot save announcements', async () => {
    await rest.expectForbidden('saved_announcements', {
      method: 'POST',
      body: {
        user_id: '00000000-0000-4000-8000-000000000000',
        kind: 'announcement',
        title: 'Smoke signed-out announcement',
        primary_text: 'This should not save.',
        preferred_output_look: 'alert-banner',
      },
    })
  })

  await runStep('signed-out users cannot save recitation sets', async () => {
    const id = '00000000-0000-4000-8000-000000000001'

    await rest.expectForbidden('saved_recitation_sets', {
      method: 'POST',
      body: createRecitationSmokeRow({
        id,
        userId: '00000000-0000-4000-8000-000000000000',
      }),
    })
  })

  if (accessToken) {
    const userId = readUserIdFromJwt(accessToken)
    const authedRest = createRestClient(config, accessToken)

    await runStep(
      'signed-in user can save, load, and delete an announcement',
      async () => {
        const id = createUuid()

        await authedRest.post('saved_announcements', {
          id,
          user_id: userId,
          kind: 'announcement',
          title: 'Smoke announcement',
          primary_text: 'Cloud smoke announcement.',
          preferred_output_look: 'alert-banner',
        })

        const rows = await authedRest.get('saved_announcements', {
          select: 'id,title,primary_text',
          id: `eq.${id}`,
          limit: '1',
        })

        if (!Array.isArray(rows) || rows[0]?.title !== 'Smoke announcement') {
          throw new Error('Saved announcement could not be loaded by its owner.')
        }

        await authedRest.delete('saved_announcements', { id: `eq.${id}` })
      },
    )

    await runStep(
      'signed-in user can save, load, and delete a recitation set',
      async () => {
        const id = createUuid()

        await authedRest.post(
          'saved_recitation_sets',
          createRecitationSmokeRow({ id, userId }),
        )

        const rows = await authedRest.get('saved_recitation_sets', {
          select: 'id,title,kind,parsed_deck_json',
          id: `eq.${id}`,
          limit: '1',
        })

        if (!Array.isArray(rows) || rows[0]?.title !== 'Smoke recitation') {
          throw new Error('Saved recitation set could not be loaded by its owner.')
        }

        await authedRest.delete('saved_recitation_sets', { id: `eq.${id}` })
      },
    )

    await runStep('signed-in user can submit feedback with owner metadata', async () => {
      await authedRest.postMinimal(
        'feedback_reports',
        createFeedbackSmokeRow({
          clientReportId: `feedback:smoke:${Date.now()}`,
          userId,
        }),
      )
    })
  } else {
    stepResults.push({
      name: 'signed-in save/load/delete checks',
      status: 'skipped',
      durationMs: 0,
      error:
        'Set SUPABASE_SMOKE_ACCESS_TOKEN or SUPABASE_SMOKE_EMAIL and SUPABASE_SMOKE_PASSWORD to run authenticated save checks.',
    })
  }

  await writeReport()
  console.log(`Phase 5.2 backend smoke run passed (${countPassedSteps()} checks).`)
  console.log(`Report: ${path.join(outputDir, 'report.json')}`)
}

async function readSmokeAccessToken(config) {
  const env = readDotEnvFiles()
  const explicitToken =
    process.env.SUPABASE_SMOKE_ACCESS_TOKEN?.trim() ??
    env.SUPABASE_SMOKE_ACCESS_TOKEN?.trim() ??
    ''

  if (explicitToken) {
    return explicitToken
  }

  const email =
    process.env.SUPABASE_SMOKE_EMAIL?.trim() ?? env.SUPABASE_SMOKE_EMAIL?.trim() ?? ''
  const password =
    process.env.SUPABASE_SMOKE_PASSWORD?.trim() ??
    env.SUPABASE_SMOKE_PASSWORD?.trim() ??
    ''

  if (!email && !password) {
    return ''
  }

  if (!email || !password) {
    throw new Error(
      'Set both SUPABASE_SMOKE_EMAIL and SUPABASE_SMOKE_PASSWORD, or neither.',
    )
  }

  return signInWithSmokePassword(config, { email, password })
}

async function signInWithSmokePassword(config, credentials) {
  const response = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: config.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  })
  const text = await response.text()

  if (!response.ok) {
    throw new Error(
      `Supabase smoke sign-in failed with HTTP ${response.status}: ${formatResponseText(text)}`,
    )
  }

  const data = JSON.parse(text)

  if (typeof data.access_token !== 'string' || !data.access_token) {
    throw new Error('Supabase smoke sign-in did not return an access token.')
  }

  return data.access_token
}

async function runStep(name, action) {
  const startedAt = Date.now()

  try {
    await action()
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
    throw new Error(`Phase 5.2 backend smoke failed: ${name}\n${message}`, {
      cause: error,
    })
  }
}

function createRestClient(config, token = config.publishableKey) {
  const authHeaders = {
    apikey: config.publishableKey,
    Authorization: `Bearer ${token}`,
  }

  return {
    get(table, params) {
      return requestJson(config, {
        table,
        params,
        headers: authHeaders,
      })
    },
    post(table, body) {
      return requestJson(config, {
        table,
        method: 'POST',
        body,
        headers: {
          ...authHeaders,
          Prefer: 'return=representation',
        },
      })
    },
    postMinimal(table, body) {
      return requestJson(config, {
        table,
        method: 'POST',
        body,
        headers: {
          ...authHeaders,
          Prefer: 'return=minimal',
        },
      })
    },
    delete(table, params) {
      return requestJson(config, {
        table,
        method: 'DELETE',
        params,
        headers: authHeaders,
      })
    },
    async expectForbidden(table, input) {
      const response = await requestRaw(config, {
        table,
        method: input.method,
        params: input.params,
        body: input.body,
        headers: authHeaders,
      })

      if (![401, 403].includes(response.status)) {
        throw new Error(
          `Expected ${table} to reject signed-out writes, got HTTP ${response.status}: ${response.text}`,
        )
      }
    },
  }
}

async function requestJson(config, input) {
  const response = await requestRaw(config, input)

  if (!response.ok) {
    throw new Error(
      `Supabase ${input.table} request failed with HTTP ${response.status}: ${formatSupabaseError(response)}`,
    )
  }

  if (!response.text) {
    return null
  }

  return JSON.parse(response.text)
}

async function requestRaw(config, input) {
  const url = createRestUrl(config.url, input.table, input.params)
  const response = await fetch(url, {
    method: input.method ?? 'GET',
    headers: {
      ...input.headers,
      ...(input.body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(input.body ? { body: JSON.stringify(input.body) } : {}),
  })
  const text = await response.text()

  return {
    ok: response.ok,
    status: response.status,
    text,
  }
}

function formatSupabaseError(response) {
  try {
    const error = JSON.parse(response.text)

    if (error?.code === 'PGRST205') {
      if (response.text.includes('public.feedback_reports')) {
        return `${error.message}. Apply supabase/migrations/20260624170000_phase_6_feedback_reports.sql to the linked Supabase dev project before rerunning this smoke test.`
      }

      return `${error.message}. Run the Supabase migration in supabase/migrations and seed the Phase 5.2 corpus before rerunning this smoke test.`
    }

    return error?.message ?? response.text
  } catch {
    return response.text
  }
}

function formatResponseText(text) {
  try {
    const data = JSON.parse(text)

    return data?.msg ?? data?.message ?? text
  } catch {
    return text
  }
}

function createRestUrl(baseUrl, table, params = {}) {
  const url = new URL(`/rest/v1/${table}`, baseUrl)

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }

  return url
}

function readSupabaseConfig() {
  const env = readDotEnvFiles()
  const url = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL
  const publishableKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_PUBLISHABLE_KEY

  if (!url || !publishableKey) {
    throw new Error(
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in apps/web/.env.local or the shell.',
    )
  }

  return {
    url: normalizeSupabaseUrl(url),
    publishableKey,
  }
}

function readDotEnvFiles() {
  const values = {}

  for (const envPath of envPaths) {
    if (!fs.existsSync(envPath)) {
      continue
    }

    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)

    for (const line of lines) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)

      if (!match) {
        continue
      }

      const [, key, rawValue] = match
      values[key] ??= rawValue.replace(/^['"]|['"]$/g, '')
    }
  }

  return values
}

function normalizeSupabaseUrl(input) {
  const url = new URL(input)

  if (url.pathname.endsWith('/rest/v1')) {
    url.pathname = url.pathname.slice(0, -'/rest/v1'.length) || '/'
  }

  url.hash = ''
  url.search = ''

  return url.toString().replace(/\/$/, '')
}

function assertSupabaseUrl(input) {
  const url = new URL(input)

  if (!url.hostname.endsWith('.supabase.co')) {
    throw new Error('VITE_SUPABASE_URL should be the Supabase project URL.')
  }
}

function readUserIdFromJwt(token) {
  const payload = token.split('.')[1]

  if (!payload) {
    throw new Error('SUPABASE_SMOKE_ACCESS_TOKEN is not a JWT.')
  }

  const decoded = JSON.parse(
    Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
  )

  if (typeof decoded.sub !== 'string' || !decoded.sub) {
    throw new Error('SUPABASE_SMOKE_ACCESS_TOKEN does not contain a user id.')
  }

  return decoded.sub
}

function createRecitationSmokeRow({ id, userId }) {
  const now = new Date().toISOString()

  return {
    id,
    user_id: userId,
    kind: 'noha',
    title: 'Smoke recitation',
    raw_text: 'Title: Smoke recitation\nType: noha\n\n[Chorus]\nLabbaik Ya Husayn',
    parsed_deck_json: {
      schemaVersion: 1,
      id,
      title: 'Smoke recitation',
      kind: 'noha',
      language: 'auto',
      transliterationLanguage: 'en',
      translationLanguage: 'en',
      preferredOutputLook: 'full',
      themeId: 'theme:karbala-dark',
      tags: [],
      sections: [
        {
          id: `${id}:section:main`,
          label: 'Main',
          slides: [
            {
              id: `${id}:slide:01`,
              title: 'Chorus',
              sourceLines: [
                {
                  id: `${id}:line:01`,
                  text: 'Labbaik Ya Husayn',
                },
              ],
              transliterationLines: [],
              translationLines: [],
            },
          ],
        },
      ],
      choruses: [],
      createdAt: now,
      updatedAt: now,
    },
    language: 'auto',
    transliteration_language: 'en',
    translation_language: 'en',
    preferred_output_look: 'full',
    theme_id: 'theme:karbala-dark',
    tags: ['smoke'],
  }
}

function createFeedbackSmokeRow({ clientReportId, userId }) {
  return {
    client_report_id: clientReportId,
    user_id: userId,
    kind: 'bug',
    message:
      'Automated smoke report: backend feedback intake accepts write-only beta reports.',
    contact: '',
    reproduction_steps: 'Generated by pnpm mock-run:phase5.2:backend.',
    app_context: {
      schemaVersion: 1,
      appVersion: '0.0.0-smoke',
      appSurface: 'operator',
      route: '/',
      path: '/',
      userAgent: 'phase-five-two-backend-smoke-run',
      language: 'en',
      viewport: {
        width: 1280,
        height: 720,
      },
      presentationMode: 'source-browse',
      outputLook: 'lower-third',
      createdAtIso: new Date().toISOString(),
    },
    created_at: new Date().toISOString(),
  }
}

function createUuid() {
  return globalThis.crypto.randomUUID()
}

async function writeReport() {
  await fsp.writeFile(
    path.join(outputDir, 'report.json'),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        authenticatedChecks: stepResults.some((step) =>
          step.name.startsWith('signed-in user'),
        ),
        steps: stepResults,
      },
      null,
      2,
    )}\n`,
  )
}

function countPassedSteps() {
  return stepResults.filter((step) => step.status === 'passed').length
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack : error)
  process.exitCode = 1
})

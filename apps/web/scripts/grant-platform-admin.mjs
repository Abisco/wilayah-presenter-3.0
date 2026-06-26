import fs from 'node:fs'
import path from 'node:path'

import { createClient } from '@supabase/supabase-js'

const repoRoot = path.resolve(new URL('../../..', import.meta.url).pathname)
const envPaths = [
  path.join(repoRoot, 'apps/web/.env.local'),
  path.join(repoRoot, 'apps/web/.env'),
]

async function main() {
  const env = readEnvFiles()
  const supabaseUrl = readEnvValue(env, 'VITE_SUPABASE_URL')
  const serviceRoleKey = readEnvValue(env, 'SUPABASE_SERVICE_ROLE_KEY')
  const requestedUserId = readEnvValue(env, 'SUPABASE_PLATFORM_ADMIN_USER_ID')
  const requestedEmail =
    readEnvValue(env, 'SUPABASE_PLATFORM_ADMIN_EMAIL') ??
    readEnvValue(env, 'SUPABASE_SMOKE_EMAIL')

  if (!supabaseUrl) {
    throw new Error('Set VITE_SUPABASE_URL in apps/web/.env.local first.')
  }

  if (!serviceRoleKey) {
    throw new Error(
      'Set SUPABASE_SERVICE_ROLE_KEY in ignored apps/web/.env.local, or use Supabase MCP for the grant.',
    )
  }

  if (!requestedUserId && !requestedEmail) {
    throw new Error(
      'Set SUPABASE_PLATFORM_ADMIN_USER_ID, SUPABASE_PLATFORM_ADMIN_EMAIL, or SUPABASE_SMOKE_EMAIL.',
    )
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
  const userId =
    requestedUserId ??
    (await findUserIdByEmail({
      client,
      email: requestedEmail,
    }))

  const { error } = await client.from('platform_admin_grants').upsert(
    {
      user_id: userId,
      reason: 'Local platform-admin test bootstrap.',
      revoked_at: null,
    },
    {
      onConflict: 'user_id',
    },
  )

  if (error) {
    throw new Error(`Unable to grant platform admin access: ${error.message}`)
  }

  console.log('Platform admin grant is ready for the configured test account.')
}

async function findUserIdByEmail({ client, email }) {
  if (!email) {
    throw new Error('Missing platform admin email.')
  }

  const normalizedEmail = email.trim().toLowerCase()

  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: 1000,
    })

    if (error) {
      throw new Error(`Unable to inspect auth users: ${error.message}`)
    }

    const matchedUser = data.users.find(
      (user) => user.email?.trim().toLowerCase() === normalizedEmail,
    )

    if (matchedUser) {
      return matchedUser.id
    }

    if (data.users.length < 1000) {
      break
    }
  }

  throw new Error('No auth user matched the configured platform admin email.')
}

function readEnvValue(env, key) {
  const value = process.env[key]?.trim() ?? env[key]?.trim()

  return value ? value : undefined
}

function readEnvFiles() {
  const values = {}

  for (const envPath of envPaths) {
    if (!fs.existsSync(envPath)) {
      continue
    }

    const text = fs.readFileSync(envPath, 'utf8')

    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim()

      if (!trimmed || trimmed.startsWith('#')) {
        continue
      }

      const separatorIndex = trimmed.indexOf('=')

      if (separatorIndex === -1) {
        continue
      }

      const key = trimmed.slice(0, separatorIndex).trim()
      const value = trimmed
        .slice(separatorIndex + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '')

      if (key && !(key in values)) {
        values[key] = value
      }
    }
  }

  return values
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})

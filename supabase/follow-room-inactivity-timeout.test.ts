import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const migrationSql = readFileSync(
  'supabase/migrations/20260627221000_phase_7_5_follow_room_inactivity_timeout.sql',
  'utf8',
)

describe('follow room inactivity timeout migration', () => {
  it('replaces the publish RPC with an expiry-refreshing signature', () => {
    expect(migrationSql).toContain(
      'drop function if exists public.publish_follow_room_snapshot',
    )
    expect(migrationSql).toContain('p_expires_at timestamptz default null')
    expect(migrationSql).toContain(
      'grant execute on function public.publish_follow_room_snapshot',
    )
    expect(migrationSql).toContain('to authenticated')
    expect(migrationSql).not.toContain('to anon')
  })

  it('extends active rooms without allowing stale clients to shorten expiry', () => {
    expect(migrationSql).toContain('for update')
    expect(migrationSql).toContain('public.can_manage_active_follow_room')
    expect(migrationSql).toContain('p_expires_at > v_room.expires_at')
    expect(migrationSql).toContain('expires_at = greatest(room.expires_at, p_expires_at)')
    expect(migrationSql).toContain(
      "raise exception 'Follow room expiry must be after the publish time.'",
    )
    expect(migrationSql).toContain('v_room.expires_at')
  })
})

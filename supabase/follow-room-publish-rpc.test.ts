import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const migrationSql = readFileSync(
  'supabase/migrations/20260627070000_phase_7_5_follow_room_publish_rpc.sql',
  'utf8',
)

describe('follow room publish RPC migration', () => {
  it('publishes state and snapshots in one locked transaction boundary', () => {
    expect(migrationSql).toContain('publish_follow_room_snapshot')
    expect(migrationSql).toContain('for update')
    expect(migrationSql).toContain('from public.follow_room_state state')
    expect(migrationSql).toContain('from public.follow_room_snapshots snapshot')
    expect(migrationSql).toContain('v_current_revision := greatest')
    expect(migrationSql).toContain('v_current_revision >= p_revision')
    expect(migrationSql).toContain('Follow room snapshot revision is stale.')
    expect(migrationSql).toContain('insert into public.follow_room_state')
    expect(migrationSql).toContain('insert into public.follow_room_snapshots')
    expect(migrationSql).toContain("'snapshot_published'")
  })

  it('keeps active-room authorization and live-only sanitization in the database', () => {
    expect(migrationSql).toContain('public.can_manage_active_follow_room')
    expect(migrationSql).toContain('p_current_item_payload->>\'contentId\'')
    expect(migrationSql).toContain("when v_room.audience_navigation_mode = 'live_only'")
    expect(migrationSql).toContain("then '[]'::jsonb")
    expect(migrationSql).toContain(
      'grant execute on function public.publish_follow_room_snapshot',
    )
    expect(migrationSql).toContain('to authenticated')
    expect(migrationSql).not.toContain('to anon')
  })
})

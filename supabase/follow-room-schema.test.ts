import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const migrationSql = readFileSync(
  'supabase/migrations/20260627052000_phase_7_5_follow_rooms.sql',
  'utf8',
)

describe('follow room schema migration', () => {
  it('keeps anonymous followers on the snapshot RPC instead of table grants', () => {
    expect(migrationSql).toContain('read_follow_room_snapshot_by_code')
    expect(migrationSql).toContain(
      'grant execute on function public.read_follow_room_snapshot_by_code',
    )
    expect(migrationSql).toContain("room_code_hash ~ '^[a-f0-9]+$'")
    expect(migrationSql).toContain(
      'room_code_hash = lower(btrim(room_code_hash))',
    )
    expect(migrationSql).toContain(
      "v_normalized_hash := lower(btrim(coalesce(p_room_code_hash, '')))",
    )
    expect(migrationSql).toContain("select 'invalid_code'::text, null::uuid")
    expect(migrationSql).toContain(
      'room_code_hash = v_normalized_hash',
    )
    expect(migrationSql).not.toMatch(/grant\s+select[^;]+follow_rooms\s+to\s+anon/i)
    expect(migrationSql).not.toMatch(
      /grant\s+select[^;]+follow_room_snapshots\s+to\s+anon/i,
    )
  })

  it('gates operator table access through workspace-aware helpers', () => {
    expect(migrationSql).toContain('public.can_manage_follow_room')
    expect(migrationSql).toContain('public.can_manage_active_follow_room')
    expect(migrationSql).toContain('public.can_read_follow_room_operator_state')
    expect(migrationSql).toContain("array['workspace_admin', 'workspace_editor']")
    expect(migrationSql).toContain('public.has_workspace_role')
    expect(migrationSql).toContain('workspace_id is not null')
    expect(migrationSql).toContain('from public.programs program')
    expect(migrationSql).toContain(
      'program.workspace_id = follow_rooms.workspace_id',
    )
    expect(migrationSql).toContain('program_id is null or workspace_id is not null')
    expect(migrationSql).toContain('public.enforce_follow_room_program_workspace')
    expect(migrationSql).toContain('Follow room program does not exist.')
    expect(migrationSql).toContain(
      'v_program_workspace_id is distinct from new.workspace_id',
    )
  })

  it('blocks live writes after rooms end or expire', () => {
    expect(migrationSql).toContain("room.status = 'active'")
    expect(migrationSql).toContain('room.expires_at > now()')
    expect(migrationSql).toContain(
      'using (public.can_manage_active_follow_room(id, auth.uid()))',
    )
    expect(migrationSql).toContain("status = 'active'")
    expect(migrationSql).toContain('expires_at > now()')
    expect(migrationSql).toContain('ended_at is null')
    expect(migrationSql).toContain("status = 'ended'")
    expect(migrationSql).toContain('ended_at is not null')
    expect(migrationSql).toContain(
      'using (public.can_manage_active_follow_room(room_id, auth.uid()))',
    )
    expect(migrationSql).toContain(
      'and public.can_manage_active_follow_room(room_id, auth.uid())',
    )
  })

  it('stores sanitized audience snapshots and hides strips for live-only rooms', () => {
    expect(migrationSql).toContain('one audience-visible render payload per room')
    expect(migrationSql).toContain('room_id uuid primary key references')
    expect(migrationSql).toContain("jsonb_typeof(current_item_payload) = 'object'")
    expect(migrationSql).toContain("jsonb_typeof(strip_items_payload) = 'array'")
    expect(migrationSql).toContain("audience_navigation_mode <> 'live_only'")
    expect(migrationSql).toContain('v_snapshot.audience_navigation_mode')
    expect(migrationSql).toContain("then '[]'::jsonb")
  })

  it('returns room identifiers only with readable audience snapshots', () => {
    expect(migrationSql).toContain(
      "return query select 'ended'::text, null::uuid",
    )
    expect(migrationSql).toContain(
      "return query select 'expired'::text, null::uuid",
    )
    expect(migrationSql).toContain(
      "return query select 'no_snapshot'::text, null::uuid",
    )
    expect(migrationSql).toContain('v_room.id,\n    v_snapshot.revision')
  })

  it('models room lifecycle, state revisions, and audit events', () => {
    expect(migrationSql).toContain("status in ('active', 'ended', 'expired')")
    expect(migrationSql).toContain('revision bigint not null check (revision > 0)')
    expect(migrationSql).toContain('create table public.follow_room_events')
    expect(migrationSql).toContain("'snapshot_published'")
  })
})

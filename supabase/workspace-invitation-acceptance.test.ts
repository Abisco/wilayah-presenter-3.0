import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const migrationSql = readFileSync(
  'supabase/migrations/20260626224500_phase_7_workspace_invitation_acceptance.sql',
  'utf8',
)

describe('workspace invitation acceptance migration', () => {
  it('preserves existing workspace memberships before inserting invite grants', () => {
    const existingMembershipCheck = migrationSql.indexOf(
      'from public.workspace_memberships',
      migrationSql.indexOf('if v_invitation.expires_at <= now() then'),
    )
    const membershipInsert = migrationSql.indexOf(
      'insert into public.workspace_memberships',
    )

    expect(existingMembershipCheck).toBeGreaterThan(-1)
    expect(membershipInsert).toBeGreaterThan(-1)
    expect(existingMembershipCheck).toBeLessThan(membershipInsert)
    expect(migrationSql).toContain(
      'Invitation acceptance must not re-role an existing workspace member.',
    )
    expect(migrationSql).not.toContain('on conflict (workspace_id, user_id) do update')
  })
})

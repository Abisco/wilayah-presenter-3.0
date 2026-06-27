import { describe, expect, it } from 'vitest'

import { getAppRoute } from './route'

describe('getAppRoute', () => {
  it('maps Phase 1 paths and falls back to operator', () => {
    expect(getAppRoute('/')).toBe('operator')
    expect(getAppRoute('/output')).toBe('output')
    expect(getAppRoute('/output/')).toBe('output')
    expect(getAppRoute('/follow')).toBe('follow')
    expect(getAppRoute('/follow/')).toBe('follow')
    expect(getAppRoute('/auth/callback')).toBe('auth-callback')
    expect(getAppRoute('/maintainer')).toBe('maintainer')
    expect(getAppRoute('/maintainer/')).toBe('maintainer')
    expect(getAppRoute('/workspaces')).toBe('workspaces')
    expect(getAppRoute('/workspaces/')).toBe('workspaces')
    expect(getAppRoute('/workspaces/invite')).toBe('workspace-invite')
    expect(getAppRoute('/workspaces/invite/')).toBe('workspace-invite')
    expect(getAppRoute('/programs')).toBe('programs')
    expect(getAppRoute('/programs/')).toBe('programs')
    expect(getAppRoute('/presenter')).toBe('operator')
    expect(getAppRoute('/something-else')).toBe('operator')
  })
})

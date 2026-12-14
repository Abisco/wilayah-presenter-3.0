import { describe, expect, it } from 'vitest'

import { planStart } from './dev-server'

const alive = () => true
const dead = () => false

describe('planStart', () => {
  it('starts a server when nothing listens on the port', () => {
    expect(planStart(false, null, alive)).toBe('start')
    expect(planStart(false, 4242, dead)).toBe('start')
  })

  it('reuses a server this checkout started', () => {
    expect(planStart(true, 4242, alive)).toBe('reuse')
  })

  it('refuses a port held by another process', () => {
    expect(planStart(true, null, alive)).toBe('port_taken')
    expect(planStart(true, 4242, dead)).toBe('port_taken')
  })
})

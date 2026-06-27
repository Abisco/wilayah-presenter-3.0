import { describe, expect, it } from 'vitest'

import { createSupabaseFollowRoomServices } from './supabase-follow-room-services'
import type { SupabaseFollowRoomServicesClient } from './supabase-follow-room-services'

describe('presenter follow room service setup', () => {
  it('creates durable and realtime follow room repositories from one Supabase client', () => {
    const services = createSupabaseFollowRoomServices(createClientDouble())

    if (!services.ok) {
      throw new Error('Expected follow room services to be configured.')
    }

    expect(typeof services.repository.endRoom).toBe('function')
    expect(typeof services.repository.publishSnapshot).toBe('function')
    expect(typeof services.repository.readAudienceSnapshot).toBe('function')
    expect(typeof services.repository.startRoom).toBe('function')
    expect(typeof services.realtimeRepository.publishSnapshot).toBe('function')
    expect(typeof services.realtimeRepository.subscribeToRoomSnapshots).toBe('function')
  })
})

function createClientDouble(): SupabaseFollowRoomServicesClient {
  return {
    channel() {
      throw new Error('Realtime calls are covered by the data package adapter tests.')
    },
    from() {
      throw new Error('Durable calls are covered by the data package adapter tests.')
    },
    rpc() {
      throw new Error('Durable calls are covered by the data package adapter tests.')
    },
  }
}

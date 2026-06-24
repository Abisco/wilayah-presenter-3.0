import { describe, expect, it } from 'vitest'

import {
  createCloudSyncErrorMetadata,
  createSyncedMetadata,
  getCloudSyncStatusClassName,
  getCloudSyncStatusLabel,
  localOnlySyncMetadata,
  syncingSyncMetadata,
} from './cloud-sync-status'

describe('cloud sync status metadata', () => {
  it('names local-only and syncing states for library hooks', () => {
    expect(localOnlySyncMetadata).toEqual({ status: 'local_only' })
    expect(syncingSyncMetadata).toEqual({ status: 'syncing' })
  })

  it('uses the newest updatedAt as syncedAt metadata', () => {
    expect(
      createSyncedMetadata([
        { updatedAt: '2026-06-22T20:00:00.000Z' },
        { updatedAt: '2026-06-22T20:03:00.000Z' },
      ]),
    ).toEqual({
      status: 'synced',
      syncedAt: '2026-06-22T20:03:00.000Z',
    })
  })

  it('exposes simulated failures as error sync metadata', () => {
    expect(createCloudSyncErrorMetadata(new Error('Network unavailable'))).toEqual({
      status: 'error',
      errorMessage: 'Network unavailable',
    })
  })

  it('formats sync status chips consistently', () => {
    expect(getCloudSyncStatusLabel('synced')).toBe('Synced')
    expect(getCloudSyncStatusClassName('synced')).toBe('bg-blue/10 text-blue')
    expect(getCloudSyncStatusClassName('error')).toBe('bg-red/10 text-red')
  })
})

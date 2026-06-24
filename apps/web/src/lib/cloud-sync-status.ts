import type { CloudRecordSyncMetadata } from '@wilayah/data/browser'
import type { CloudRecordSyncStatus } from '@wilayah/data/browser'

export const localOnlySyncMetadata = {
  status: 'local_only',
} satisfies CloudRecordSyncMetadata

export const syncingSyncMetadata = {
  status: 'syncing',
} satisfies CloudRecordSyncMetadata

export function createSyncedMetadata(
  records: readonly { updatedAt: string }[],
): CloudRecordSyncMetadata {
  const syncedAt = records
    .map((record) => record.updatedAt)
    .filter(Boolean)
    .sort()
    .at(-1)

  return {
    status: 'synced',
    ...(syncedAt ? { syncedAt } : {}),
  }
}

export function createCloudSyncErrorMetadata(
  error: unknown,
): CloudRecordSyncMetadata {
  return {
    status: 'error',
    errorMessage: error instanceof Error ? error.message : 'Sync failed.',
  }
}

export function getCloudSyncStatusLabel(status: CloudRecordSyncStatus): string {
  if (status === 'synced') {
    return 'Synced'
  }

  if (status === 'syncing') {
    return 'Syncing'
  }

  if (status === 'error') {
    return 'Error'
  }

  if (status === 'stale') {
    return 'Stale'
  }

  if (status === 'conflict') {
    return 'Conflict'
  }

  return 'Local'
}

export function getCloudSyncStatusClassName(status: CloudRecordSyncStatus): string {
  if (status === 'error' || status === 'conflict') {
    return 'bg-red/10 text-red'
  }

  if (status === 'stale') {
    return 'bg-saffron/15 text-ink'
  }

  if (status === 'synced') {
    return 'bg-blue/10 text-blue'
  }

  return 'bg-surface text-muted'
}

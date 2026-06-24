import { corpusWorkKinds, sourceKinds } from '@wilayah/domain'
import type { CorpusWorkKind, SourceKind } from '@wilayah/domain'

export const corpusDataOrigins = ['backend', 'cache', 'static'] as const

export type CorpusDataOrigin = (typeof corpusDataOrigins)[number]

export const corpusSyncStatuses = [
  'local_only',
  'syncing',
  'synced',
  'stale',
  'conflict',
  'error',
] as const

export type CorpusSyncStatus = (typeof corpusSyncStatuses)[number]

export const corpusManifestStatuses = [
  'fresh',
  'stale',
  'unsupported_schema',
  'missing',
] as const

export type CorpusManifestStatus = (typeof corpusManifestStatuses)[number]

export const currentCorpusManifestSchemaVersion = 1

export interface CorpusManifestCoverageEntry {
  sourceKind: SourceKind
  workKind: CorpusWorkKind
  itemCount: number
}

export interface CorpusManifest {
  schemaVersion: number
  datasetVersion: string
  generatedAt: string
  totalItemCount: number
  coverage: readonly CorpusManifestCoverageEntry[]
  checksum?: string
  minimumAppSchemaVersion?: number
}

export type CorpusManifestParseResult =
  | {
      ok: true
      manifest: CorpusManifest
    }
  | {
      ok: false
      errors: readonly string[]
    }

export interface CorpusManifestEvaluationOptions {
  supportedSchemaVersion?: number
  appSchemaVersion?: number
  expectedDatasetVersion?: string
  maxAgeMs?: number
  now?: Date
}

export type CorpusManifestEvaluation =
  | {
      status: Extract<CorpusManifestStatus, 'fresh'>
      manifest: CorpusManifest
    }
  | {
      status: Extract<CorpusManifestStatus, 'stale'>
      reason: 'dataset_version_mismatch' | 'generated_at_expired'
      manifest: CorpusManifest
    }
  | {
      status: Extract<CorpusManifestStatus, 'unsupported_schema'>
      reason: 'schema_version_too_new' | 'app_schema_version_too_old'
      manifest: CorpusManifest
    }
  | {
      status: Extract<CorpusManifestStatus, 'missing'>
      reason: 'manifest_missing'
    }

export function parseCorpusManifest(input: unknown): CorpusManifestParseResult {
  const errors: string[] = []

  if (!isRecord(input)) {
    return { ok: false, errors: ['manifest must be an object'] }
  }

  const schemaVersion = readPositiveInteger(
    input.schemaVersion,
    'schemaVersion',
    errors,
  )
  const datasetVersion = readNonEmptyString(
    input.datasetVersion,
    'datasetVersion',
    errors,
  )
  const generatedAt = readIsoDateString(input.generatedAt, 'generatedAt', errors)
  const totalItemCount = readNonNegativeInteger(
    input.totalItemCount,
    'totalItemCount',
    errors,
  )
  const coverage = readCoverageEntries(input.coverage, errors)
  const checksum = readOptionalString(input.checksum, 'checksum', errors)
  const minimumAppSchemaVersion = readOptionalPositiveInteger(
    input.minimumAppSchemaVersion,
    'minimumAppSchemaVersion',
    errors,
  )

  if (
    errors.length > 0 ||
    schemaVersion === null ||
    datasetVersion === null ||
    generatedAt === null ||
    totalItemCount === null
  ) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    manifest: {
      schemaVersion,
      datasetVersion,
      generatedAt,
      totalItemCount,
      coverage,
      ...(checksum ? { checksum } : {}),
      ...(minimumAppSchemaVersion
        ? { minimumAppSchemaVersion }
        : {}),
    },
  }
}

export function readCorpusManifest(input: unknown): CorpusManifest {
  const result = parseCorpusManifest(input)

  if (!result.ok) {
    throw new Error(`Invalid corpus manifest: ${result.errors.join('; ')}`)
  }

  return result.manifest
}

export function evaluateCorpusManifest(
  manifest: CorpusManifest | null,
  options: CorpusManifestEvaluationOptions = {},
): CorpusManifestEvaluation {
  if (!manifest) {
    return { status: 'missing', reason: 'manifest_missing' }
  }

  const supportedSchemaVersion =
    options.supportedSchemaVersion ?? currentCorpusManifestSchemaVersion

  if (manifest.schemaVersion > supportedSchemaVersion) {
    return {
      status: 'unsupported_schema',
      reason: 'schema_version_too_new',
      manifest,
    }
  }

  const appSchemaVersion =
    options.appSchemaVersion ?? currentCorpusManifestSchemaVersion

  if (
    manifest.minimumAppSchemaVersion !== undefined &&
    appSchemaVersion < manifest.minimumAppSchemaVersion
  ) {
    return {
      status: 'unsupported_schema',
      reason: 'app_schema_version_too_old',
      manifest,
    }
  }

  if (
    options.expectedDatasetVersion &&
    manifest.datasetVersion !== options.expectedDatasetVersion
  ) {
    return {
      status: 'stale',
      reason: 'dataset_version_mismatch',
      manifest,
    }
  }

  if (isExpiredManifest(manifest, options)) {
    return {
      status: 'stale',
      reason: 'generated_at_expired',
      manifest,
    }
  }

  return { status: 'fresh', manifest }
}

function readCoverageEntries(
  value: unknown,
  errors: string[],
): readonly CorpusManifestCoverageEntry[] {
  if (!Array.isArray(value)) {
    errors.push('coverage must be an array')
    return []
  }

  return value.flatMap((entry, index) => {
    const path = `coverage[${index}]`

    if (!isRecord(entry)) {
      errors.push(`${path} must be an object`)
      return []
    }

    const sourceKind = readKnownValue(
      sourceKinds,
      entry.sourceKind,
      `${path}.sourceKind`,
      errors,
    )
    const workKind = readKnownValue(
      corpusWorkKinds,
      entry.workKind,
      `${path}.workKind`,
      errors,
    )
    const itemCount = readNonNegativeInteger(
      entry.itemCount,
      `${path}.itemCount`,
      errors,
    )

    if (!sourceKind || !workKind || itemCount === null) {
      return []
    }

    return [{ sourceKind, workKind, itemCount }]
  })
}

function isExpiredManifest(
  manifest: CorpusManifest,
  options: CorpusManifestEvaluationOptions,
): boolean {
  if (options.maxAgeMs === undefined) {
    return false
  }

  const now = options.now ?? new Date()

  return now.getTime() - Date.parse(manifest.generatedAt) > options.maxAgeMs
}

function readKnownValue<TValue extends string>(
  allowedValues: readonly TValue[],
  value: unknown,
  path: string,
  errors: string[],
): TValue | null {
  if (typeof value !== 'string' || !allowedValues.includes(value as TValue)) {
    errors.push(`${path} must be a known value`)
    return null
  }

  return value as TValue
}

function readNonEmptyString(
  value: unknown,
  path: string,
  errors: string[],
): string | null {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${path} must be a non-empty string`)
    return null
  }

  return value
}

function readOptionalString(
  value: unknown,
  path: string,
  errors: string[],
): string | null {
  if (value === undefined) {
    return null
  }

  return readNonEmptyString(value, path, errors)
}

function readIsoDateString(
  value: unknown,
  path: string,
  errors: string[],
): string | null {
  const text = readNonEmptyString(value, path, errors)

  if (!text) {
    return null
  }

  if (Number.isNaN(Date.parse(text))) {
    errors.push(`${path} must be an ISO date string`)
    return null
  }

  return text
}

function readPositiveInteger(
  value: unknown,
  path: string,
  errors: string[],
): number | null {
  const integer = readInteger(value, path, errors)

  if (integer === null) {
    return null
  }

  if (integer < 1) {
    errors.push(`${path} must be at least 1`)
    return null
  }

  return integer
}

function readOptionalPositiveInteger(
  value: unknown,
  path: string,
  errors: string[],
): number | null {
  if (value === undefined) {
    return null
  }

  return readPositiveInteger(value, path, errors)
}

function readNonNegativeInteger(
  value: unknown,
  path: string,
  errors: string[],
): number | null {
  const integer = readInteger(value, path, errors)

  if (integer === null) {
    return null
  }

  if (integer < 0) {
    errors.push(`${path} must be zero or greater`)
    return null
  }

  return integer
}

function readInteger(value: unknown, path: string, errors: string[]): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    errors.push(`${path} must be an integer`)
    return null
  }

  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

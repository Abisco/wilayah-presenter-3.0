import { describe, expect, it } from 'vitest'

import {
  corpusDataOrigins,
  corpusSyncStatuses,
  evaluateCorpusManifest,
  parseCorpusManifest,
  readCorpusManifest,
} from './corpus-manifest'
import type { CorpusManifest } from './corpus-manifest'

const manifest = {
  schemaVersion: 1,
  datasetVersion: 'phase-5-2-seed-2026-06-22',
  generatedAt: '2026-06-22T22:00:00.000Z',
  totalItemCount: 6385,
  coverage: [
    {
      sourceKind: 'quran',
      workKind: 'quran',
      itemCount: 6236,
    },
    {
      sourceKind: 'duas_org',
      workKind: 'ziyarat',
      itemCount: 140,
    },
    {
      sourceKind: 'thaqalayn',
      workKind: 'hadith',
      itemCount: 9,
    },
  ],
  checksum: 'sha256:sample',
  minimumAppSchemaVersion: 1,
} satisfies CorpusManifest

describe('corpus manifest contract', () => {
  it('parses backend manifest metadata without provider-specific rows', () => {
    expect(parseCorpusManifest(manifest)).toEqual({
      ok: true,
      manifest,
    })
  })

  it('rejects malformed manifests before cache hydration', () => {
    const result = parseCorpusManifest({
      schemaVersion: 0,
      datasetVersion: '',
      generatedAt: 'not-a-date',
      totalItemCount: -1,
      coverage: [
        {
          sourceKind: 'unknown',
          workKind: 'ziyarat',
          itemCount: 140,
        },
      ],
    })

    expect(result).toEqual({
      ok: false,
      errors: [
        'schemaVersion must be at least 1',
        'datasetVersion must be a non-empty string',
        'generatedAt must be an ISO date string',
        'totalItemCount must be zero or greater',
        'coverage[0].sourceKind must be a known value',
      ],
    })
  })

  it('throws a compact error when callers require a manifest', () => {
    expect(() => readCorpusManifest({ coverage: [] })).toThrow(
      'Invalid corpus manifest:',
    )
  })

  it('marks missing, stale, unsupported, and fresh manifest states', () => {
    expect(evaluateCorpusManifest(null)).toEqual({
      status: 'missing',
      reason: 'manifest_missing',
    })

    expect(
      evaluateCorpusManifest(manifest, {
        expectedDatasetVersion: 'future-seed',
      }),
    ).toEqual({
      status: 'stale',
      reason: 'dataset_version_mismatch',
      manifest,
    })

    expect(
      evaluateCorpusManifest(manifest, {
        maxAgeMs: 24 * 60 * 60 * 1000,
        now: new Date('2026-06-25T22:00:00.001Z'),
      }),
    ).toEqual({
      status: 'stale',
      reason: 'generated_at_expired',
      manifest,
    })

    expect(
      evaluateCorpusManifest(
        {
          ...manifest,
          schemaVersion: 2,
        },
        { supportedSchemaVersion: 1 },
      ),
    ).toEqual({
      status: 'unsupported_schema',
      reason: 'schema_version_too_new',
      manifest: {
        ...manifest,
        schemaVersion: 2,
      },
    })

    expect(
      evaluateCorpusManifest(
        {
          ...manifest,
          minimumAppSchemaVersion: 2,
        },
        { appSchemaVersion: 1 },
      ),
    ).toEqual({
      status: 'unsupported_schema',
      reason: 'app_schema_version_too_old',
      manifest: {
        ...manifest,
        minimumAppSchemaVersion: 2,
      },
    })

    expect(
      evaluateCorpusManifest(manifest, {
        expectedDatasetVersion: manifest.datasetVersion,
        maxAgeMs: 24 * 60 * 60 * 1000,
        now: new Date('2026-06-23T22:00:00.000Z'),
      }),
    ).toEqual({
      status: 'fresh',
      manifest,
    })
  })

  it('names data origin and sync status values for later UI metadata', () => {
    expect(corpusDataOrigins).toEqual(['backend', 'cache', 'static'])
    expect(corpusSyncStatuses).toEqual([
      'local_only',
      'syncing',
      'synced',
      'stale',
      'conflict',
      'error',
    ])
  })
})

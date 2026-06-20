import { describe, expect, it } from 'vitest'

import { createSampleContentItem } from '@wilayah/test-utils'

import { validateImportPackage } from './index'

describe('import validation', () => {
  it('prevents religious imports from becoming public without review', () => {
    const result = validateImportPackage({
      sourceKind: 'curated_shia_library',
      sourceName: 'Seed file',
      importedAt: '2026-06-19T00:00:00.000Z',
      items: [
        createSampleContentItem({
          id: 'dua_1',
          kind: 'dua',
          moderationState: 'approved_public',
          title: 'Dua Kumayl',
          text: 'A passage',
        }),
      ],
    })

    expect(result.valid).toBe(false)
    expect(result.errors[0]).toContain('cannot be imported directly')
  })
})

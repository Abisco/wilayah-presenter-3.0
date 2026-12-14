import { ESLint } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it } from 'vitest'

import importBoundaries, {
  importBoundaryAllowlist,
} from './eslint-import-boundaries.config.js'

const linter = new ESLint({
  cwd: import.meta.dirname,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.{ts,tsx}'],
      languageOptions: { parser: tseslint.parser },
      plugins: { '@typescript-eslint': tseslint.plugin },
    },
    ...importBoundaries.map((block) => ({
      ...block,
      ignores: block.ignores.filter((path) => !importBoundaryAllowlist.includes(path)),
    })),
  ],
})

async function boundaryMessages(filePath: string, source: string) {
  const [result] = await linter.lintText(source, { filePath })
  return result.messages.map((message) => message.message)
}

describe('import boundaries', () => {
  it.each([
    [
      'apps/web/src/areas/auth/components/panel.tsx',
      "import { createBrowserIndexedDbCorpusCacheRepository } from '@wilayah/data/browser'",
      'apps/web/src/areas/<area>/{hooks,services}',
    ],
    [
      'apps/web/src/areas/auth/hooks/use-panel.ts',
      "import { AccountPopover } from '../../auth'",
      '../../<area>/hooks',
    ],
    [
      'apps/web/src/areas/auth/hooks/use-panel.ts',
      "import posthog from 'posthog-js'",
      'apps/web/src/areas/<area>/services',
    ],
    [
      'apps/web/src/areas/auth/services/panel.ts',
      "import { useCloudAuth } from '../hooks'",
      '../../<area>/services',
    ],
    [
      'apps/web/src/lib/panel.ts',
      "import { useCloudAuth } from '../areas/auth/hooks'",
      'only packages and other lib modules',
    ],
    [
      'packages/domain/src/panel.ts',
      "import { useState } from 'react'",
      'may import only @wilayah/domain',
    ],
    [
      'packages/ui/src/panel.ts',
      "import { createClient } from '@supabase/supabase-js'",
      'props from apps/web components',
    ],
    [
      'packages/data/src/panel.ts',
      "import { getAppRoute } from '../../../apps/web/src/lib/route'",
      'Packages import only other packages',
    ],
  ])('fails %s importing across layers: %s', async (file, source, allowedLayer) => {
    const messages = await boundaryMessages(file, source)
    expect(messages).toHaveLength(1)
    expect(messages[0]).toContain(allowedLayer)
  })

  it.each([
    [
      'apps/web/src/areas/auth/components/panel.tsx',
      "import type { CloudAuthSession } from '@wilayah/data/browser'",
    ],
    [
      'apps/web/src/areas/auth/hooks/use-panel.ts',
      "import { createBrowserCloudAuthRepository } from '../services'",
    ],
    [
      'apps/web/src/areas/maintainer/services/panel.ts',
      "import { createFeedbackService } from '../../feedback/services'",
    ],
    [
      'apps/web/src/areas/auth/services/panel.test.ts',
      "import { useState } from 'react'",
    ],
  ])('allows %s: %s', async (file, source) => {
    expect(await boundaryMessages(file, source)).toEqual([])
  })

  it.each(importBoundaryAllowlist)('%s still breaks its layer rule', async (file) => {
    const [result] = await linter.lintFiles([file])
    expect(
      result.messages,
      'delete the importBoundaryAllowlist entry for a fixed file',
    ).not.toEqual([])
  })
})

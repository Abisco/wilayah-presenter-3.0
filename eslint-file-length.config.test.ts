import { ESLint } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it } from 'vitest'

import fileLengthConfig, {
  countOptions,
  defaultMaxLines,
  grandfatheredMaxLines,
} from './eslint-file-length.config.js'

const parserConfig = {
  files: ['**/*.{ts,tsx}'],
  languageOptions: { parser: tseslint.parser },
}

const linter = new ESLint({
  cwd: import.meta.dirname,
  overrideConfigFile: true,
  overrideConfig: [parserConfig, ...fileLengthConfig],
})

const counter = new ESLint({
  cwd: import.meta.dirname,
  overrideConfigFile: true,
  overrideConfig: [
    parserConfig,
    { rules: { 'max-lines': ['error', { max: 0, ...countOptions }] } },
  ],
})

async function failsMaxLines(filePath: string, text: string) {
  const [result] = await linter.lintText(text, { filePath })
  return result.messages.some((message) => message.ruleId === 'max-lines')
}

async function countLines(filePath: string) {
  const [result] = await counter.lintFiles([filePath])
  return Number(/\((\d+)\)/.exec(result.messages[0].message)?.[1])
}

function codeLines(count: number) {
  return Array.from({ length: count }, (_, index) => `export const n${index} = 0`).join(
    '\n',
  )
}

describe('file length cap', () => {
  it('fails a new source file past the cap', async () => {
    const file = 'apps/web/src/new-file.ts'
    expect(await failsMaxLines(file, codeLines(defaultMaxLines))).toBe(false)
    expect(await failsMaxLines(file, codeLines(defaultMaxLines + 1))).toBe(true)
  })

  it('does not count blank lines or comments', async () => {
    const text = `${codeLines(defaultMaxLines)}\n\n// why\n/*\n * why\n */\n`
    expect(await failsMaxLines('apps/web/src/new-file.tsx', text)).toBe(false)
  })

  it('exempts generated files and corpus fixtures', async () => {
    const text = codeLines(defaultMaxLines * 4)
    for (const file of [
      'apps/web/src/vite-env.d.ts',
      'packages/importers/src/samples.test-data.ts',
      'packages/data/src/corpus/fixtures/dua-source-data.ts',
    ]) {
      expect(await failsMaxLines(file, text), file).toBe(false)
    }
  })

  it('lets a grandfathered file shrink but not grow', async () => {
    const file = 'apps/web/src/areas/presenter/presenter-app.tsx'
    const max = grandfatheredMaxLines[file]
    expect(await failsMaxLines(file, codeLines(max - 1))).toBe(false)
    expect(await failsMaxLines(file, codeLines(max))).toBe(false)
    expect(await failsMaxLines(file, codeLines(max + 1))).toBe(true)
  })

  it.each(Object.entries(grandfatheredMaxLines))(
    'holds %s at its current size',
    async (file, max) => {
      expect(max, 'delete entries for files that fit the cap').toBeGreaterThan(
        defaultMaxLines,
      )
      expect(
        await countLines(file),
        'set its grandfatheredMaxLines entry to the new count',
      ).toBe(max)
    },
  )
})

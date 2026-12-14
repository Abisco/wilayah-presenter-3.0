import { describe, expect, it } from 'vitest'

import { countLines, findCommentHeavyFiles } from './comment-ratio'

const lines = (...rows: string[]) => rows.join('\n')

describe('countLines', () => {
  it('counts line, block and JSDoc comments and ignores blank lines', () => {
    const text = lines(
      '// line comment',
      '',
      '/* block',
      '   comment */',
      '/**',
      ' * Adds one.',
      ' * @param value the value',
      ' */',
      'export function addOne(value: number) {',
      '  return value + 1',
      '}',
    )

    expect(countLines({ path: 'add-one.ts', text })).toEqual({
      codeLines: 3,
      commentLines: 7,
    })
  })

  it('counts a line with code and a trailing comment as code', () => {
    const text = 'const retries = 3 // network is flaky'

    expect(countLines({ path: 'retries.ts', text })).toEqual({
      codeLines: 1,
      commentLines: 0,
    })
  })

  it('treats comment-like text inside strings, templates and regexes as code', () => {
    const text = lines(
      'const url = "https://example.com/* not a comment"',
      'const help = `',
      '// shown to operators',
      '/* also shown',
      ' * as text',
      '`',
      'const slashes = /\\/\\//g',
    )

    expect(countLines({ path: 'strings.ts', text })).toEqual({
      codeLines: 7,
      commentLines: 0,
    })
  })

  it('treats JSX text as code and empty JSX expressions as comments', () => {
    const text = lines(
      'export const Note = () => (',
      '  <p>',
      '    // operators see this text',
      '    {/* explains nothing */}',
      '  </p>',
      ')',
    )

    expect(countLines({ path: 'note.tsx', text })).toEqual({
      codeLines: 5,
      commentLines: 1,
    })
  })
})

describe('findCommentHeavyFiles', () => {
  const commentHeavy = lines(
    '/**',
    ' * Returns the total.',
    ' * @param items the items',
    ' * @returns the total',
    ' */',
    'export const total = (items: number[]) =>',
    '  items.reduce((sum, item) => sum + item, 0)',
  )

  it('flags a file whose comment lines pass the allowance and the share limit', () => {
    expect(findCommentHeavyFiles([{ path: 'total.ts', text: commentHeavy }])).toEqual([
      { path: 'total.ts', codeLines: 2, commentLines: 5 },
    ])
  })

  it('allows a short why comment even when it is a large share of a small file', () => {
    const text = lines(
      '// Supabase returns 406 for an empty single() read, so treat it as absent.',
      'export const isAbsent = (status: number) => status === 406',
    )

    expect(findCommentHeavyFiles([{ path: 'absent.ts', text }])).toEqual([])
  })

  it('allows comments that stay under the share limit', () => {
    const code = Array.from({ length: 60 }, (_, i) => `export const v${i} = ${i}`)
    const text = lines(...Array.from({ length: 6 }, () => '// why'), ...code)

    expect(findCommentHeavyFiles([{ path: 'values.ts', text }])).toEqual([])
  })

  it('skips fixtures and generated files', () => {
    const skipped = [
      'packages/data/src/corpus/fixtures/dua.ts',
      'packages/data/src/quran/quran-fixtures.ts',
      'packages/importers/src/samples.test-data.ts',
      'packages/data/src/database.generated.ts',
    ]

    expect(
      findCommentHeavyFiles(skipped.map((path) => ({ path, text: commentHeavy }))),
    ).toEqual([])
  })
})

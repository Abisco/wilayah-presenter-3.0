import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

import {
  commentLineAllowance,
  findCommentHeavyFiles,
  maxCommentShare,
} from './comment-ratio'

const paths = execFileSync(
  'git',
  [
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    '*.ts',
    '*.tsx',
    '*.js',
    '*.mjs',
    '*.cjs',
  ],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter((path) => path !== '' && existsSync(path))

const offenders = findCommentHeavyFiles(
  paths.map((path) => ({ path, text: readFileSync(path, 'utf8') })),
)

if (offenders.length > 0) {
  console.error(
    `Comment-heavy files: more than ${commentLineAllowance} comment lines and over ${maxCommentShare * 100}% of non-blank lines.`,
  )
  for (const { path, commentLines, codeLines } of offenders) {
    console.error(`  ${path}: ${commentLines} comment, ${codeLines} code lines`)
  }
  console.error(
    'Delete comments that restate code. Policy: docs/agent-coding-practices.md, "Comments".',
  )
  process.exitCode = 1
}

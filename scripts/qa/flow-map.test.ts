import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const readme = readFileSync(path.join(repoRoot, 'docs/qa/README.md'), 'utf8')
const flowDocs = readdirSync(path.join(repoRoot, 'docs/qa/flows')).map((file) =>
  path.basename(file, '.md'),
)

const mapSection =
  readme.split('\n## Which flows a change touches\n')[1]?.split('\n## ')[0] ?? ''
const rows = [...mapSection.matchAll(/^\| [^|`]+\| `([^`]+)` +\| (.+)\|$/gm)].map(
  ([, changedPath = '', flowCell = '']) => ({
    changedPath,
    flows: [...flowCell.matchAll(/`([^`]+)`/g)].map(([, flow = '']) => flow),
  }),
)

function matchesRepoFile(changedPath: string) {
  const absolute = changedPath.startsWith('packages/')
    ? path.join(repoRoot, changedPath)
    : path.join(repoRoot, 'apps/web/src', changedPath)
  if (existsSync(absolute)) return true
  const folder = path.dirname(absolute)
  return (
    existsSync(folder) &&
    readdirSync(folder).some((name) => name.startsWith(path.basename(absolute)))
  )
}

describe('flow map in docs/qa/README.md', () => {
  it('has rows', () => {
    expect(rows.length).toBeGreaterThan(0)
  })

  it('names only flows that have a doc', () => {
    const unknown = rows
      .flatMap((row) => row.flows)
      .filter((flow) => !flowDocs.includes(flow))
    expect(unknown).toEqual([])
  })

  it('maps every flow doc to at least one path', () => {
    const mapped = new Set(rows.flatMap((row) => row.flows))
    expect(flowDocs.filter((flow) => !mapped.has(flow))).toEqual([])
  })

  it('lists only paths that match a file in the repo', () => {
    expect(rows.map((row) => row.changedPath).filter((p) => !matchesRepoFile(p))).toEqual(
      [],
    )
  })
})

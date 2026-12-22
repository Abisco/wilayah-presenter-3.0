/// <reference types="node" />
import { runInNewContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

import indexHtml from '../../../../index.html?raw'

import { getOutputDocumentBackgroundColor } from './output-document-background'
import {
  parsePresenterSessionState,
  presenterSessionStorageKey,
} from './presenter-persistence'
import { defaultPresenterDisplaySettings } from './presenter-state'

const prebootScript = /<script data-preboot="blank-output">([\s\S]*?)<\/script>/.exec(
  indexHtml,
)?.[1]

/** Runs the inline script from index.html against a fake document and returns the colour it painted. */
function runPreboot({
  pathname = '/output',
  stored,
  throwOnStorage = false,
}: {
  pathname?: string
  stored?: unknown
  throwOnStorage?: boolean
}): string | undefined {
  const documentElement = { style: { background: undefined as string | undefined } }

  runInNewContext(prebootScript ?? 'throw new Error("preboot script missing")', {
    location: { pathname },
    document: { documentElement },
    localStorage: {
      getItem: (key: string) => {
        if (throwOnStorage) {
          throw new Error('blocked')
        }

        return key === presenterSessionStorageKey && stored !== undefined
          ? typeof stored === 'string'
            ? stored
            : JSON.stringify(stored)
          : null
      },
    },
  })

  return documentElement.style.background
}

function session(state: Record<string, unknown>, version: unknown = 6) {
  return { version, state }
}

/** What the real parser and the output document say should be painted for a stored value. */
function expectedPaint(stored: unknown): string | undefined {
  const state = parsePresenterSessionState(stored)

  if (!state.blanked) {
    return undefined
  }

  const color = getOutputDocumentBackgroundColor(state.display)

  return color === 'transparent' ? undefined : color
}

describe('the blank /output preboot script in index.html', () => {
  it('is present in the document head', () => {
    expect(prebootScript).toBeDefined()
  })

  const stored: [string, unknown][] = [
    ['a blank with the default colour', session({ blanked: true })],
    [
      'a blank with an explicit display colour',
      session({ blanked: true, display: { outputBackgroundColor: '#112233' } }),
    ],
    [
      'a blank with a padded colour',
      session({ blanked: true, display: { outputBackgroundColor: ' #AABBCC ' } }),
    ],
    [
      'a blank over a style background (no colour)',
      session({ blanked: true, display: { outputBackgroundColor: null } }),
    ],
    [
      'a blank with an unreadable colour',
      session({ blanked: true, display: { outputBackgroundColor: 'red' } }),
    ],
    ['a blank with no display at all', session({ blanked: true, display: 'nope' })],
    ['a corrupt blanked value, which fails closed', session({ blanked: 'yes' })],
    ['a blanked null, which fails closed', session({ blanked: null })],
    [
      'an unblanked session',
      session({ blanked: false, display: { outputBackgroundColor: '#112233' } }),
    ],
    [
      'a session saved before blank existed',
      session({ display: { outputBackgroundColor: '#112233' } }),
    ],
    ['an older version, whose blank is not trusted', session({ blanked: true }, 5)],
    ['a newer version, whose blank is not trusted', session({ blanked: true }, 7)],
    ['a state that is not a record', { version: 6, state: 'blank' }],
    ['a non-object payload', 42],
  ]

  it.each(stored)('paints what the real parser says for %s', (_, value) => {
    expect(runPreboot({ stored: value })).toBe(expectedPaint(value))
  })

  it('paints the default black for a plain blank, and the stored colour when there is one', () => {
    expect(runPreboot({ stored: session({ blanked: true }) })).toBe(
      defaultPresenterDisplaySettings.outputBackgroundColor,
    )
    expect(
      runPreboot({
        stored: session({ blanked: true, display: { outputBackgroundColor: '#112233' } }),
      }),
    ).toBe('#112233')
  })

  it('does nothing off /output, so the operator console keeps its colours', () => {
    for (const pathname of ['/', '/follow', '/outputs', '/output/x']) {
      expect(runPreboot({ pathname, stored: session({ blanked: true }) })).toBeUndefined()
    }
  })

  it('also runs on /output/, the same route the app serves', () => {
    expect(runPreboot({ pathname: '/output/', stored: session({ blanked: true }) })).toBe(
      '#000000',
    )
  })

  it('does nothing when nothing is stored, the JSON is broken, or storage throws', () => {
    expect(runPreboot({})).toBeUndefined()
    expect(runPreboot({ stored: '{not json' })).toBeUndefined()
    expect(
      runPreboot({ stored: session({ blanked: true }), throwOnStorage: true }),
    ).toBeUndefined()
  })
})

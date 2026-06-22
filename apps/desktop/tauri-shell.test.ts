import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

interface DesktopPackageJson {
  scripts: Record<string, string>
  devDependencies: Record<string, string>
}

interface RootPackageJson {
  scripts: Record<string, string>
}

interface TauriConfig {
  productName: string
  identifier: string
  build: {
    beforeDevCommand: string
    beforeBuildCommand: string
    devUrl: string
    frontendDist: string
  }
  app: {
    windows: Array<{
      label: string
      title: string
    }>
  }
  bundle: {
    active: boolean
  }
}

const desktopRoot = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(desktopRoot, '..', '..')

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

describe('Tauri shell scaffold', () => {
  it('keeps desktop commands explicit and out of the default monorepo build', () => {
    const rootPackage = readJson<RootPackageJson>(join(repoRoot, 'package.json'))
    const desktopPackage = readJson<DesktopPackageJson>(join(desktopRoot, 'package.json'))

    expect(rootPackage.scripts['desktop:info']).toBe(
      'pnpm --filter @wilayah/desktop info',
    )
    expect(rootPackage.scripts['desktop:dev']).toBe('pnpm --filter @wilayah/desktop dev')
    expect(rootPackage.scripts['desktop:build']).toBe(
      'pnpm --filter @wilayah/desktop bundle',
    )
    expect(rootPackage.scripts.build).toBe('pnpm -r --if-present build')
    expect(desktopPackage.scripts.build).toBeUndefined()
    expect(desktopPackage.scripts.bundle).toBe('tauri build')
    expect(desktopPackage.devDependencies['@tauri-apps/cli']).toBe('^2.11.3')
  })

  it('loads the existing web app in dev and production modes', () => {
    const config = readJson<TauriConfig>(
      join(desktopRoot, 'src-tauri', 'tauri.conf.json'),
    )

    expect(config.productName).toBe('Wilayah Presenter')
    expect(config.identifier).toBe('com.wilayahpresenter.desktop')
    expect(config.build.beforeDevCommand).toBe(
      'pnpm --filter @wilayah/web exec vite --host 127.0.0.1 --port 1420 --strictPort',
    )
    expect(config.build.devUrl).toBe('http://127.0.0.1:1420')
    expect(config.build.beforeBuildCommand).toBe('pnpm --filter @wilayah/web build')
    expect(config.build.frontendDist).toBe('../../web/dist')
    expect(config.app.windows).toContainEqual(
      expect.objectContaining({
        label: 'main',
        title: 'Wilayah Presenter',
      }),
    )
    expect(config.bundle.active).toBe(false)
  })
})

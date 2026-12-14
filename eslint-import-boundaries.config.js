const app = 'apps/web/src'
const packageSources = (names) =>
  names.map((name) => `packages/${name}/src/**/*.{ts,tsx}`)

const importsApps = '^@wilayah/(web|desktop)(/|$)|(^|/)(apps|functions)/'
const importsReact = '^(react|react-dom|lucide-react)(/|$)|^@wilayah/ui(/|$)'
const importsAdapters =
  '^@wilayah/(data|ai)(/|$)|^@supabase/|^posthog-js$|^openai$|^@tauri-apps/|/lib/supabase-client$'
const importsComponents = '(^|/)components(/|$)'
const importsHooks = '(^|/)hooks(/|$)'
// `..`, `../index`, `../presenter-app`, `../../auth`: barrels and root pages re-export components.
const importsAreaEntry =
  '^\\.\\.(/\\.\\./[^./][^/]*)?(/(?!(components|hooks|services)(/|$))[^/]+)?$'
const importsAreas = '(^|/)areas/|^\\.\\./'

const packagesOnly = {
  regex: importsApps,
  message:
    'Packages import only other packages. Move code shared with apps/ or functions/ into a package.',
}

const layers = [
  {
    files: packageSources(['domain', 'presenter']),
    forbid: [
      packagesOnly,
      {
        regex: `^@wilayah/(?!domain(/|$))|${importsReact}|${importsAdapters}`,
        message:
          '@wilayah/domain and @wilayah/presenter are pure rules and may import only @wilayah/domain. React belongs in @wilayah/ui or apps/web components; adapters belong in @wilayah/data or apps/web services.',
      },
    ],
  },
  {
    files: packageSources(['ai', 'config', 'data', 'importers', 'test-utils']),
    forbid: [
      packagesOnly,
      {
        regex: importsReact,
        message:
          'Only @wilayah/ui and apps/web may import React. Keep this package framework-free.',
      },
    ],
  },
  {
    files: packageSources(['ui']),
    forbid: [
      packagesOnly,
      {
        regex: importsAdapters,
        message:
          '@wilayah/ui is presentational. Data arrives through props from apps/web components.',
      },
    ],
  },
  {
    files: [`${app}/*.tsx`, `${app}/areas/*/*.tsx`, `${app}/areas/*/components/**`],
    forbid: [
      {
        regex: importsAdapters,
        allowTypeImports: true,
        message:
          'Components reach data, AI, analytics and storage through their area hooks or services (apps/web/src/areas/<area>/{hooks,services}). Type-only imports are allowed.',
      },
    ],
  },
  {
    files: [`${app}/areas/*/hooks/**`],
    forbid: [
      {
        regex: `${importsComponents}|${importsAreaEntry}`,
        message:
          'Hooks import services, other hooks, apps/web/src/lib and packages. Import ../../<area>/hooks or ../../<area>/services, never components, area barrels or pages.',
      },
      {
        regex: importsAdapters,
        allowTypeImports: true,
        message:
          'Hooks reach adapters through their area services (apps/web/src/areas/<area>/services).',
      },
    ],
  },
  {
    files: [`${app}/areas/*/services/**`],
    forbid: [
      {
        regex: `${importsReact}|${importsComponents}|${importsHooks}|${importsAreaEntry}`,
        message:
          'Services are framework-free app logic and adapters. They import other services (../../<area>/services), apps/web/src/lib and packages.',
      },
    ],
  },
  {
    files: [`${app}/lib/**`],
    forbid: [
      {
        regex: `${importsReact}|${importsAreas}`,
        message:
          'apps/web/src/lib holds framework-free app-wide helpers. It imports only packages and other lib modules.',
      },
    ],
  },
]

// Files that already break their layer rule. Fix the import, then delete the entry. Never add one.
export const importBoundaryAllowlist = [
  'apps/web/src/areas/presenter/hooks/use-phase-one-content-library.ts',
]

export default layers.map(({ files, forbid }) => ({
  files,
  ignores: ['**/*.test.{ts,tsx}', ...importBoundaryAllowlist],
  rules: {
    '@typescript-eslint/no-restricted-imports': ['error', { patterns: forbid }],
  },
}))

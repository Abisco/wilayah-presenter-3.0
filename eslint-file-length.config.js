export const countOptions = { skipBlankLines: true, skipComments: true }

export const defaultMaxLines = 500

export const grandfatheredMaxLines = {
  'apps/web/scripts/background-image-editor-browser-smoke.ts': 644,
  'apps/web/src/areas/custom-content/components/custom-content-panel.tsx': 1138,
  'apps/web/src/areas/custom-content/services/salaat-countdown.ts': 632,
  'apps/web/src/areas/deck-builder/components/deck-builder-panel.tsx': 637,
  'apps/web/src/areas/deck-builder/services/deck-builder.ts': 802,
  'apps/web/src/areas/maintainer/components/background-image-editor.tsx': 575,
  'apps/web/src/areas/maintainer/components/maintainer-console-page.tsx': 2952,
  'apps/web/src/areas/presenter/components/output-frame.test.tsx': 944,
  'apps/web/src/areas/presenter/components/output-frame.tsx': 821,
  'apps/web/src/areas/presenter/components/output-frame-utils.ts': 520,
  'apps/web/src/areas/presenter/follow-room-page.tsx': 688,
  'apps/web/src/areas/presenter/hooks/use-presenter-session.ts': 541,
  'apps/web/src/areas/presenter/presenter-app.tsx': 4193,
  'apps/web/src/areas/workspaces/components/program-prep-page.tsx': 838,
  'apps/web/src/areas/workspaces/components/workspace-shell-page.tsx': 879,
  'apps/web/src/areas/workspaces/services/supabase-workspace-repositories.ts': 821,
  'packages/data/src/supabase/follow-room-realtime-repository.ts': 505,
  'packages/data/src/supabase/follow-room-repository.ts': 516,
}

export default [
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/*.d.ts', '**/*.test-data.ts', 'packages/data/src/corpus/fixtures/**'],
    rules: {
      'max-lines': ['error', { max: defaultMaxLines, ...countOptions }],
    },
  },
  ...Object.entries(grandfatheredMaxLines).map(([file, max]) => ({
    files: [file],
    rules: { 'max-lines': ['error', { max, ...countOptions }] },
  })),
]

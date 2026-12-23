# QA Flows

Each file in [`flows/`](flows/) is one user flow: who uses it, setup, steps,
what good looks like, and the screenshots to capture. Every flow file stands
alone, so an agent can run it holding only that file.

Needs Node 22, `corepack enable`, and agent-browser
(`npm i -g agent-browser && agent-browser install`). Runs on Linux and macOS.

```bash
pnpm install --frozen-lockfile
pnpm qa:server start --port 5173      # Vite dev server, pid in tmp/qa/
pnpm qa:flow dual-monitor --port 5173  # PASS/FAIL/SKIP per step, exit 1 on any failure
pnpm qa:fit --session <name>           # overflow check of the active tab, as JSON
pnpm qa:server stop --port 5173
```

`qa:flow` writes `tmp/qa/<flow>/NN-<name>.png` (NN is the step number) and
`report.json`. `tmp/` is gitignored; attach screenshots to the PR instead of
committing them.

| Flow                                                     | Scripted as         |
| -------------------------------------------------------- | ------------------- |
| [Blank and present](flows/blank-and-present.md)          | `blank-and-present` |
| [Dual monitor](flows/dual-monitor.md)                    | `dual-monitor`      |
| [Long verse and hadith auto-fit](flows/long-text-fit.md) | `long-text-fit`     |
| [Single-monitor OBS crop](flows/obs-crop.md)             | stub                |
| [Lower third with ASL corner](flows/lower-third-asl.md)  | stub                |
| [Announcements](flows/announcements.md)                  | `announcements`     |
| [Hadith and dua presenting](flows/hadith-dua.md)         | stub                |
| [Quick present](flows/quick-present.md)                  | `quick-present`     |
| [Refresh and reopen recovery](flows/refresh-recovery.md) | stub                |

Flows that drive the Queue share the helpers in `scripts/qa/queue-console.ts`
(add from search, select a row, Start, remove, and a reader for the arrows-follow
indicator). To script a stub, add `scripts/qa/flows/<flow>.ts` and register it in `flows` in
`scripts/qa/run-flow.ts`. `pnpm test` fails if a scripted flow's doc lists
different numbered steps from the names the runner prints.

## Which flows a change touches

A changed file matches every row whose path it starts with. Paths are under
`apps/web/src/` unless they start with `packages/`. Flows are listed most
relevant first. The [`flow-tester`](../../.claude/agents/flow-tester.md)
subagent picks from this table, and `pnpm test` fails if a path or flow in it no
longer exists, or if a flow doc is missing from it.

| Area                   | Path                                                   | Flows                                                            |
| ---------------------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Live output            | `areas/presenter/presenter-output.tsx`                 | `blank-and-present`, `long-text-fit`, `dual-monitor`, `obs-crop` |
| Live output            | `areas/presenter/components/output-`                   | `long-text-fit`, `dual-monitor`, `lower-third-asl`, `obs-crop`   |
| Live output            | `packages/presenter/`                                  | `long-text-fit`, `dual-monitor`, `lower-third-asl`, `obs-crop`   |
| Live output            | `packages/domain/src/presentation-`                    | `long-text-fit`, `dual-monitor`, `lower-third-asl`, `obs-crop`   |
| Text fit               | `areas/presenter/services/text-fit.ts`                 | `long-text-fit`                                                  |
| Text fit               | `areas/presenter/hooks/use-output-text-fit.ts`         | `long-text-fit`                                                  |
| Text fit               | `areas/presenter/services/output-viewport.ts`          | `long-text-fit`                                                  |
| Text fit               | `areas/presenter/hooks/use-output-viewport.ts`         | `long-text-fit`                                                  |
| Text fit               | `areas/presenter/components/text-fit-`                 | `long-text-fit`                                                  |
| Console                | `areas/presenter/presenter-app.tsx`                    | `dual-monitor`, `quick-present`, `blank-and-present`             |
| Console                | `areas/presenter/components/`                          | `dual-monitor`, `quick-present`, `blank-and-present`             |
| Console                | `packages/ui/`                                         | `dual-monitor`, `quick-present`                                  |
| Session and sync       | `areas/presenter/hooks/use-presenter-session.ts`       | `dual-monitor`, `refresh-recovery`                               |
| Session and sync       | `areas/presenter/services/presenter-state.ts`          | `dual-monitor`, `refresh-recovery`, `blank-and-present`          |
| Session and sync       | `areas/presenter/services/presenter-live.ts`           | `blank-and-present`, `dual-monitor`, `refresh-recovery`          |
| Session and sync       | `areas/presenter/services/presenter-queue-start.ts`    | `quick-present`, `blank-and-present`, `dual-monitor`             |
| Session and sync       | `areas/presenter/services/presenter-persistence.ts`    | `refresh-recovery`, `dual-monitor`, `blank-and-present`          |
| Session and sync       | `lib/browser-storage.ts`                               | `refresh-recovery`, `dual-monitor`                               |
| Hotkeys and navigation | `areas/presenter/hooks/use-presenter-hotkeys.ts`       | `quick-present`, `dual-monitor`, `blank-and-present`             |
| Hotkeys and navigation | `areas/presenter/services/presenter-hotkeys.ts`        | `quick-present`, `dual-monitor`, `blank-and-present`             |
| Hotkeys and navigation | `areas/presenter/services/quran-navigation.ts`         | `dual-monitor`, `quick-present`                                  |
| Hotkeys and navigation | `areas/presenter/services/source-browse-navigation.ts` | `hadith-dua`, `dual-monitor`, `quick-present`                    |
| Hotkeys and navigation | `areas/presenter/services/sparse-source-window.ts`     | `hadith-dua`, `quick-present`                                    |
| Hotkeys and navigation | `areas/presenter/services/sequential-content-id.ts`    | `hadith-dua`, `quick-present`                                    |
| Hotkeys and navigation | `areas/presenter/hooks/use-library-tab.ts`             | `quick-present`, `dual-monitor`, `hadith-dua`                    |
| Hotkeys and navigation | `areas/presenter/hooks/use-sparse-source-window.ts`    | `hadith-dua`, `quick-present`, `dual-monitor`                    |
| Search                 | `areas/presenter/services/presenter-search.ts`         | `quick-present`, `hadith-dua`, `long-text-fit`                   |
| Search                 | `areas/presenter/services/presenter-content-search.ts` | `quick-present`, `hadith-dua`, `long-text-fit`                   |
| Search                 | `areas/presenter/services/corpus-presenter-adapter.ts` | `hadith-dua`, `quick-present`, `long-text-fit`                   |
| Search                 | `areas/presenter/services/library-`                    | `quick-present`, `hadith-dua`, `long-text-fit`                   |
| Search                 | `areas/presenter/services/quran-library-slides.ts`     | `quick-present`, `dual-monitor`                                  |
| Search                 | `areas/presenter/services/list-scroll.ts`              | `quick-present`, `dual-monitor`                                  |
| Search                 | `areas/presenter/hooks/use-library-search.ts`          | `quick-present`, `blank-and-present`, `hadith-dua`               |
| Search                 | `packages/data/`                                       | `hadith-dua`, `quick-present`, `long-text-fit`                   |
| Announcements          | `areas/custom-content/`                                | `announcements`                                                  |
| Recitations            | `areas/deck-builder/`                                  | `quick-present`, `dual-monitor`, `announcements`                 |
| Backgrounds            | `areas/presenter/services/presenter-background-`       | `obs-crop`                                                       |
| Backgrounds            | `areas/background-assets/`                             | `obs-crop`                                                       |

No row covers workspaces, auth, feedback, analytics or the
maintainer pages yet. A change there gets no flow run until a flow doc covers
it.

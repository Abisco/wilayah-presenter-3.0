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

| Flow                                                     | Scripted as     |
| -------------------------------------------------------- | --------------- |
| [Dual monitor](flows/dual-monitor.md)                    | `dual-monitor`  |
| [Long verse and hadith auto-fit](flows/long-text-fit.md) | `long-text-fit` |
| [Single-monitor OBS crop](flows/obs-crop.md)             | stub            |
| [Lower third with ASL corner](flows/lower-third-asl.md)  | stub            |
| [Announcements](flows/announcements.md)                  | stub            |
| [Hadith and dua presenting](flows/hadith-dua.md)         | stub            |
| [Quick present](flows/quick-present.md)                  | stub            |
| [Refresh and reopen recovery](flows/refresh-recovery.md) | stub            |

To script a stub, add `scripts/qa/flows/<flow>.ts` and register it in `flows` in
`scripts/qa/run-flow.ts`. `pnpm test` fails if a scripted flow's doc lists
different numbered steps from the names the runner prints.

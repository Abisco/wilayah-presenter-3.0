# Wilayah Presenter Desktop

This package is the thin Tauri v2 shell for Wilayah Presenter. The product
surface stays in `apps/web`; desktop wraps that app and adds native capabilities
only when a phase plan calls for them.

## Commands

From the repository root:

```sh
pnpm desktop:info
pnpm desktop:dev
pnpm desktop:build
```

`desktop:dev` starts the existing Vite web app and opens it inside Tauri.
`desktop:build` builds the web app first, then bundles the native shell.

Desktop development requires Rust/Cargo. `desktop:dev` runs the web app on
`127.0.0.1:1420` so it can coexist with the normal `pnpm dev` web server.

## Scope

This spike intentionally does not add offline filesystem storage, sync queues,
updaters, installer polish, or product multi-window behavior. Those belong to
the full desktop/offline phase after the web presenter, deck, and sync contracts
settle.

Web UI components should not import Tauri APIs directly. Add explicit adapters
when native filesystem, windowing, updater, or storage behavior becomes part of
a later phase.

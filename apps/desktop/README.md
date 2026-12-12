# MusicAPI Desktop

Tauri 2 shell around the shared React frontend in [`../../frontend`](../../frontend).
The app contains no backend: API calls go to the hosted MusicAPI deployment,
baked in at build time as `VITE_API_BASE`
(default `https://musicapi-theta-inky.vercel.app`, see
[`scripts/frontend.mjs`](scripts/frontend.mjs)).

## Develop

Prerequisites: Node 20+, Rust stable, and the
[Tauri system dependencies](https://v2.tauri.app/start/prerequisites/)
for your OS (WebKitGTK on Linux, WebView2 on Windows, Xcode CLT on macOS).

```bash
npm --prefix ../../frontend install   # frontend deps (once)
npm install                           # desktop deps (once)
npm run dev                           # tauri dev: starts Vite on :5173 + app window
```

Point the app at a local backend instead of production:

```bash
VITE_API_BASE=http://localhost:5000 npm run dev
```

## Build locally

```bash
npm run build
```

Installers land in `src-tauri/target/release/bundle/`. A local build is
**not** update-signed unless `TAURI_SIGNING_PRIVATE_KEY` (and
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, if the key has one) are set in the
environment — see [`../../docs/RELEASE.md`](../../docs/RELEASE.md).
Official releases are built by `.github/workflows/release.yml` on `v*` tags.

## Icons

Generated from `../../static/icon-512.png`:

```bash
npm run icons   # tauri icon ../../static/icon-512.png
```

That regenerates the full set (including Android/iOS/Windows Store sizes);
only the desktop files in `src-tauri/icons/` are committed.

## Updates

`tauri-plugin-updater` checks
`https://github.com/raihan-rifat07/MusicAPI/releases/latest/download/latest.json`
and verifies downloads against the public key in `src-tauri/tauri.conf.json`.
The frontend update banner drives check/download/install and relaunches via
`tauri-plugin-process`. Details: [`../../docs/RELEASE.md`](../../docs/RELEASE.md).

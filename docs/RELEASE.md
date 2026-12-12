# Releasing the MusicAPI native apps

MusicAPI ships three native shells around the shared React frontend
(`frontend/`):

| App | Where | Technology |
| --- | --- | --- |
| Desktop (Windows / macOS / Linux) | `apps/desktop/` | Tauri 2 |
| Android | `apps/mobile/` | Capacitor |

Neither app bundles the Flask backend. Both are built with
`VITE_API_BASE` pointing at the hosted deployment
(default `https://musicapi-theta-inky.vercel.app`), so they work against
production data out of the box.

Releases are fully automated by
[`.github/workflows/release.yml`](../.github/workflows/release.yml):
pushing a `v*` tag builds every platform and publishes one GitHub Release
with all installers, the Android APK, and the desktop updater feed
(`latest.json`).

## Maintainer steps

1. **Bump the version everywhere** (keep them identical, without the `v`):
   - `apps/desktop/src-tauri/tauri.conf.json` → `version`
   - `apps/desktop/src-tauri/Cargo.toml` → `version`
   - `apps/desktop/package.json` → `version`
   - `frontend/package.json` → `version`
   - `apps/mobile/` version (`package.json` and Android `versionName` /
     `versionCode` in `android/app/build.gradle` — bump `versionCode` too,
     Android refuses downgrades)
2. Commit and push to `main`.
3. Tag and push the tag:

   ```bash
   git tag v4.0.0
   git push origin v4.0.0
   ```

   Or run the workflow manually: **Actions → Release → Run workflow** and
   enter the tag name. (Manual runs create/update that tag's release from
   the selected branch; prefer real tags for official releases.)
4. Watch **Actions → Release**. The `desktop` matrix (macOS Apple Silicon,
   macOS Intel, Linux x64, Windows x64) creates the release with a
   changelog generated from the commits since the previous tag; the
   `android` job then attaches the APK to the same release.
5. Sanity-check the published release: installers for each OS, the APK,
   `latest.json`, and a `.sig` file next to each updater artifact.

## Secrets and variables

Set under **Settings → Secrets and variables → Actions**.

### Required for desktop updates

| Secret | What it is |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | Contents of the updater private key file (generated with `tauri signer generate`, kept **outside** the repo). Without it, updater artifacts are unsigned and installed apps will reject updates. |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Password for that key. The current key was generated **without** a password, so leave this unset/empty unless the key is regenerated with one. |

The matching public key lives in `apps/desktop/src-tauri/tauri.conf.json`
under `plugins.updater.pubkey` and is safe to commit. The private key must
never be committed, pasted into issues/PRs, or shared — anyone holding it
can sign a malicious "update" that every installed app would accept. Keep
an offline backup: if the private key is lost, existing installs can never
be updated again (a new keypair only helps fresh installs).

### Optional: Android release signing

| Secret | What it is |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the release keystore: `base64 -w0 release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias inside the keystore |
| `ANDROID_KEY_PASSWORD` | Key password |

When `ANDROID_KEYSTORE_BASE64` is set, the workflow decodes the keystore
and exposes `ANDROID_KEYSTORE_PATH` / `ANDROID_KEYSTORE_PASSWORD` /
`ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` to Gradle for the signing
config in `apps/mobile/android/app/build.gradle`, then runs
`assembleRelease`.

**Fallback:** without these secrets the workflow builds a **debug-signed**
APK (`MusicAPI-<tag>-android-debug-signed.apk`) and logs a warning. It
installs fine for testing, but it is not an official build: it cannot be
published to Play, and users cannot upgrade from a debug-signed install to
a release-signed one (different signature → uninstall first). Set the
keystore secrets before announcing an Android release publicly, and back
up the keystore + passwords — losing them means users can never update
the app in place.

### Optional variable

| Variable | What it is |
| --- | --- |
| `VITE_API_BASE` | Overrides the backend URL baked into the apps. Defaults to `https://musicapi-theta-inky.vercel.app` (also the default in `apps/desktop/scripts/frontend.mjs` for local builds). |

`GITHUB_TOKEN` is provided by Actions automatically; the workflow only
needs the `contents: write` permission it already declares.

## How the desktop updater works

1. `bundle.createUpdaterArtifacts: true` in `tauri.conf.json` makes the
   Tauri bundler emit an update package per platform plus a minisign
   signature (`.sig`), signed in CI with `TAURI_SIGNING_PRIVATE_KEY`.
2. `tauri-apps/tauri-action` collects those into `latest.json` (version,
   per-platform download URLs + signatures) and uploads it to the release.
3. Installed apps poll
   `https://github.com/raihan-rifat07/MusicAPI/releases/latest/download/latest.json`
   (the `plugins.updater.endpoints` entry in `tauri.conf.json`). The
   frontend update banner calls `check()` from
   `@tauri-apps/plugin-updater`; if `latest.json` advertises a newer
   version than the running app, it offers the update.
4. On accept, the plugin downloads the platform package, verifies its
   signature against the embedded `pubkey`, installs it (Windows:
   `installMode: passive`, no installer UI), and the frontend relaunches
   the app via `@tauri-apps/plugin-process`.
5. Permissions for this are granted in
   `apps/desktop/src-tauri/capabilities/default.json`
   (`updater:default`, `process:allow-restart`).

Notes:

- The endpoint always resolves to the **latest** (non-draft,
  non-prerelease) GitHub Release, so never mark a broken build as the
  latest release; publish a fixed higher version instead. Downgrades are
  not offered.
- First install is manual (download from the release page); updates after
  that are in-app. There is no auto-update on Linux `.deb`/`.rpm` installs
  managed by the system package manager — the AppImage build is the
  self-updating one.

## Platform signing caveats (not yet configured)

Updater signing (above) is separate from OS code signing, which is **not**
set up yet:

- **Windows:** installers are unsigned, so SmartScreen shows an
  "unknown publisher" warning. Fixing this needs a paid code-signing
  certificate (`bundle.windows.certificateThumbprint` or Azure Trusted
  Signing secrets in the workflow).
- **macOS:** the app is neither signed with a Developer ID nor notarized,
  so Gatekeeper blocks first launch (users must right-click → Open, or
  clear the quarantine attribute). Fixing this needs an Apple Developer
  account and `APPLE_CERTIFICATE` / notarization secrets for tauri-action.
- **Linux:** AppImage/deb/rpm need no signing for direct downloads.

These do not affect the updater: update packages are verified with the
Tauri minisign key regardless of OS signing.

# MusicAPI Android

Capacitor 7 shell around the shared React frontend (`../../frontend`).
The UI is bundled in the APK; API calls go to production
(`https://musicapi-theta-inky.vercel.app`, baked in at build time via
`VITE_API_BASE`). Updates are checked against GitHub Releases — a newer
release shows an in-app banner that opens the APK download.

## Build

```sh
cd apps/mobile
npm install
npm run sync          # builds frontend with VITE_API_BASE, cap sync android
npm run open:android  # Android Studio, or:
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Release builds need a signing keystore (Android Studio →
Build → Generate Signed App Bundle / APK). Attach the signed APK to the
GitHub Release so the in-app update banner can offer it.

## Versioning

`appId` is `app.musicapi.mobile`. Version comes from the repo-root
`version.json`; bump everything with
`node scripts/bump-version.mjs <x.y.z>` from the repo root (it sets
`versionName` and `versionCode = major*10000 + minor*100 + patch`).

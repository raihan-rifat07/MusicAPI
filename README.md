<!-- ==================== HEADER ==================== -->

<p align="center">
  <img src="static/logo.png" alt="MusicAPI Logo" width="120">
</p>

<h1 align="center">MusicAPI</h1>

<p align="center">
  <strong>Music, lyrics &amp; rooms — one player for every source.</strong>
</p>

<p align="center">
  Stream from JioSaavn, Spotify, Gaana, Apple Music and SoundCloud in a single
  player with word-synced lyrics from 11 providers, listen-together rooms,
  cloud library sync and a full FX rack. React + Vite + TypeScript frontend,
  Flask backend — guest mode needs no account and no API key.
</p>

<p align="center">
  <a href="https://github.com/raihan-rifat07/MusicAPI">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/stars/raihan-rifat07/MusicAPI?style=for-the-badge&logo=github&label=Stars" alt="Stars">
  <img src="https://img.shields.io/github/forks/raihan-rifat07/MusicAPI?style=for-the-badge&logo=github&label=Forks" alt="Forks">
  <img src="https://img.shields.io/github/issues/raihan-rifat07/MusicAPI?style=for-the-badge&label=Issues" alt="Issues">
  <img src="https://img.shields.io/github/last-commit/raihan-rifat07/MusicAPI?style=for-the-badge&label=Last Commit" alt="Last Commit">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-4.0.0-8B7CFF?style=for-the-badge" alt="Version 4.0.0">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/Flask-3-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/License-AGPL--3.0-22C55E?style=for-the-badge" alt="AGPL-3.0 License">
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#environment-variables">Environment</a> ·
  <a href="#deployment">Deployment</a>
</p>

---

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [API Reference](#api-reference)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Desktop & Android Apps](#desktop--android-apps)
- [Project Structure](#project-structure)
- [License](#license)

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/Home.png" alt="Home" width="900">
</p>

<p align="center">
  <img src="docs/screenshots/NowPlaying-Lyrics.png" alt="Now Playing with word-synced lyrics" width="900">
</p>

| Player | Login |
| --- | --- |
| ![Player](docs/screenshots/Player.png) | ![Login](docs/screenshots/Login.png) |

| Listen together | Equalizer & FX |
| --- | --- |
| ![Rooms](docs/screenshots/Rooms.png) | ![FX Panel](docs/screenshots/FxPanel.png) |

| Mobile home | Mobile Now Playing |
| --- | --- |
| ![Mobile Home](docs/screenshots/Mobile-Home.png) | ![Mobile Now Playing](docs/screenshots/Mobile-NowPlaying.png) |

---

## Features

### Music sources
- **JioSaavn, Spotify, Gaana, Apple Music, SoundCloud** — search, discover,
  charts, albums, playlists, artists, recommendations, Apple live radio.
- Full-audio resolution for Spotify/Apple previews, downloads, local files.
- No API key needed for any source in guest mode.

### Accounts & cloud library
- **Google sign-in** (Authlib OAuth) + email/password, OTP email code,
  email verification, password reset, profile, account deletion.
- Liked songs, playlists, history and star ratings **sync to your account**
  (Postgres via `DATABASE_URL`, SQLite fallback); guest library stays in
  localStorage and migrates into the account on first login.
- Personalised shelves from listening history, notifications, featured
  content, basic **admin console** (`ADMIN_EMAILS`).

### Lyrics
- **11-provider race** (lrc.red, BiniLyrics, BetterLyrics + Portato,
  PaxSenix, LyricsPlus, Unison, KuGou, LRCLIB, Musixmatch, Genius) plus
  LiriQo — word-synced results win, line-synced and plain fall back.
- **8 lyric styles**: Classic, Focus, Minimal, Card, Liquid, Karaoke,
  Glow, Capsule — with word-level highlighting and Hindi/Bangla
  **romanisation** toggle.

### Player
- Queue panel (user queue + context + autoplay), shuffle, repeat, radio.
- **Crossfade**, 10-band EQ with presets, **reverb, echo, chorus, 8D,
  vocal remover**, loudness normalisation, speed/pitch, silence skipping,
  sleep timer with fade-out, hearing-safety volume cap.

### Social & more
- **Listen-together rooms** — create/join by code, host controls playback,
  members sync with clock-offset correction, suggest songs to the queue.
- **Scrobbling** to Last.fm and ListenBrainz with your own keys.
- **Playlist import** from Spotify / YouTube URLs or CSV, matched to the
  catalogue.
- PWA (manifest + service worker), onboarding, dark/light theme + accents.

> [!NOTE]
> Rooms keep state in memory per server process — they work best on a
> single-instance host (Render). On serverless (Vercel) members can land
> on different instances; everything else works there with `DATABASE_URL`
> set.

---

## Architecture

```
Browser (React + Vite + TS, frontend/)
   │  /api/*  JSON
Flask (app.py)
   ├── music_api / jiosaavn / spotify / gaana / resolver   sources
   ├── lyrics.py (LiriQo) + lyrics_providers.py (11-provider race)
   ├── auth.py        email + Google OAuth, OTP, reset
   ├── library_api.py cloud sync, import, scrobble, admin
   ├── rooms.py       listen-together (polling sync)
   └── db.py          SQLAlchemy — Postgres or SQLite
```

Flask serves the built frontend from `frontend/dist`. If the dist build is
absent it falls back to the legacy vanilla UI in `templates/` + `static/`
(kept for the custom video player and comments, which are not yet ported
to React).

---

## API Reference

### Music

| Endpoint | Description |
| --- | --- |
| `GET /api/health` | Service status + version |
| `GET /api/discover?source=both` | Trending, new releases, charts |
| `GET /api/search?query=&source=` | Grouped search (songs/albums/playlists/artists) |
| `GET /api/search/songs?query=` | Song search |
| `GET /api/suggest?query=` | Search suggestions |
| `GET /api/songs/<id>` · `/api/albums/<id>` · `/api/playlists/<id>` · `/api/artists/<id>` | Entity details |
| `GET /api/recommendations/<id>` | Similar songs / radio seed |
| `GET /api/gaana/*` · `/api/spotify/*` · `/api/apple/*` · `/api/soundcloud/*` | Per-source search/details/charts/radio |
| `GET /api/lyrics?artist=&title=&duration=` | 11-provider + LiriQo lyrics race |
| `GET /api/download/<id>?quality=320kbps` | Download track |
| `GET /api/img?url=` | Cover-art proxy (known music CDNs only) |

### Accounts & library

| Endpoint | Description |
| --- | --- |
| `POST /api/auth/register` · `/login` · `/logout` | Email accounts |
| `GET /api/auth/google` · `/google/callback` | Google sign-in |
| `POST /api/auth/otp/request` · `/otp/verify` | Email code login |
| `POST /api/auth/forgot` · `/reset` · `GET /verify` | Password reset / verify |
| `GET /api/auth/me` · `PATCH /profile` · `DELETE /account` | Session/profile |
| `GET /api/library/sync` · `POST /library/migrate` | Cloud library |
| `POST/DELETE /api/library/liked` · `POST /library/history` · `POST /library/ratings` | Sync writes |
| `POST /api/library/playlists` · `PUT/DELETE /library/playlists/<id>` | Cloud playlists |
| `GET /api/library/shelves` · `/notifications` · `/featured` | Personalised + notices |
| `POST /api/import/playlist` | Spotify/YouTube/CSV import parse |
| `POST /api/scrobble` · `GET/PUT /api/settings` | Last.fm / ListenBrainz |
| `GET /api/admin/users` · `POST/DELETE /api/admin/featured` · `POST /api/admin/notify` | Admin (`ADMIN_EMAILS`) |

### Rooms

| Endpoint | Description |
| --- | --- |
| `POST /api/rooms` | Create room |
| `POST /api/rooms/<code>/join` · `/leave` | Join / leave |
| `GET /api/rooms/<code>` | Room state (poll) |
| `POST /api/rooms/<code>/control` | Host playback control |
| `POST /api/rooms/<code>/suggest` | Suggest a song |

---

## Installation

```bash
git clone https://github.com/raihan-rifat07/MusicAPI.git
cd MusicAPI

# Backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Frontend
cd frontend && npm install && npm run build && cd ..

# Run (serves React app + API on :5000)
python app.py
```

Frontend dev mode (hot reload, proxies `/api` to Flask):

```bash
python app.py            # terminal 1
cd frontend && npm run dev   # terminal 2 → http://localhost:5173
```

---

## Environment Variables

Copy `.env.example` and set what you need — everything is optional for
guest mode.

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Session signing. **Required in production.** |
| `DATABASE_URL` | Postgres (Neon/Supabase). Without it: local SQLite (ephemeral on Vercel). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google sign-in. Redirect URI: `https://YOUR-DOMAIN/api/auth/google/callback`. |
| `ADMIN_EMAILS` | Comma-separated admin emails for the admin console. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | Verify/reset/OTP email. Without SMTP, links are logged server-side. |
| `SOUNDCLOUD_CLIENT_ID` | Optional SoundCloud client override. |
| `LIRIQO_CLIENT_ID` | Optional LiriQo lyrics client id. |
| `CF_CLEARANCE_URL` etc. | Optional Cloudflare-clearance retry service. |

---

## Deployment

### Render (recommended — rooms work here)
`render.yaml` + `Dockerfile` build the React frontend and run gunicorn.
Set `SECRET_KEY`, `DATABASE_URL` and Google/SMTP vars in the dashboard.

### Vercel
`vercel.json` builds the frontend, then serves everything through the
Flask function. Set `DATABASE_URL` (SQLite is ephemeral there) and
`SECRET_KEY`. Rooms are best-effort on serverless — see the note above.

### Docker
```bash
docker build -t musicapi .
docker run -p 8000:8000 -e SECRET_KEY=... -e DATABASE_URL=... musicapi
```

---

## Desktop & Android Apps

Native shells wrap the same React frontend and talk to the deployed
backend (`VITE_API_BASE`, default
`https://musicapi-theta-inky.vercel.app`):

- **Desktop (Tauri 2)** — `apps/desktop/`: Windows, macOS and Linux.
- **Android (Capacitor)** — `apps/mobile/`: APK from the same build.

Download installers/APK from
[GitHub Releases](https://github.com/raihan-rifat07/MusicAPI/releases).

### Auto-update

- **Desktop:** checks GitHub Releases on launch (and from
  Settings → About → Check for updates). A banner shows the new
  version and changelog; "Update now" downloads the signed update,
  installs it and restarts the app.
- **Android:** checks the latest GitHub release on launch; the banner
  opens the new APK download. (OTA web-bundle updates via Capgo are a
  documented option in `docs/RELEASE.md`.)
- **Force update:** if the installed version falls below `minVersion`
  in [`version.json`](version.json), the app blocks with an update
  prompt until updated.

### Releasing (maintainer)

```bash
node scripts/bump-version.mjs minor   # updates every version field
git commit -am "release: vX.Y.Z" && git tag vX.Y.Z && git push --tags
```

The tag triggers `.github/workflows/release.yml`, which builds all
desktop platforms + the Android APK and publishes the GitHub Release
with signed updater artifacts. Required/optional secrets
(`TAURI_SIGNING_PRIVATE_KEY`, Android keystore) and signing notes:
see [`docs/RELEASE.md`](docs/RELEASE.md).

---

## Project Structure

```
MusicAPI/
├── app.py                  Flask app + music routes
├── auth.py                 accounts (email/Google/OTP/reset)
├── library_api.py          cloud sync, import, scrobble, admin
├── rooms.py                listen-together rooms
├── db.py                   SQLAlchemy models
├── lyrics.py               LiriQo client
├── lyrics_providers.py     11-provider lyrics race
├── music_api.py jiosaavn.py spotify.py gaana.py resolver.py video.py
├── frontend/               React + Vite + TypeScript
│   └── src/
│       ├── pages/          Home, Explore, Search, Library, Detail
│       ├── features/       player, lyrics, auth, rooms, settings, admin
│       ├── components/     Icon, track cards/rows
│       ├── lib/            store, types, format, romanize
│       ├── services/       API client
│       └── styles/         legacy sheets + app.css (same look)
├── templates/ static/      legacy vanilla UI fallback + logo/icons/OG
├── apps/desktop/           Tauri 2 desktop app (auto-update)
├── apps/mobile/            Capacitor Android app
├── docs/screenshots/  docs/RELEASE.md
├── version.json            app version + minVersion (force update)
├── tests/
├── Dockerfile  render.yaml  vercel.json
└── README.md
```

---

## License

AGPL-3.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE). The Sargam
feature merge (logo, accounts, rooms, FX, lyrics race/styles) is derived
from Sargam (GPL-3.0, same author); the combined work remains AGPL-3.0.

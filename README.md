<!-- ==================== HEADER ==================== -->

<p align="center">
  <img src="static/logo.svg" alt="MusicAPI Logo" width="110">
</p>

<h1 align="center">MusicAPI</h1>

<p align="center">
  <strong>The music experience, reimagined.</strong>
</p>

<p align="center">
  A YesPlayMusic-style web player with a LastWave-style mobile shell — discover, stream, organize, and experience music through a beautifully crafted interface.
  <br>
  Flask backend, JioSaavn + Spotify + Gaana music, Apple Music live radio &amp; charts, SoundCloud + Apple link resolver, LiriQo synced lyrics, custom video player, vanilla JavaScript — no account, no API key.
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
  <img src="https://img.shields.io/badge/Version-3.6.0-8B7CFF?style=for-the-badge" alt="Version 3.6.0" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/Flask-2.x-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask" />
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="Vanilla JavaScript" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/License-AGPL--3.0-22C55E?style=for-the-badge" alt="AGPL-3.0 License" />
  <img src="https://img.shields.io/badge/Status-Active-22C55E?style=for-the-badge" alt="Status: Active" />
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#deployment">Deployment</a>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Version History](#version-history)
- [Current Limitations](#current-limitations)
- [Privacy & Data](#privacy--data)
- [Disclaimer](#disclaimer)
- [Credits](#credits)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**MusicAPI** is a modern browser-based music platform designed around a YesPlayMusic-style interface, rebuilt in v3.2.1 to follow the YesPlayMusic 3.0 screenshots and refined in v3.2.2: a 72px icon rail, a greeting-led Home with music shelves, a single gooey search bar with scope tabs, a Library with a record shelf and month-grouped rows, a floating segmented player bar, a Now Playing screen with top pill tabs (Lyrics, Up Next, Similar, Comments — comments are stored locally in this browser), big synced lyrics, and a cover-color background with an animated WebGL field, plus YPM-style artist pages with a Latest Release card and Top Tracks.

On mobile (≤900px) the rail is replaced by an iOS-style floating glass header and an AnimatedBottomBar-style floating bottom navigation pill with a gliding liquid hill and droplet animation. In v3.3.0 the mobile shell was rebuilt LastWave-style: obsidian dark surfaces, opt-in Liquid Glass dock / header / mini-player, cover-derived dynamic accent, 6 preset palettes + Mono + Custom, AMOLED pure-black mode, and the LastWave Signature lime/teal theme. The desktop UI is unchanged.

It combines a feature-rich music player, a comprehensive discovery interface, synchronized lyrics, dynamic visualizations, and a locally managed music library into a single web application.

The application uses a Flask-powered backend to talk to three music sources — JioSaavn, Spotify, and Gaana — and retrieve music metadata, artwork, streaming information, and recommendations. Search can run against one source or all three at once (`?source=jiosaavn|spotify|gaana|both`). Lyrics come from LiriQo first, with LRCLib as fallback. A custom video player (no YouTube embed) plays YouTube videos by title+artist lookup with its own controls. A link resolver (`GET /api/resolve?url=`) turns one Apple Music, SoundCloud or Spotify link into a playable result for MusifyBot, and Apple Music live radio (6 stations, free via TuneIn), charts and genre browse come from the free iTunes RSS/Search APIs.

Rather than focusing only on basic playback, MusicAPI aims to deliver a complete listening environment with a desktop-inspired interface and browser-native audio capabilities.

### Project Philosophy

| Principle | What it means here |
|---|---|
| **Immersive** | A visually rich interface designed around album artwork, motion, and depth |
| **Functional** | Search, discovery, playback, lyrics, playlists, and library management in one application |
| **Personal** | Favorites, listening history, playlists, and preferences stored locally |
| **Interactive** | Real-time visualizers, animated controls, and synchronized playback experiences |
| **Accessible** | A browser-based experience without requiring a dedicated desktop application |

---

## Screenshots

Real screenshots of the running application (v3.2.2).

Live demo: https://musicapi-raihanrifat007.vercel.app (live, verified 2026-12-09 — `/api/health` 200). The Render host `musicapiii.onrender.com` currently returns 404 — self-host with the steps below, or deploy with the included `render.yaml`.

### Desktop

<p align="center">
  <img src="docs/screenshots/Home.png" alt="Home — greeting, mood chips, music shelves" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/Search.png" alt="Search — gooey search bar with scope tabs" width="48%" />
  <img src="docs/screenshots/NowPlaying.png" alt="Now Playing — cover-color background, synced lyrics" width="48%" />
</p>

<p align="center">
  <img src="docs/screenshots/Library.png" alt="Library — record shelf and month-grouped rows" width="100%" />
</p>

### Mobile (≤900px)

<p align="center">
  <img src="docs/screenshots/Mobile-Home.png" alt="Mobile Home — glass header and floating dock" width="24%" />
  <img src="docs/screenshots/Mobile-NowPlaying.png" alt="Mobile Now Playing — LastWave-style player" width="24%" />
</p>

---

## Features

### Search & Discovery

| Feature | Details |
|---|---|
| Unified search | One gooey search bar; scope tabs All / Songs / Albums / Artists / Playlists with real result counts |
| Autocomplete | Live suggestions in a popover; `Ctrl+K` to focus search |
| Animated search splash | Glass query chip, fanned 3D album-card deck, continuous shuffling, shimmer status, rotating music facts, flash sweep on real artwork; minimum 2.8s display |
| Home discovery | Time-of-day greeting, mood chips (All, Energize, Relax, Workout, Commute, Focus), Recently Played, Trending, New Releases, Featured Albums, Featured Playlists, Top Artists |
| Detail pages | Albums, artists (Latest Release card, Top Tracks, Albums tab) and playlists in a two-column layout with cover-color backgrounds |

### Playback

| Feature | Details |
|---|---|
| Streaming | JioSaavn AAC streams up to 320kbps (selectable quality), Spotify 30s previews (optional full audio via YouTube matching), Gaana HLS streams at 128kbps, Apple Music Radio live HLS (6 stations, free via TuneIn), SoundCloud HLS via the resolver |
| Link resolver | `GET /api/resolve?url=` — one Apple Music / SoundCloud / Spotify track, album, playlist or artist link → unified JSON with `audio_kind` (preview/full) and a playable URL; Apple = 30s preview only, SoundCloud = full HLS, Spotify = 30s preview (full audio via the spotDL endpoint) |

### Apple Music Radio, Charts & Browse

| Feature | Details |
|---|---|
| Live radio | 6 stations — Apple Music 1, Hits, Country, Música Uno, Club, Chill — free live HLS streams via TuneIn (no sign-in, no subscription); each play resolves a fresh signed HLS URL, nothing is cached or hardcoded |
| Charts | Top Songs / Albums / Music Videos from the free iTunes RSS feed, by country (US, IN, …); the BD storefront feed is empty, shown as an empty state |
| Browse | Live genre list (40+ genres) → top songs and albums per genre; curated Apple playlists are not available (they need a paid MusicKit token) |
| Search | Apple search grouped into songs, albums, artists and top result, all with 30s previews |
| Controls | Play/pause, prev/next, seek, volume, mute, shuffle, repeat all, repeat one |
| Segmented player bar | Floating segments (Now Playing, progress with lyric line on hover, shuffle, transport, repeat, volume, queue) |
| Three-tier queue | Yours → Context → Autoplay / Infinite Radio, so sessions continue past manual picks |
| Recommendations | `/api/recommendations/<id>` powers Infinite Radio, with artist fallback for tracks without mood keywords |

### Now Playing

| Feature | Details |
|---|---|
| Dynamic background | Gradient from the playing cover's dominant color + animated WebGL field (`static/js/now-playing-bg.js`), animating only while Now Playing is open |
| Top pill tabs | Lyrics (default), Up Next, Similar, Comments |
| Lyrics | Borderless synchronized lyrics, auto-scroll, depth-of-field blur, highlighted current line, instrumental markers, tap-to-seek |
| Artwork | 3D tilt interaction with sheen and depth |
| Mobile (v3.3.0) | Cover gestures (swipe next/prev, double-tap to like, double-tap sides to seek ±5s), play pill with label, 3-segment Shuffle / Audio / Repeat utility row, quality badge with honest signal-path dialog, queue drag reorder + swipe-to-remove with 3s undo, lyrics anchored at 18% with font scale |

### Audio & DSP

| Feature | Details |
|---|---|
| Visualizers | 5 modes — Classic, Bars, Particles, Starfield, Scope — via Web Audio `AnalyserNode` |
| Equalizer | 10-band Web Audio EQ (31Hz–16kHz) with 8 built-in presets |
| Mobile audio (v3.3.0) | Sleep timer with countdown pill, crossfade (1–12s), skip silence, tempo & pitch (0.50–1.50×), in-browser loudness leveling (approximate — not true ReplayGain/LUFS metering); all off by default |

### Library & Personalization

| Feature | Details |
|---|---|
| Library sections | Recently Added (compact rows grouped by month), Artists (circular bubbles), Albums (record shelf — covers like spines, slight alternating tilt), Songs, Favorites, Local Media, Radio, Playlists, History |
| Album browsing | 3D Cover Flow with perspective, rotation, prev/next, grid view |
| Playlists | Create, delete, import (playlist links and IDs), add tracks, drag to reorder (v3.3.0) |
| Favorites | Metadata stored alongside IDs and re-indexed at startup, so favorites survive cold reloads (fixed v3.2.4) |
| 2026 Replay | Listening statistics and Replay-oriented summaries |
| Quick Picks (v3.3.0) | Picks from local listening history; listening-stats section (plays, time listened, top tracks & artists) |
| Local media | Play audio files from the device file picker; files stay on the device, never uploaded |
| Comments | Now Playing Comments tab backed by localStorage (like + reply); a song with no comments shows an empty state — no fake comments are ever shown |
| Offline (v3.3.0) | Cache tracks in IndexedDB and play offline, offline banner, per-playlist caching (500 MB cap, oldest-first eviction); no service worker yet, so the app shell itself is not available offline |

### Downloads & Sharing

| Feature | Details |
|---|---|
| Download | MP3 download buttons in the player bar and Now Playing, plus right-click download; `quality` parameter |
| Share | Shareable track URLs via `?track=<id>` |
| Lyrics export (v3.3.0) | Share current lines as a quote card (canvas PNG or Web Share); download a real `.lrc` sidecar (button stays hidden when lyrics are unsynced — no fake timestamps) |

---

## Architecture

```mermaid
flowchart TD
    Browser["User Browser"] --> Flask["Flask App\napp.py"]
    Flask --> Routes["Routes: discover / search /\nsongs / albums / playlists /\nartists / recommendations /\nlyrics / download / health"]
    Routes --> MusicAPI["music_api.py\npayload parsing,\nmood detection, recommendations"]
    Routes --> JioSaavn["jiosaavn.py\nJioSaavn client"]
    JioSaavn --> DES["DES-ECB decryption\n(key 38346591)\ndownload-link + image-link builders"]
    JioSaavn --> Upstream["JioSaavn\n(metadata + AAC streams)"]
    Routes --> Spotify["spotify.py\nSpotify client\n(spotifyscraper + embed fallback)"]
    Spotify --> SpotifyUp["Spotify\n(metadata + 30s previews)"]
    Routes --> Gaana["gaana.py\nGaana client\n(preloaded-state + AES decrypt)"]
    Gaana --> GaanaUp["Gaana\n(metadata + HLS streams)"]
    Routes --> Lyrics["lyrics.py\nLiriQo first,\nLRCLib fallback"]
    Routes --> Video["video.py\nyt-dlp direct streams\n(no embed)"]
    Video --> YT["YouTube\n(direct video+audio streams)"]
    Routes --> Resolver["resolver.py\nApple / SoundCloud /\nSpotify link-resolve\n+ Apple radio, charts, browse"]
    Resolver --> iTunes["iTunes Search + RSS\n(metadata, 30s previews,\ncharts, genres)"]
    Resolver --> TuneIn["TuneIn OPML\n(Apple Radio live HLS)"]
    Resolver --> SC["SoundCloud api-v2\n(metadata + HLS streams)"]
    Routes --> LRCLib["LRCLib\nlyrics search (fallback)"]
    Flask --> Static["Static UI\ntemplates/index.html +\nstatic/js + static/css"]
    Static --> LocalStore["Browser localStorage\nfavorites / playlists / history /\ncomments / preferences"]
    Static --> IndexedDB["IndexedDB\n(v3.3.0 offline track cache)"]
```

### Backend Responsibilities

- Serve the web application.
- Process music search requests.
- Retrieve music metadata.
- Retrieve album and artist details.
- Resolve streaming information.
- Generate recommendation responses.
- Retrieve lyrics.
- Handle download requests.
- Provide application health information.

### Frontend Responsibilities

- Render application interface.
- Manage navigation and application views.
- Display music discovery sections.
- Control playback.
- Maintain the playback queue.
- Synchronize lyrics.
- Render audio visualizations.
- Manage browser-local collections.
- Handle local media playback.

### How the JioSaavn backend works

`jiosaavn.py` talks to JioSaavn's internal web API (`web6dot0` context) with plain HTTP requests — no API key, no login. Encrypted media URLs are decrypted in-process with a hand-rolled DES-ECB implementation (key `38346591`) in `create_download_links`, and image URLs are rebuilt at multiple resolutions by `create_image_links`. `music_api.py` parses the raw payloads into the app's song/album/playlist/artist shapes, detects mood from track and album names for recommendations, and falls back to the seed artist when a track has no mood keywords.

### How the Spotify, Gaana, lyrics and video backends work

- **Spotify** (`spotify.py`, no API key, no login): search/metadata via `spotifyscraper`, with the public Spotify embed page (`__NEXT_DATA__`) as fallback. Tracks play as 30s previews (`p.scdn.co/mp3-preview/`); there is no full-track Spotify stream (DRM), so optional full audio is YouTube-matched via spotDL and labelled as such (`SPOTIFY_FULL_AUDIO=0` disables it).
- **Gaana** (`gaana.py`, no API key, no login): a port of shnwazdev/GaanaAPI (MIT, original by Sumanjay). Gaana pages are read from the `<script id="preloaded-state">` element and stream links are AES-decrypted to HLS (`.m3u8`, 128kbps, signed, ~4h expiry), played with vendored hls.js. Gaana's `preview_url` is a generic clip shared by every track, so it is never exposed as a per-track preview.
- **Lyrics** (`lyrics.py`): LiriQo first — its hosted API (`api.liriqo-alfarrizi.my.id/v1`) across 10 providers, with word/line/plain timing — then LRCLib as fallback when LiriQo misses or fails. Every LiriQo request sends `User-Agent: MusicAPI/<version>` and a stable `X-Client-ID` (`LIRIQO_CLIENT_ID`, default `musicapi-render-1`).
- **Video** (`video.py`): the custom player is video playback only — not a YouTube Music source. yt-dlp resolves a YouTube video by title+artist and returns direct stream URLs; YouTube serves no combined video+audio format for these videos, so the player syncs a video-only mp4 with an audio-only m4a (itag 140) in its own `<video>` element with Beeg-style custom controls. No YouTube embed, no YouTube branding.
- **Link resolver** (`resolver.py`, `GET /api/resolve?url=` — for MusifyBot): resolves one Apple Music / SoundCloud / Spotify track, album, playlist or artist link into a unified MusicAPI response (`source`, `type`, `title`, `artist`, `tracks`, `audio_kind`, `play_url`, `preview_url`). Apple Music uses the free iTunes Search API (no key): 30s previews only — full Apple audio needs a MusicKit developer token + subscription, and Apple playlists are not in the iTunes API at all (resolving one returns 501). SoundCloud uses the public api-v2 (the website's own API): full audio via encrypted-HLS transcodings, `play_url` is our `/api/soundcloud/stream/<id>` which 302s to a fresh signed m3u8; the `client_id` is re-discovered live from a public SoundCloud page's `__sc_hydration` (the id SoundCloud serves to every anonymous visitor — never hardcoded, never logged; `SOUNDCLOUD_CLIENT_ID` overrides it with your own app id). Spotify links reuse `spotify.py` (30s preview; full audio via the existing spotDL endpoint). The resolver adds no yt-dlp / YouTube anywhere.
- **Apple Music radio, charts & browse** (`resolver.py`, `GET /api/apple/radio`, `/api/apple/charts`, `/api/apple/browse`): 6 live radio stations (Apple Music 1, Hits, Country, Música Uno, Club, Chill) stream free via TuneIn's public OPML — each play resolves a fresh signed HLS URL from `opml.radiotime.com` (no sign-in, no subscription, nothing cached). Charts come from the free iTunes RSS feed (top songs/albums/videos by country; songs get 30s previews via batched iTunes lookup). Browse lists the live genre catalogue and top songs/albums per genre. Full on-demand Apple audio, curated playlists, Listen Now and Library need a MusicKit token + subscription and are not available here — nothing is faked.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend programming language |
| Flask | Web application and API framework |
| JavaScript (vanilla) | Frontend application logic |
| HTML5 | Application structure |
| CSS3 | Styling and visual effects |
| JioSaavn | Music metadata and streaming source (AAC up to 320kbps) |
| Spotify | Music metadata and 30s previews; optional full audio via YouTube matching |
| Gaana | Music metadata and HLS audio streams (128kbps) |
| Apple Music Radio | 6 live stations, free HLS via TuneIn (no sign-in) |
| Apple Music (iTunes) | Charts, browse and search via the free iTunes RSS + Search APIs; 30s previews only |
| SoundCloud | Link-resolve + search via public api-v2; full audio via encrypted-HLS transcodings |
| LiriQo | Synced lyrics, first source (10 providers, word/line/plain timing) |
| LRCLib | Lyrics retrieval (fallback when LiriQo misses) |
| yt-dlp | Direct video/audio stream URLs for the custom video player |
| Web Audio API | Audio processing and visualization |
| Canvas / WebGL | Visual effects and rendering |
| localStorage / IndexedDB | Browser-side persistence |
| Docker | Containerized deployment |
| Gunicorn | Production WSGI server |

---

## Project Structure

```text
MusicAPI/
├── app.py               # Flask app: routes + lyrics + download handlers
├── jiosaavn.py          # JioSaavn client (DES-ECB link decryption, payload builders)
├── spotify.py           # Spotify client (spotifyscraper + embed fallback, 30s previews)
├── gaana.py             # Gaana client (preloaded-state + AES-decrypted HLS streams)
├── resolver.py          # Apple / SoundCloud / Spotify link resolver + Apple radio, charts, browse
├── lyrics.py            # LiriQo lyrics first, LRCLib fallback
├── video.py             # yt-dlp direct video/audio streams for the custom video player
├── music_api.py         # Search, discover, recommendations, payload parsing
├── stats_logger.py      # Request stats logging
├── api/
│   └── index.py         # Vercel serverless adapter
├── scripts/
│   ├── apple_ui_check.py  # Playwright check for the Apple Radio/Charts/Browse UI
│   └── minify.js        # Build-time JS/CSS minification (npm run minify)
├── requirements.txt
├── render.yaml
├── Dockerfile
├── templates/
│   └── index.html
├── static/
│   ├── css/
│   │   ├── styles.css
│   │   ├── fidelity.css
│   │   ├── gooey-search-tabs.css
│   │   ├── toast.css
│   │   ├── artist.css
│   │   ├── comments.css
│   │   ├── coverflow.css
│   │   ├── details.css
│   │   ├── mobile.css
│   │   ├── now-playing.css
│   │   ├── search.css
│   │   ├── settings.css
│   │   ├── spacing.css
│   │   ├── mobile-audio.css
│   │   ├── mobile-lastwave.css
│   │   ├── mobile-lyrics.css
│   │   ├── mobile-offline.css
│   │   └── mobile-player.css
│   ├── js/
│   │   ├── app.js
│   │   ├── comments.js
│   │   ├── gooey-search-tabs.js
│   │   ├── toast.js
│   │   ├── now-playing-bg.js
│   │   ├── np-dither.js
│   │   ├── mobile-audio.js
│   │   ├── mobile-library.js
│   │   ├── mobile-lyrics.js
│   │   ├── mobile-offline.js
│   │   ├── mobile-player.js
│   │   └── mobile-theme.js
│   └── vendor/
│       └── hls.min.js   # hls.js 1.7.4 (Gaana + Apple Radio HLS playback)
│   └── logo.svg
├── docs/
│   └── screenshots/
├── tests/
│   ├── test_api.py
│   ├── test_apple.py
│   ├── test_gaana.py
│   ├── test_liriqo.py
│   ├── test_resolver.py
│   ├── test_spotify.py
│   └── test_video.py
├── vercel.json
├── render.yaml
├── Dockerfile
└── README.md
```

---

## Installation

<details>
<summary><strong>Prerequisites</strong></summary>

- Python 3.10 or newer.
- pip package manager.
- Git.
- A modern web browser.
- An active internet connection.

</details>

### 1. Clone the Repository

```bash
git clone https://github.com/raihan-rifat07/MusicAPI.git
cd MusicAPI
```

### 2. Create a Virtual Environment

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

**Linux / macOS**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Upgrade pip

```bash
python -m pip install --upgrade pip
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Run the Application

```bash
python app.py
```

### 6. Open MusicAPI

Navigate to:

```text
http://127.0.0.1:5000
```

---

## Configuration

MusicAPI is designed to run without requiring user-provided API credentials.

### External Services

| Service | Purpose |
|---|---|
| JioSaavn | Music metadata and audio streams |
| Spotify | Music metadata, 30s previews (full audio via YouTube matching) |
| Gaana | Music metadata and HLS audio streams (port of shnwazdev/GaanaAPI, MIT, original by Sumanjay) |
| Apple Music (iTunes Search API) | Link-resolve + search; track/album/artist metadata, 30s previews only — no full audio without a MusicKit token; playlists unsupported |
| Apple Music Radio (TuneIn) | 6 live stations, free HLS via TuneIn's public OPML (fresh signed URL per play) |
| Apple Music Charts (iTunes RSS) | Top songs/albums/videos by country; BD storefront feed is empty |
| SoundCloud (public api-v2) | Link-resolve + search; track/set/user metadata, full audio via encrypted-HLS transcodings (client_id discovered live from a public page) |
| LiriQo | Synced lyrics, first source (10 providers, word/line/plain timing) — https://github.com/AlFarrizi-Studio/LiriQo |
| LRCLib | Plain and synchronized lyrics (fallback when LiriQo misses) |
| HolyArrs | Now Playing pixel-dither animation (pointer-lit film/music/play symbols + click rings) — values measured from the live hero effect at holyarrs.com/hero-effects.js and HolyArrs/app/frontend/src/lib/accounts/pixel-trail.ts; fresh implementation in `static/js/np-dither.js`, no code copied (HolyArrs is AGPL-3.0; MusicAPI is AGPL-3.0) |

### Environment Variables

No environment variables are required by the documented default configuration.

| Variable | Default | Purpose |
|---|---|---|
| `LIRIQO_CLIENT_ID` | `musicapi-render-1` | Stable client id sent as the `X-Client-ID` header on every LiriQo lyrics request (LiriQo ToS §4, mandatory from 7 Jan 2027). Set it to your own fixed id if you self-host and want a distinct identity — keep it stable, never rotate it per request. Every request also sends `User-Agent: MusicAPI/<version>`. |
| `SPOTIFY_FULL_AUDIO` | `1` | `0` disables the spotDL full-audio resolver for Spotify previews. |
| `SOUNDCLOUD_CLIENT_ID` | *(discovered live)* | Optional SoundCloud app client id. Default: the resolver re-discovers the public web client_id from a SoundCloud page on first use (cached 30 min, refreshed on 401/403). Set this only if you have your own SoundCloud app credentials. |
| `CF_CLEARANCE_URL` | *(unset = OFF)* | Optional self-hosted Cloudflare clearance service (e.g. `http://localhost:3000`). When set, Gaana/SoundCloud page fetches that return 403/503 retry once with a minted WAF session (cookie + headers), reused per origin for `CF_CLEARANCE_TTL_MS`. When unset, every fetch behaves exactly as before. The service speaks `POST /cf-clearance-scraper` — AyGemuy/cftoken-api (MIT) or 0xsongsu/cf-clearance-scraper (see its LICENSE); no solver code ships with MusicAPI. See `.env.example`. |
| `CF_CLEARANCE_AUTH_TOKEN` | *(unset)* | Sent as `authToken` to the clearance service when it requires one. |
| `CF_CLEARANCE_TIMEOUT_MS` | `45000` | Request timeout to the clearance service. |
| `CF_CLEARANCE_TTL_MS` | `900000` | How long a minted WAF session is reused per origin (15 min). |

For production deployment, configure the host and port according to the hosting provider.

---

## API Reference

All endpoints are exposed through the Flask backend. Responses are JSON. Errors are JSON too — `{"error": "..."}` for app errors (e.g. missing lyrics params → `400`, lyrics not found → `404`, backend failure → `500`).

### Endpoint Table

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application health check — `{"ok": true, "app": "MusicAPI", "version": "3.6.0"}` |
| GET | `/api/discover` | Discovery content: trending, new releases, albums, playlists, top artists |
| GET | `/api/search?query=` | Unified search — songs, albums, artists, playlists, top results |
| GET | `/api/search/songs?query=&limit=` | Song search |
| GET | `/api/suggest?query=` | Search autocomplete suggestions |
| GET | `/api/songs/<id>` | Song details |
| GET | `/api/albums/<id>` | Album details + tracks |
| GET | `/api/playlists/<id>` | Playlist details + tracks |
| GET | `/api/artists/<id>` | Artist details, bio, top tracks, albums |
| GET | `/api/recommendations/<id>` | Similar tracks for a seed track (Infinite Radio) |
| GET | `/api/lyrics?artist=&title=` | Plain + synchronized lyrics — LiriQo first (provider + word timing), LRCLib fallback |
| GET | `/api/video/resolve?title=&artist=` | Custom video player: YouTube video's direct video-only + audio-only stream URLs (yt-dlp, no embed) |
| GET | `/api/video/stream?id=&kind=&quality=` | Fresh 302 redirect to a direct stream URL for a known video id |
| GET | `/api/download/<id>?quality=` | MP3 download response for a track |
| GET | `/api/resolve?url=` | Link resolver: one Apple Music / SoundCloud / Spotify track, album, playlist or artist link → unified JSON (`source`, `type`, `title`, `artist`, `tracks`, `audio_kind`, `play_url`, `preview_url`); 400 bad URL, 404 not found, 501 Apple playlist, 502 upstream unreachable |
| GET | `/api/apple/search?query=` | Apple Music search (iTunes Search API, preview-only tracks; grouped songs/albums/artists) |
| GET | `/api/apple/radio` | Apple Music live radio stations (6, metadata only) |
| GET | `/api/apple/radio/<id>` | One radio station + now-playing |
| GET | `/api/apple/radio/<id>/stream` | Fresh 302 to the signed HLS URL for a radio station |
| GET | `/api/apple/charts?kind=songs\|albums\|videos&country=us&limit=10` | Apple Top Songs/Albums/Videos from the iTunes RSS feed |
| GET | `/api/apple/browse` | Apple browse: live genre list + US top songs/albums |
| GET | `/api/apple/browse/genre/<id>` | Top songs + albums for one genre |
| GET | `/api/apple/track/<id>` | Apple Music track details (`am:<trackId>`) |
| GET | `/api/apple/album/<id>` | Apple Music album tracks (`am:<collectionId>`) |
| GET | `/api/apple/artist/<id>` | Apple Music artist + top tracks (`am:<artistId>`) |
| GET | `/api/soundcloud/search?query=` | SoundCloud search (public api-v2) |
| GET | `/api/soundcloud/track/<id>` | SoundCloud track details (`sc:<id>`) |
| GET | `/api/soundcloud/playlist/<id>` | SoundCloud set (playlist) tracks (`sc:<id>`) |
| GET | `/api/soundcloud/artist/<id>` | SoundCloud user + top tracks (`sc:<id>`) |
| GET | `/api/soundcloud/stream/<id>` | Fresh 302 to the signed HLS (.m3u8) URL for a SoundCloud track; 404 when unavailable |

### Examples

Search for a song:

```bash
curl "http://127.0.0.1:5000/api/search?query=Arijit%20Singh"
```

```json
{
  "topQuery": { "results": [] },
  "songs": { "results": [ { "id": "...", "title": "...", "primaryArtists": "...", "image": "...", "duration": 0 } ] },
  "albums": { "results": [] },
  "artists": { "results": [] },
  "playlists": { "results": [] }
}
```

Search for songs only:

```bash
curl "http://127.0.0.1:5000/api/search/songs?query=Tum%20Hi%20Ho&limit=10"
```

Retrieve song details:

```bash
curl "http://127.0.0.1:5000/api/songs/SONG_ID"
```

Retrieve recommendations:

```bash
curl "http://127.0.0.1:5000/api/recommendations/SONG_ID"
```

Retrieve lyrics:

```bash
curl "http://127.0.0.1:5000/api/lyrics?artist=Arijit%20Singh&title=Tum%20Hi%20Ho"
```

```json
{
  "success": true,
  "synced": [ { "t": 12.34, "text": "..." } ],
  "plain": "..."
}
```

Check application health:

```bash
curl "http://127.0.0.1:5000/api/health"
```

```json
{ "ok": true, "app": "MusicAPI", "version": "3.6.0" }
```

### Status Codes

| Code | Meaning |
|---|---|
| `200` | Success |
| `400` | Missing required parameters (e.g. `/api/lyrics` without `artist`/`title`) |
| `404` | Lyrics not found, or unknown resource |
| `500` | Upstream (JioSaavn / Spotify / Gaana / Apple / SoundCloud / LiriQo / LRCLib) or backend failure |

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Space` | Play / Pause |
| `Ctrl + K` | Open search |
| `←` | Seek backward |
| `→` | Seek forward |
| `↑` | Increase volume |
| `↓` | Decrease volume |
| `M` | Toggle mute |
| `L` | Toggle lyrics |
| `N` | Next track |
| `Esc` | Close active overlay |
| `Alt + ←` | Navigate backward |
| `Alt + →` | Navigate forward |

---

## Deployment

### Render Deployment

The project includes a `render.yaml` configuration for Docker-based deployment.

**Deployment steps**

1. Push your project to GitHub.
2. Sign in to Render.
3. Create a new deployment using your repository.
4. Configure the service to use the repository's deployment configuration.
5. Wait for the Docker build to complete.
6. Open the generated application URL.

### Production Command

The documented production server command is:

```bash
gunicorn app:app --bind 0.0.0.0:$PORT
```

### Health Check

Configure the deployment health-check path as:

```text
/api/health
```

### Deployment Notes

- Ensure all dependencies are listed in `requirements.txt`.
- Verify the Docker configuration before deploying.
- Confirm that the application binds to the hosting provider's assigned port.
- External music and lyrics services must be reachable from the deployed environment.

---

## Troubleshooting

### Application Does Not Start

Verify Python:

```bash
python --version
```

Upgrade pip and reinstall dependencies:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Music Search Returns No Results

- Check your internet connection.
- Verify that the music source is reachable.
- Inspect the Flask terminal output.
- Try a different search query.

### Playback Does Not Start

- Verify that the selected track has a valid stream.
- Check browser console errors.
- Confirm that the audio source is reachable.
- Try another available quality.

### Lyrics Are Not Available

Not every track has synchronized lyrics. Try another track or verify that the artist and title information are correct.

### Recommendations Are Empty

Recommendations depend on the availability of seed-track information and matching music data. Try a different seed track.

### Deployment Health Check Fails

- Confirm that the Flask application starts successfully.
- Verify the configured port.
- Check the `/api/health` endpoint.
- Inspect the deployment logs.

---

## Version History

### v3.6.0 — Apple Music Radio/Charts/Browse, Link Resolver & Cleanup

- **Link resolver** (`resolver.py`, `GET /api/resolve?url=` — for MusifyBot): one Apple Music / SoundCloud / Spotify track, album, playlist or artist link → unified JSON. Apple = 30s preview only (free iTunes Search API; full audio needs a MusicKit token + subscription; playlists return 501). SoundCloud = full audio via public api-v2 encrypted-HLS (`/api/soundcloud/stream/<id>` 302s to a fresh signed m3u8). Spotify = 30s preview (full audio via the existing spotDL endpoint). Tests: 22/22.
- **Apple Music radio, charts & browse** (`resolver.py`, `GET /api/apple/radio`, `/api/apple/charts`, `/api/apple/browse`): 6 live radio stations free via TuneIn (fresh signed HLS per play, no sign-in), Top Songs/Albums/Videos from the free iTunes RSS feed (US/IN; BD feed is empty), live genre list + per-genre top songs/albums, grouped Apple search. UI: Explore gets "Apple Music Radio — Live", "Apple Top Songs — US" and "Browse Apple Music by Genre". Tests: 15/15; Playwright 1920+390, 0 JS errors. Full on-demand Apple audio, curated playlists, Listen Now and Library still need a MusicKit token + subscription — not faked.
- **Cleanup**: all code comments stripped and credits consolidated into this README (see [Credits](#credits)); the only `.md` file in the repo is this README; no unused files remain. MusicAPI is now **AGPL-3.0** (was MIT) — see [License](#license).
- Tests: resolver + Apple 37/37 pass; full suite 75 pass / 11 fail (same 11 fail on a clean checkout — pre-existing VM egress issues in the video tests, not a regression).

### v3.5.0 — Gaana, LiriQo Lyrics, Custom Video Player & HolyArrs Dither

- Third music source: **Gaana** (`gaana.py`, port of shnwazdev/GaanaAPI, MIT) — search, song/album/playlist/artist, and real AES-decrypted HLS streams at 128kbps. The source switcher is now JioSaavn / Spotify / Gaana / Both, and "Both" merges all three sources.
- **Spotify** (`spotify.py`): search/metadata via spotifyscraper with the public embed page as fallback; tracks play as 30s previews, with optional full audio via YouTube matching. Fixed the embed fallback (artists-list parsing, shell-page detection + one retry) — an earlier "track detail 404" turned out to be a wrong probe (an album id used as a track id).
- **Lyrics** (`lyrics.py`): LiriQo is now the first lyrics source (10 providers, word/line/plain timing, provider attribution), with LRCLib as fallback. Every LiriQo request sends `User-Agent: MusicAPI/<version>` and a stable `X-Client-ID` (`LIRIQO_CLIENT_ID`, default `musicapi-render-1`).
- **Custom video player** (`video.py`): Audio/Video toggle in Now Playing; the player uses yt-dlp direct stream URLs in its own `<video>` element with Beeg-style custom controls — no YouTube embed, no YouTube branding. YouTube serves no combined video+audio format here, so a video-only mp4 and an audio-only m4a are played in sync.
- **HolyArrs header animation** (`static/js/np-dither.js`): a pixel-dither layer in Now Playing, built fresh from values measured from the live HolyArrs hero effect (pointer-lit film/music/play symbols + click rings); the existing wave background stays underneath, its opacity raised from 0.22 to 0.65.
- Floating sidebar: verified it was already floating (12px gap, 20px radius) — no change needed.
- No YouTube Music source was added: there is no ytmusicapi integration, no `/api/ytmusic/*` route, and no YouTube Music switcher option.
- Tests: 49/49 OK (live).

### v3.3.0 — LastWave-Style Mobile UI & Audio Features

- Mobile UI rebuilt in the style of LastWave-Native (fresh code, no upstream code copied — LastWave is a GPL-3.0 Kotlin app, this stays MIT): obsidian dark surfaces, opt-in Liquid Glass dock / header / mini-player, cover-derived dynamic accent, 6 preset palettes (Crimson, Violet, Ocean, Sage, Amber, Rose) + Mono + Custom, AMOLED pure-black mode, and the LastWave Signature lime/teal theme. The desktop UI is unchanged.
- Mobile Now Playing rebuilt LastWave-style: cover gestures (swipe for next/prev, double-tap to like, double-tap the sides to seek ±5s), play pill with label, a 3-segment Shuffle / Audio / Repeat utility row, a quality badge with an honest signal-path dialog, queue drag reorder and swipe-to-remove with 3s undo, and lyrics anchored at 18% with tap-to-seek and font scale.
- New audio features on mobile (all off by default): sleep timer with a countdown pill, crossfade (1–12s), skip silence, tempo & pitch (0.50–1.50×), and in-browser loudness leveling (approximate — not true ReplayGain/LUFS metering).
- Lyrics: share the current lines as a quote card (canvas PNG or Web Share) and download a real .lrc sidecar (the button stays hidden when lyrics are unsynced — no fake timestamps).
- Library: Quick Picks from local listening history, drag to reorder playlist tracks, and a listening-stats section (plays, time listened, top tracks & artists).
- Offline: cache tracks in IndexedDB and play them offline, with an offline banner and per-playlist caching (500 MB cap, oldest-first eviction). No service worker yet, so the app shell itself is not available offline.
- Honest limits: JioSaavn streams stay at 320kbps AAC and Gaana at 128kbps HLS — no Hi-Res/FLAC, no USB DAC or bit-perfect output, no Spotify or YouTube Music login, no Listen Together rooms, no Discord presence. Those need native hardware or another service's account.

### v3.2.4 — Favorites Survive Cold Reload

- Fixed Favorites losing songs: a track favorited from search but never played vanished from Favorites after a page reload, because only the track ID was stored and the in-memory index never rebuilt from favorites. Favorite metadata is now stored alongside the IDs and re-indexed at startup, so favorites stay put across reloads.

### v3.2.3 — Mobile Now Playing Tabs Fix

- Fixed Now Playing pill tabs on mobile: the tab row was covered by the full-screen body layer, so Comments, Queue and Similar could not be tapped on phones. The tabs now sit above that layer and switch panels on tap (desktop was unaffected).

### v3.2.2 — Search Overlap, Now Playing & Comments Fix

- Fixed the search header overlap: the back button, gooey search bar, and scope tabs no longer overlap or pile onto each other.
- Fixed Now Playing lyrics: the top lyric lines are now visible from the start instead of being cut off, the cover is no longer clipped at the bottom, and the lyrics column clears the bottom player bar.
- Fixed the settings modal layout: theme, accent, audio quality, and autoplay controls no longer overlap.
- Added a Comments tab to Now Playing: comments are stored locally in this browser (localStorage) with like and reply; a song with no comments shows an empty state — no fake comments are ever shown.
- Added a YPM-style artist page: round avatar, huge artist name, Play and Follow buttons, Latest Release card, Top Tracks list, and Albums tab.
- Spacing pass across the app so sections no longer run into each other.

### v3.2.1 — Screenshot-Faithful UI

- Search is now a single bar: the standalone top search input was removed, and the gooey search bar is the only search input (typing, Enter, suggest, and scope tabs all live in it).
- Library rebuilt to match the YesPlayMusic 3.0 Library screenshot: record shelf for albums, compact 56px rows grouped by month for Recently Added, circular artist bubbles, plus the existing 3D Cover Flow. Fixed the giant full-width covers in library rows and the stray floating count badge.
- Animated Now Playing background restored: the WebGL field (`static/js/now-playing-bg.js`) is back, layered over the cover-color gradient and animating only while Now Playing is open.
- Now Playing top pill tabs (Lyrics / Up Next / Similar) centered at the top of the screen.
- Mobile rebuilt: iOS-style floating glass header and an AnimatedBottomBar-style floating bottom navigation pill (gliding liquid hill, droplet animation, lifting active icon); the icon rail is desktop-only and the player bar clears the mobile nav.
- Album and playlist pages use the two-column layout (artwork + info left, track list right) with cover-color page backgrounds.

### v3.2.0 — YesPlayMusic-Style Interface

- Rebuilt the web UI in the style of YesPlayMusic 3.0 (fresh code, no upstream code copied): 72px icon rail, floating segmented player bar, cover-color Now Playing, six accent colors (Lilac default), Archivo typography, squircle corners.
- Wired sileo toasts: every toast routes through `window.sileo` with a unique id, title + expanding description, bottom-center above the player bar, theme synced with the app.
- Wired gooey search tabs into the search view: All / Songs / Albums / Artists / Playlists scopes, collapsed by default so the tabs stay clickable, theme matched to the new tokens.
- Dropped by design: the 68-bar seekbar (replaced by a plain fill scrubber with lyric line on hover) and the WebGL fluid-mesh Now Playing background (replaced by a cover-color gradient); `static/js/now-playing-bg.js` removed.
- Kept from v3.1.x: MSM search splash, download buttons, 10-band EQ, five visualizers, JioSaavn backend, localStorage playlists/favorites/history/Replay.

### v3.1.1 — Recommendation Reliability

- Fixed an issue where `/api/recommendations/<id>` could return an empty list for tracks classified with a general mood.
- Added a final fallback using songs from the seed artist.
- Improved Infinite Radio behavior for tracks without romantic, sad, or dance-related mood keywords.
- Improved recommendation availability for general-purpose tracks.

### v3.1.0 — Search & Player Enhancements

**Search experience**
- Improved the animated search splash.
- Added an animated album-card deck.
- Introduced continuous card shuffling during result loading.
- Added a flash sweep when real artwork becomes available.
- Enforced a minimum splash duration of 2.8 seconds.

**Playback**
- Added download controls to the player dock.
- Added download controls to the Now Playing bottom row.
- Preserved the existing right-click download action.

**Visual experience**
- Integrated the animated WebGL background into Now Playing.
- Added fluid noise-based background effects.
- Added artwork-focused glass lens effects.
- Improved cursor-responsive glow.

**Interface fixes**
- Fixed the Now Playing top-bar auto-hide behavior when the cursor remains stationary over it.

### Roadmap

- Service worker so the app shell works offline (track caching already exists).
- Singles & EPs / Appears On artist tabs — only when the music source provides that data; nothing will be faked.
- More visualizer modes and EQ presets.

---

## Current Limitations

The browser edition focuses on web-native functionality. The following desktop-only capabilities are not included:

- Rust `napi-rs` performance core.
- Electron IPC integration.
- Windows auto-updater.
- Discord Rich Presence.
- PartySync real-time shared listening.
- AutoEQ's 17,703 headphone profiles.
- Machine-learning vocal separation.
- Native local-directory scanner.
- Twelve additional desktop lyric visualizers.
- 2026 Replay Stories modal.
- Song comments: Now Playing has a Comments tab backed by localStorage — comments you write are stored only in this browser; a song with no comments shows an empty state, never fake comments.
- Spotify/YouTube URL playback: Spotify tracks play as 30s previews (optional full audio via YouTube matching); Apple Music tracks play as 30s previews; SoundCloud tracks play full HLS audio; the custom video player plays YouTube videos by title+artist lookup. There is no YouTube Music source — pasting a YouTube Music link is not supported. JioSaavn and Gaana tracks and local files play as before.
- Voice-chat features: this is a file/streaming player, not a voice-chat bot — pause/resume/seek-in-voice-chat and voice-chat admin controls do not apply.
- Streams stay at 320kbps AAC for JioSaavn and 128kbps HLS for Gaana — no Hi-Res/FLAC, no USB DAC or bit-perfect output, no Spotify or YouTube Music login, no Listen Together rooms, no Discord presence.

---

## Privacy & Data

MusicAPI uses browser-local storage for personal listening data and collections.

- Favorites are stored locally.
- Playlists are stored locally.
- Listening history is stored locally.
- Local media playback does not upload selected files.
- Music and lyrics requests communicate with their respective external services.

Clearing browser site data may remove locally stored playlists, favorites, history, and preferences.

---

## Disclaimer

MusicAPI is an independent, unofficial music-player project. It is not affiliated with or endorsed by Apple, JioSaavn, Spotify, Gaana, or SoundCloud.

Music metadata, audio streams, lyrics, recommendations, and download availability depend on external services and may change without notice.

Users are responsible for complying with applicable copyright laws, service terms, and other relevant regulations when accessing or using music through the application.

---

## Contributing

Issues and pull requests are welcome. Keep changes focused: one feature or fix per PR, no unrelated UI restyling, and no fake data — if a source provides no data for a view, show an empty state instead of inventing content. Run the app locally and verify the affected views before opening a PR.

---

## Credits

All third-party work MusicAPI builds on, in one place. No credit lives in the code comments anymore — this section is the single source.

- **JioSaavn** — `jiosaavn.py` is a pure-Python port of [sumitkolhe/jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api) (MIT): same API shapes, hand-rolled DES-ECB decryption of `encrypted_media_url`.
- **Spotify** — search/metadata via [spotifyscraper](https://pypi.org/project/spotifyscraper/) with the public Spotify embed page as fallback; optional full audio via [spotDL](https://github.com/spotDL/spotify-downloader) (YouTube-matched, labelled).
- **Gaana** — `gaana.py` is a port of [shnwazdev/GaanaAPI](https://github.com/shnwazdev/shnwazdev-GaanaAPI) (MIT; original by Sumanjay, fork of cyberboysumanjay/GaanaAPI): preloaded-state parsing + AES-decrypted HLS streams.
- **Apple Music** — free iTunes Search + RSS APIs for link-resolve, search, charts and browse; live radio streams via [TuneIn](https://tunein.com) (Apple's free distribution partner, public OPML).
- **SoundCloud** — public `api-v2.soundcloud.com` (the website's own API) for link-resolve and search.
- **Lyrics** — [LiriQo](https://github.com/AlFarrizi-Studio/LiriQo) (hosted API, 10 providers) first, [LRCLib](https://lrclib.net) as fallback.
- **Now Playing animation** — pixel-dither layer (`static/js/np-dither.js`) built fresh from values measured from the live [HolyArrs](https://github.com/HolyArrs/HolyArrs) hero effect (AGPL-3.0; no code copied).
- **UI styles** — YesPlayMusic 3.0-style interface and LastWave-style mobile shell, rebuilt fresh (no upstream code copied); Beeg-style custom video-player controls; sileo-style toasts; hls.js (vendored) for HLS playback.
- **Music Search Mate** — the Now Playing animated background (`static/js/now-playing-bg.js`) was ported from its `bg.js`.

## License
Copyright (C) 2026 Raihan A. (raihan-rifat07).
Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See LICENSE for the full text.

Third-party dependencies and included assets may be subject to their own license conditions.

---

<p align="center">
  <strong>MusicAPI</strong>
  <br />
  <sub>A listening experience beyond the ordinary.</sub>
  <br /><br />
  <a href="#musicapi">Back to top ↑</a>
</p>

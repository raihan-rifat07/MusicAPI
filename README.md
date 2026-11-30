# MusicAPI 3.1.1

Apple Music-inspired Liquid Glass web player — Flask app with a 48px title bar, 256px acrylic sidebar, floating liquid-glass player dock with a 68-bar audio seekbar, full-screen Now Playing with fluid mesh + live lyrics.

Music comes from **JioSaavn directly** (the merged MusicAPI v2.0.0 backend in `jiosaavn.py` / `music_api.py` — no third-party API, no account, no key). Lyrics from LRCLib. The search animation is the **Music Search Mate splash** (from `music-search-mate-web`): glass query chip, 3D fanned album-card deck, shimmering status line, sliding progress bar, rotating music facts, fly-out to the results.

## v3.1.1

- **Fix** — `/api/recommendations/<id>` could return `[]` for tracks whose mood is `general` (no romantic/sad/dance keywords): the radio station is empty for them and the mood fallbacks never ran. Now a final fallback fills the list from the seed artist's songs (e.g. `Tu Mil Jaaye` → 11 similar tracks).

## v3.1.0

- **Search splash, MSM-faithful** — no longer a flash: the deck fans in from a parked pose, keeps shuffling (MSM `splashTick`) while results load, a flash sweep runs when real covers land, and the splash stays on screen at least 2.8s.
- **Download buttons** — the dock player and the Now Playing bottom row now have a Download button (MP3 at the chosen quality); right-click → Download was already there, the backend route was never removed.
- **Now Playing animated background** — Music Search Mate's WebGL lavender field (`bg.js`: fbm noise + glass lens around the album art + cursor glow) is now the Now Playing backdrop, under the palette blobs and blurred cover.
- **Fix** — the Now Playing top bar no longer auto-hides under a stationary cursor resting on it.

## Run

```bash
pip install -r requirements.txt
python app.py          # or: gunicorn app:app --bind 0.0.0.0:$PORT
```

Render: `render.yaml` is included (Docker, health check `/api/health`). No env vars needed.

## What is in here (ported from the desktop app)

- **Shell** — title bar with back/forward + theme toggle, collapsible sidebar (256px → 64px rail) with search + Ctrl+K autocomplete popover, Liquid Glass restricted to the search bar, player dock and popovers, exactly like the desktop.
- **Home / Explore** — hero showcase (220px), mood chips (ALL / Energize / Relax / Workout / Commute / Focus), Recently Played, Trending, New Releases, Featured Albums/Playlists, Top Artists shelves with carousel arrows.
- **Search** — filter pills (All / Songs / Albums / Artists / Playlists), Top Result hero card + Top Songs, MSM splash animation on every search.
- **Library** — Recently Added, Artists, Albums with **3D Cover Flow** (perspective/rotateY, arrows, grid toggle), Songs (44px track table), Favorites, Local Media (add your own audio files — played locally, never uploaded), Radio, Playlists, History.
- **Detail views** — album/playlist split headers with Play/Shuffle, artist pages with bio, followers, top songs and albums.
- **Player** — real 320kbps AAC streams, 68-bar audio seekbar (seeded per track), quality pill, shuffle / repeat (all/one), volume, mute, 3-tier queue (Yours → Context → Autoplay/Infinite Radio).
- **Now Playing** — full-screen fluid mesh canvas tinted by the artwork palette, 3D-tilt artwork with sheen, borderless live lyrics with graduated depth-of-field blur + auto-scroll + instrumental `• • •` dots, visualizer picker (Classic / Bars / Particles / Starfield / Scope, driven by a real AnalyserNode).
- **Lyrics drawer / Up Next** — 360px right sidecar, same as the desktop.
- **Equalizer & DSP** — 10-band Web Audio EQ (31Hz–16kHz) with 8 presets, live.
- **Playlists** — create / import (JioSaavn link or ID) / add-to-playlist / delete, favorites, listening history, 2026 Replay stats — all in localStorage.
- **Extras** — right-click context menus, keyboard shortcuts (Space, Ctrl+K, ←/→ seek, ↑/↓ volume, M, L, N, Esc, Alt+←/→), light/dark themes, download as MP3, copy share links (`?track=<id>`).

## What is NOT ported (desktop-only)

- Rust `napi-rs` performance core, Electron IPC, Windows auto-updater, Discord RPC, PartySync real-time shared listening (Radio stations cover the same endless-play use), AutoEQ's 17,703 headphone profiles, ML vocal separation, local-directory scanner (web uses a file picker instead), the 12 lyric visualizers (5 canvas styles included instead), 2026 Replay Stories modal.

## API

| Route | What it does |
|---|---|
| `GET /api/discover` | Trending / new / albums / playlists / top artists |
| `GET /api/search?query=` | Unified search (songs, albums, playlists, artists, topQuery) |
| `GET /api/search/songs?query=&limit=` | Song search |
| `GET /api/suggest?query=` | Autocomplete suggestions |
| `GET /api/songs/<id>` · `/api/albums/<id>` · `/api/playlists/<id>` · `/api/artists/<id>` | Details |
| `GET /api/recommendations/<id>` | Infinite Radio seed |
| `GET /api/lyrics?artist=&title=` | Plain + synced (LRC) lyrics |
| `GET /api/download/<id>?quality=` | MP3 download (proxied stream) |
| `GET /api/health` | Health check |

## Credits

- UI + feature design: Apple Music-inspired Liquid Glass player (SF Pro Display fonts included).
- Search splash animation: [vonavikon/music-search-mate-web](https://github.com/vonavikon/music-search-mate) (MIT).
- Music backend: [sumitkolhe/jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api) (MIT) — ported to Python.

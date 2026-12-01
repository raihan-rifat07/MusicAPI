# MusicAPI 3.2.0

YesPlayMusic-style web player — Flask app with a 72px left icon rail, floating segmented player bar, and full-screen Now Playing tinted by the playing cover's dominant color. 90% the YPM look, 10% our own (MSM search splash, Download buttons, 10-band EQ, JioSaavn backend).

Music comes from **JioSaavn directly** (the merged MusicAPI v2.0.0 backend in `jiosaavn.py` / `music_api.py` — no third-party API, no account, no key). Lyrics from LRCLib. The search animation is the **Music Search Mate splash** (from `music-search-mate-web`): glass query chip, 3D fanned album-card deck, shimmering status line, sliding progress bar, rotating music facts, fly-out to the results.

## v3.2.0

- **UI rebuild, YesPlayMusic-style** — the whole web UI was rewritten fresh (HTML/CSS/JS, no YPM code copied): 72px icon rail (Home / Explore / Library / Search, EQ + theme + settings + avatar at the bottom), page area with cover-tinted `.page-hero` headers, shelves of rounded cards, floating segmented mini player (Now / progress / shuffle / controls / repeat / volume / queue), and a full-screen Now Playing whose background is a gradient from the playing cover's dominant color (computed on a canvas) with synced lyrics, Up Next and Similar tabs.
- **Design tokens** — Archivo font, squircle corners (14–22px), dark ground `#0B0B0D` / light `#FFFFFF`, 6 accents (Lilac default, Sky, Mint, Sun, Rose, Flame) switchable in Settings and persisted in localStorage, light/dark themes.
- **Kept from v3.1.x** — MSM search splash (min 2.8s on screen, deck keeps shuffling, flash sweep on real covers), Download buttons (player + Now Playing), 10-band Web Audio EQ + 8 presets (reachable from the rail and from Now Playing), 5 visualizers (Classic / Bars / Particles / Starfield / Scope), 3D Cover Flow in the Library, Radio + endless autoplay, playlists / favorites / history / Replay in localStorage, local-media picker, context menus, shortcuts, Ctrl+K search with autocomplete.
- **Removed** — the 68-bar audio seekbar (intentionally dropped: the YPM segmented player uses a plain fill scrubber with an accent edge line; click/drag seek still works on both the player and Now Playing progress segments) and the WebGL lavender field (`static/js/np-bg.js` deleted — Now Playing now uses the cover-color gradient instead of the MSM animated background and the fluid-mesh canvas).
- **No "wave" naming** — everything still says MusicAPI; the visualizer is "Scope", not "Waveform".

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

## What is in here

- **Shell** — 72px left icon rail (logo, Home / Explore / Library / Search, EQ + theme + settings + avatar at the bottom), page area with cover-tinted headers, Ctrl+K search with autocomplete popover.
- **Home / Explore** — greeting, mood chips (All / Energize / Relax / Workout / Commute / Focus), Recently Played, Trending, New Releases, Featured Albums/Playlists, Top Artists shelves of rounded cards.
- **Search** — filter pills (All / Songs / Albums / Artists / Playlists), Top Result card + Top Songs, MSM splash animation on every search.
- **Library** — Recently Added, Artists, Albums with **3D Cover Flow** (perspective/rotateY, arrows), Songs (track table), Favorites, Local Media (add your own audio files — played locally, never uploaded), Radio, Playlists, History, Replay.
- **Detail views** — album/playlist/artist headers tinted from the cover's dominant color, with Play, top songs and albums.
- **Player** — real 320kbps AAC streams, segmented floating bar (Now / progress scrubber with accent edge line / shuffle / prev-play-next / repeat / volume / queue), quality setting, shuffle / repeat (all/one), volume, mute, 3-tier queue (Yours → Context → Autoplay/Infinite Radio).
- **Now Playing** — full-screen, background gradient from the playing cover's dominant color, big cover, synced lyrics with graduated fade + auto-scroll + instrumental `• • •` dots, Up Next and Similar tabs, visualizer picker (Classic / Bars / Particles / Starfield / Scope, driven by a real AnalyserNode), Download button.
- **Lyrics drawer / Up Next** — right sidecar, Lyrics and Up Next tabs.
- **Equalizer & DSP** — 10-band Web Audio EQ (31Hz–16kHz) with 8 presets, live.
- **Playlists** — create / add-to-playlist / delete, favorites, listening history, 2026 Replay stats — all in localStorage.
- **Extras** — right-click context menus, keyboard shortcuts (Space, Ctrl+K, ←/→ seek, ↑/↓ volume, M, L, N, Esc, Alt+←/→), light/dark themes + 6 accents, download as MP3, copy share links (`?track=<id>`).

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

- UI design: YesPlayMusic-style layout (icon rail, segmented floating player, cover-color Now Playing) — all HTML/CSS/JS written fresh for this project, no YesPlayMusic code copied (that app is GPL-3.0 Flutter).
- Search splash animation: [vonavikon/music-search-mate-web](https://github.com/vonavikon/music-search-mate) (MIT).
- Music backend: [sumitkolhe/jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api) (MIT) — ported to Python.

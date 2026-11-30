## v2.0.0 — Self-hosted JioSaavn backend (merged)

The app used to call a friend's deployed JioSaavn API (`hehe-jet-beta.vercel.app`) for every search, song, album, playlist, artist, recommendation and download. If that deployment ever went down, the whole app died. **v2.0.0 removes that dependency completely** — the backend now talks directly to JioSaavn itself:

- **New `jiosaavn.py`** — pure-Python port of the relevant parts of [sumitkolhe/jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api) (MIT). Same `api.php` endpoints (`search.getResults`, `autocomplete.get`, `song.getDetails`, `content.getAlbumDetails`, `playlist.getDetails`, `artist.getArtistPageDetails`, `webradio.createEntityStation` + `webradio.getSong`), same payload shapes, so the UI and `music_api.py` parsers did not change.
- **Stream URLs decrypted locally** — JioSaavn returns `encrypted_media_url` (DES-ECB, key `38346591`); `jiosaavn.py` decrypts it with a dependency-free pure-Python DES implementation and builds the 12/48/96/160/320kbps links. Verified live: 320kbps link returns real audio.
- **`music_api.py`** — same function names/signatures, now calls `jiosaavn.*` instead of HTTP. **`/api/download`** in `app.py` now looks the song up locally too.
- **No new dependencies, no env vars, no API key, no account.** `requirements.txt`, `Dockerfile`, `render.yaml` unchanged — same Render deploy, same start command.
- **Lyrics unchanged** — still LRCLib + lyrics.ovh fallbacks in `app.py`.
- **Known note:** JioSaavn's radio endpoint (`webradio.getSong`) returns "No new song found" from this dev VM's IP, while the same code on Vercel returns real suggestions — so on Render it should work as before. Either way Infinite Radio keeps working: when the station returns nothing, the existing mood/search fallback fills the queue (verified: 10 romantic Arijit picks for "Tum Hi Ho").

Verified live 2026-11-30: search, unified search, albums (Bhediya, 6 tracks), playlists (28 tracks), artist (Arijit Singh, 110M followers, bio), song details, discover, recommendations, MP3 download stream (5.2 MB, audio/mpeg), lyrics — plus Playwright desktop + mobile UI search, 0 page errors. See `test/test_jiosaavn.py`.

# YouTube Music 
A complete, pixel-perfect redesign of the YouTube Music streaming web app. Zero external dependencies — every icon is inline SVG, every style is hand-written CSS, every interaction is vanilla JavaScript.

---

## What Changed vs Original

| Feature | Original | Redesign |
|---|---|---|
| Theme | Coloured gradients, sidebar nav | Pure black & white (#0a0a0a → #ffffff) |
| Navigation | Sidebar drawer | Floating glass footer bar |
| Icons | Font Awesome CDN | Inline SVG, 24×24, `currentColor` |
| Cards | Various styles | Unified white-border + hover-lift cards |
| Lyrics | Basic overlay | Slide-up panel + desktop side panel, auto-scroll |
| Player bar | Fixed bottom | Compact 72px bar above footer, glass effect |
| Now Playing | Separate page | Full-screen overlay, tap album art |
| Responsive | Desktop-first | Mobile-first, footer max-width 600px on desktop |
| Visualizer | Canvas bars | Symmetric mirrored bars, 54px tall |

Everything else — all API calls, all localStorage keys, all audio logic — is preserved exactly.

---

## Project Structure

```
MusicAPI/
├── app.py                    # Flask backend (unchanged)
├── music_api.py              # JioSaavn API wrapper (unchanged)
├── requirements.txt          # Python deps (unchanged)
├── vercel.json               # Vercel deployment config (unchanged)
├── templates/
│   └── index.html            # ★ Complete redesigned UI (CSS + JS inline)
└── static/
    ├── sw.js                 # Service Worker (unchanged)
    ├── default-album.png     # Fallback artwork
    ├── favicon.ico
    ├── site.webmanifest
    └── ...
```

---

## Design System

### Color Palette (Black & White Only)

| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#0a0a0a` | Page background |
| `--card` | `#111111` | Card backgrounds |
| `--el` | `#1a1a1a` | Elevated surfaces, inputs |
| `--fg` | `#ffffff` | Primary text, active icons |
| `--fg2` | `#aaaaaa` | Secondary text, subtitles |
| `--fg3` | `#666666` | Muted text, placeholders |
| `--br` | `rgba(255,255,255,0.08)` | Card borders (rest) |
| `--brh` | `rgba(255,255,255,0.20)` | Card borders (hover) |
| `--glass` | `rgba(10,10,10,0.88)` | Player bar + footer background |

No gradients. No colour accents. No emojis.

### Typography

System font stack: `-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`

- Page titles: `1.45rem / 800 weight`
- Card titles: `0.81rem / 600 weight`
- Section labels: `0.72rem / 700 weight / uppercase / 0.09em spacing`
- Player track name: `0.81rem / 600 weight`

### Spacing & Radius

- `--rsm: 8px` — thumbnails, inputs, track items
- `--rmd: 12px` — cards, modals
- `--rlg: 20px` — album art (Now Playing), large modals
- `--rxl: 28px` — search input

### Animations

| Effect | Duration | Easing |
|---|---|---|
| View fade-in | 300ms | `ease` with 8px Y-translate |
| Lyrics slide-up (mobile) | 400ms | `cubic-bezier(.34,1.56,.64,1)` (spring) |
| Lyrics slide-in (desktop) | 400ms | Same spring easing |
| Card hover lift | 300ms | `ease` |
| Card hover scale | 300ms | `scale(1.015)` |
| Toast fade | 300ms | `ease` |
| Modal fade | 200ms | `ease` |

---

## Features (Complete)

### Navigation — Floating Glass Footer

Five tabs: **Home · Search · Favorites · Playlists · Queue**

- `backdrop-filter: blur(20px)` glass effect
- `max-width: 600px` centered on desktop, full-width on mobile
- Active tab highlights in white
- 0.56rem uppercase labels, 21×21 SVG icons

### Home — Discover

- Language tabs: All / Hindi / English / Punjabi / Tamil / Telugu
- **Continue Listening** — resumes last played track from localStorage
- **Recently Played** — horizontal scroll row (last 20 tracks)
- **Featured Artists** — horizontal scroll row of artist circles
- **Trending Hits** — responsive 2–4 column card grid
- **New Releases** — same grid
- **Featured Albums** — comp cards with album badge
- **Curated Playlists** — comp cards with playlist badge

All sections load from `/api/discover?language=<lang>`.

### Search

- Debounced autocomplete (300ms) — top 3 songs + top 3 artists from `/api/search/all`
- Press **Enter** or tap the search icon to run full search
- **Recent Searches** — stored in localStorage, removable per item
- **Browse Moods** — 6 mood cards (Romance, Party, Chill, Workout, Devotional, Sad)
- Filter pills: All / Songs / Albums / Playlists / Artists
- **Top Result** card with type badge and contextual action buttons
- Section-based all-results layout with "See All" per category

### Player Bar

Fixed 72px bar above the footer, glass background.

**Layout (left → right):**
1. 50×50 album art (tap → Now Playing overlay on desktop)
2. Track name + artist name (artist name clickable → artist page) + mood badge
3. Controls: Shuffle · Prev · **Play/Pause** · Next · Repeat
4. Progress bar + timestamps (hidden on mobile <600px)
5. Volume slider (hidden on mobile <520px)
6. Right buttons: Like · Add to Playlist · Download · Sleep Timer · Lyrics

### Now Playing Overlay

Full-screen overlay (tap album art on desktop, or tap the overlay button on mobile).

- Large album art (268px max, rounded-xl corners)
- Track name, artist name (clickable), like button
- Progress bar with seek
- Full controls (Shuffle / Prev / Play / Next / Repeat)
- Action row: Playlist · Download · Sleep · Lyrics
- Inline lyrics panel below actions

### Lyrics Panel

- **Mobile**: bottom sheet, slides up from below player bar, `max-height: 58vh`
- **Desktop** (≥768px): right side panel, slides in from the right, full height above player
- Auto-scrolls to current line based on track progress proportion
- Current line highlighted: white, bold, slightly larger font
- Loaded from `/api/lyrics?artist=&title=` with cleaned title (strips feat., remix, brackets)
- Shows in both the panel AND the Now Playing overlay simultaneously

### Queue

- Full list of current playback queue
- "Playing" badge on current track
- Remove individual tracks
- Clicking a track jumps to it
- Infinite radio: when queue ends, fetches from `/api/recommendations/<id>` and auto-queues mood-matched tracks

### Favorites (Your Library)

- Heart button in player bar and Now Playing overlay
- Download All button triggers bulk download with confirm modal
- Remove individual tracks from library

### Playlists

- Create, rename (re-create), delete playlists
- Export playlist as `.json` file
- Import `.json` playlist file
- **Smart Playlists**: auto-generated from favorited tracks by mood (Romantic Mix, Dance Hits, Feeling Blue)
- **Playlist Mosaic**: 2×2 grid thumbnail generated from first 4 track arts via `<canvas>`
- Playlist detail view with Download All and Export

### Audio Quality

5 levels selectable from Settings (gear icon in Now Playing):

| Label | Bitrate |
|---|---|
| High Fidelity | 320 kbps |
| Balanced | 160 kbps |
| Standard | 96 kbps |
| Data Saver | 48 kbps |
| Low Data | 12 kbps |

Stored in `localStorage` as `dora_quality`.

### Shuffle & Repeat

- **Shuffle**: true random selection avoiding recently played tracks; history-based back navigation
- **Repeat Off → All → One → Off** cycle
- Both buttons active-state highlighted in white

### Crossfade

Toggle in Settings. Uses Web Audio API `GainNode` to fade out current track at 3.5s before end and fade in next track over 3 seconds.

### Sleep Timer

Cycles through: **15 min → 30 min → 60 min → Off**

- Countdown badge overlaid on the moon icon
- Pauses playback when timer reaches zero
- Accessible via keyboard shortcut `T`

### Visualizer

Canvas-based symmetric frequency bar visualizer:
- Mounted above player bar at `z-index: 790`
- 54px tall, full width
- Symmetric bars around center X axis
- `rgba(255,255,255,0.45)` fill
- Powered by Web Audio API `AnalyserNode` (FFT size 256)
- Pauses rendering when audio is paused

### Artist Page

- Artist avatar, name, follower count (formatted K/M)
- Bio text
- **Artist Radio** button — plays artist's top songs as a queue
- Top Songs list
- Albums grid

### Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `N` | Next track |
| `P` | Previous track |
| `←` | Seek back 5 seconds |
| `→` | Seek forward 5 seconds |
| `↑` | Volume up 10% |
| `↓` | Volume down 10% |
| `L` | Like / Unlike current track |
| `S` | Toggle Shuffle |
| `R` | Toggle Repeat |
| `T` | Cycle Sleep Timer |
| `?` | Show shortcuts modal |
| `Esc` | Close all panels and modals |

Shortcuts are disabled when focus is inside an `<input>` or `<textarea>`.

---

## API Endpoints Used

All endpoints are served by the unchanged Flask backend (`app.py` + `music_api.py`).

| Endpoint | Used for |
|---|---|
| `GET /api/discover` | Home page content |
| `GET /api/discover?language=<lang>` | Language-filtered home |
| `GET /api/search/all?query=<q>` | Full search + autocomplete |
| `GET /api/search/artists?query=<q>` | Artist name → ID lookup |
| `GET /api/songs/<id>` | Fetch full track with stream URLs |
| `GET /api/albums/<id>` | Album track list |
| `GET /api/playlists/<id>` | Playlist track list |
| `GET /api/artists/<id>` | Artist profile + top songs |
| `GET /api/lyrics?artist=&title=` | Lyrics fetch |
| `GET /api/recommendations/<id>` | Infinite radio recommendations |
| `GET /api/download/<id>?quality=<q>` | Trigger file download |

---

## localStorage Keys

| Key | Value |
|---|---|
| `dora_queue` | `JSON` — current playback queue array |
| `dora_queue_index` | `number` — current track index |
| `dora_favorites` | `JSON` — liked tracks array |
| `dora_playlists` | `JSON` — `{name: track[]}` object |
| `dora_quality` | `string` — e.g. `"320kbps"` |
| `dora_shuffle` | `boolean` |
| `dora_repeat` | `"off"` \| `"all"` \| `"one"` |
| `dora_crossfade` | `boolean` |
| `dora_recently_played` | `JSON` — last 20 tracks |
| `dora_continue_track` | `JSON` — single track for continue listening |
| `dora_recent_searches` | `JSON` — last 8 search queries |

---

## Running Locally

```bash
# 1. Install Python dependencies
pip install -r requirements.txt

# 2. Run Flask dev server
python app.py

# 3. Open browser
open http://localhost:5000
```

## Deploying to Vercel

The `vercel.json` is unchanged from the original. Push to GitHub and import into Vercel — it will detect the Flask app automatically.

```bash
vercel --prod
```

---

## Browser Support

| Feature | Requirement |
|---|---|
| `backdrop-filter` blur | Chrome 76+, Safari 9+, Firefox 103+ |
| Web Audio API | All modern browsers |
| CSS Grid | All modern browsers |
| `aspect-ratio` | Chrome 88+, Firefox 89+, Safari 15+ |
| Service Worker | Chrome 40+, Firefox 44+, Safari 11.1+ |

---

## File Stats

| File | Lines | Size |
|---|---|---|
| `templates/index.html` | ~2,100 | ~102 KB |
| `app.py` | 353 | (unchanged) |
| `music_api.py` | 695 | (unchanged) |

The entire frontend — HTML structure, CSS design system, and JavaScript application logic — lives in the single `templates/index.html` file. No build step, no bundler, no external CDN.

---

## Credits

Original Dora Music by the original authors. This redesign preserves all backend logic and API integrations while completely replacing the frontend with a clean black-and-white design system.

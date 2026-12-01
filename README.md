# MusicAPI

<p align="center">
  <strong>THE MUSIC EXPERIENCE, REIMAGINED.</strong>
  <br />
  A YesPlayMusic-style web player, rebuilt to match the YesPlayMusic 3.0 screenshots: 72px icon rail, single gooey search bar, record-shelf Library, animated Now Playing, and a LastWave-style mobile shell (glass dock, glass mini-player, LastWave Now Playing).
  <br />
  Discover, stream, organize, and experience music through a beautifully crafted interface.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-3.3.0-8B7CFF?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Python-Flask-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" />
  <img src="https://img.shields.io/badge/Interface-YPM%20Style-9B8AFB?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Active-22C55E?style=for-the-badge" />
</p>

<p align="center">
  <a href="#overview">Overview</a> •
  <a href="#features">Features</a> •
  <a href="#07-advanced-playback-engine">Player Engine</a> •
  <a href="#installation">Installation</a> •
  <a href="#api-reference">API Reference</a> •
  <a href="#deployment">Deployment</a>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Core Highlights](#core-highlights)
- [Features](#features)
- [Interface Screenshots](#interface-screenshots)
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
- [License](#license)

---

## Overview

**MusicAPI** is a modern browser-based music platform designed around a YesPlayMusic-style interface, rebuilt in v3.2.1 to follow the YesPlayMusic 3.0 screenshots and refined in v3.2.2: a 72px icon rail, a greeting-led Home with music shelves, a single gooey search bar with scope tabs, a Library with a record shelf and month-grouped rows, a floating segmented player bar, a Now Playing screen with top pill tabs (Lyrics, Up Next, Similar, Comments — comments are stored locally in this browser), big synced lyrics, and a cover-color background with an animated WebGL field, plus YPM-style artist pages with a Latest Release card and Top Tracks.

On mobile (≤900px) the rail is replaced by an iOS-style floating glass header and an AnimatedBottomBar-style floating bottom navigation pill with a gliding liquid hill and droplet animation.

It combines a feature-rich music player, a comprehensive discovery interface, synchronized lyrics, dynamic visualizations, and a locally managed music library into a single web application.

The application uses a Flask-powered backend to communicate with JioSaavn and retrieve music metadata, artwork, streaming information, and recommendations. Lyrics are retrieved through LRCLib.

Rather than focusing only on basic playback, MusicAPI aims to deliver a complete listening environment with a desktop-inspired interface and browser-native audio capabilities.

### Project Philosophy

- **Immersive:** A visually rich interface designed around album artwork, motion, and depth.
- **Functional:** Search, discovery, playback, lyrics, playlists, and library management in one application.
- **Personal:** Favorites, listening history, playlists, and preferences stored locally.
- **Interactive:** Real-time visualizers, animated controls, and synchronized playback experiences.
- **Accessible:** A browser-based experience without requiring a dedicated desktop application.

---

## Core Highlights

| Category | Capabilities |
|---|---|
| Music Source | JioSaavn integration |
| Backend | Python + Flask |
| Lyrics | LRCLib |
| Interface | YesPlayMusic-style (72px rail, segmented player, record-shelf Library, mobile AnimatedBottomBar) |
| Search | Single gooey search bar, scope tabs (All / Songs / Albums / Artists / Playlists) |
| Playback | Streaming, queue, shuffle, repeat |
| Audio Quality | Selectable stream quality |
| Visualizations | Five visualization modes |
| Equalizer | 10-band Web Audio EQ |
| Personal Library | Favorites, history, playlists |
| Local Audio | Browser-based local media playback |
| Persistence | Browser localStorage |
| Deployment | Docker-based Render configuration |

---

## Features

### 01. Interface & User Experience

The interface is designed to resemble a polished desktop music application while remaining entirely browser-based.

**Application shell**
- 72px icon rail with Home, Explore, Library, Search, Settings, and avatar.
- Backward and forward navigation.
- Integrated theme controls.
- A single gooey search bar (the only search input — the old standalone search box was removed in v3.2.1).
- Floating segmented player bar.
- On mobile (≤900px): iOS-style floating glass header and an AnimatedBottomBar-style floating bottom navigation pill (Home / Explore / Library / Search) with a gliding liquid hill, droplet animation, and a lifting active icon; the icon rail is hidden.

**YesPlayMusic-style design**
- Dark-first palette with six accent colors (Lilac default).
- Archivo typography with squircle corners.
- Cover-color backgrounds on detail and Now Playing pages.
- Floating popovers and context menus.
- Subtle highlights and reflections.
- Smooth transitions and interactive states.

The YPM-style presentation is concentrated around the icon rail, segmented player bar, and Now Playing to maintain visual consistency without overwhelming the interface.

**Themes**
- Light theme.
- Dark theme.
- Theme switching from the icon rail.
- Consistent appearance across major application views.

### 02. Home & Music Discovery

The home screen provides a central location for discovering music.

**Discovery sections**
- Time-of-day greeting with mood chips.
- Recently played tracks.
- Trending music.
- New releases.
- Featured albums.
- Featured playlists.
- Top artists.

**Mood-based exploration**

Explore music through dedicated mood categories:

- All
- Energize
- Relax
- Workout
- Commute
- Focus

**Collection browsing**
- Horizontally navigable music shelves.
- Album and playlist artwork.
- Carousel navigation arrows.
- Featured content presentation.
- Direct navigation to supported detail pages.

### 03. Advanced Search

MusicAPI includes a unified search experience designed to make music discovery more engaging. There is exactly one search input: the gooey search bar. It expands from a pill, takes the query, and carries the scope tabs — the old standalone search box was removed in v3.2.1.

**Search capabilities**
- Song search.
- Album search.
- Artist search.
- Playlist search.
- Autocomplete suggestions.
- Search result filtering by scope tab.
- Top result presentation.
- Top songs section.

**Search categories (scope tabs below the bar)**
- All
- Songs
- Albums
- Artists
- Playlists

Tabs show real result counts (e.g. All 19, Songs 10). Switching a tab re-filters the current results; a new query re-runs the search in the active scope.

**Search interaction**
- Keyboard-accessible search.
- Ctrl+K search activation.
- Autocomplete popover.
- Animated loading experience.
- Dedicated result presentation.

### 04. Animated Search Splash

The search experience includes a custom animated splash sequence.

**Visual elements**
- Glass-style query chip.
- Three-dimensional fanned album-card deck.
- Dynamic card positioning.
- Continuous card shuffling.
- Shimmering status indicator.
- Animated progress bar.
- Rotating music facts.
- Artwork reveal effects.
- Flash sweep when actual album covers become available.
- Animated transition into search results.

The splash remains visible for at least 2.8 seconds to provide a consistent transition rather than briefly flashing during fast searches.

### 05. Personal Music Library

The Library provides a central location for managing music collections.

**Library sections**
- Recently Added (compact rows grouped by month)
- Artists (circular artist bubbles)
- Albums (record shelf — covers standing in a row like spines, slight alternating tilt)
- Songs
- Favorites
- Local Media
- Radio
- Playlists
- History

**Album browsing**
- Three-dimensional Cover Flow.
- Perspective-based artwork presentation.
- Rotation effects.
- Previous and next navigation.
- Grid view.
- Carousel-style browsing.

**Track management**
- Browse saved music.
- Open album and artist details.
- Add tracks to playlists.
- Manage favorites.
- Access listening history.
- Play locally selected audio files.

### 06. Album, Artist & Playlist Pages

Dedicated detail views provide contextual information and playback controls, in a two-column layout: artwork and information on the left, the track list on the right.

**Album pages**
- Large album artwork with a cover-color page background.
- Album information (artist, year, track count).
- Numbered track listing with durations.
- Play controls.
- Shuffle playback.
- Track selection.

**Artist pages**
- YPM-style artist page: round artist avatar, huge artist name, Play and Follow buttons.
- Artist biography.
- Follower information.
- Latest Release card with album art, release date, and track count.
- Top Tracks numbered list with durations.
- Albums tab (Singles & EPs / Appears On are not shown — the music source provides no data for them, so nothing is faked).
- Artist-focused music browsing.

**Playlist pages**
- Playlist artwork and details.
- Track listing.
- Play and shuffle controls.
- Add-to-playlist functionality.
- Playlist management.

### 07. Advanced Playback Engine

The playback system is designed around a persistent floating player and a contextual playback queue.

**Playback controls**
- Play and pause.
- Previous and next track.
- Seek forward and backward.
- Volume adjustment.
- Mute and unmute.
- Shuffle mode.
- Repeat all.
- Repeat one.
- Playback quality selection.

**Audio streaming**
- JioSaavn-powered stream retrieval.
- AAC audio streams.
- Multiple available streaming qualities.
- Dynamic track information.
- Persistent playback controls.

**Segmented player scrubber**
- Plain fill scrubber with an accent edge line (YesPlayMusic-style).
- Current lyric line shown on hover.
- Interactive seeking by click or drag.
- Current playback position.
- Total duration display.

**Three-tier playback queue**

The queue is organized into three logical sections:

1. **Yours** — Tracks selected by the listener.
2. **Context** — Tracks associated with the current album, playlist, or listening context.
3. **Autoplay / Infinite Radio** — Additional recommended tracks for continuous playback.

This structure allows the listening session to continue beyond the manually selected tracks.

### 08. Floating Segmented Player Bar

The persistent floating player bar provides access to essential controls without leaving the current page.

**Player bar capabilities**
- Current track information.
- Album artwork.
- Playback controls.
- Seekbar.
- Volume controls.
- Shuffle and repeat.
- Audio quality selector.
- Download action.
- Queue access.

The bar is split into floating segments (Now Playing, progress with lyric line, shuffle, transport, repeat, volume, queue) with soft shadows to maintain visual separation from the main application content.

### 09. Full-Screen Now Playing

Now Playing is a dedicated immersive listening environment.

**Dynamic background**
- Gradient built from the playing cover's dominant color.
- Animated WebGL field (`static/js/np-bg.js`) layered over the cover-color gradient, animating only while Now Playing is open (restored in v3.2.1).
- Artwork-based color palette.
- Atmospheric lighting.

**Top pill tabs**
- Lyrics (default), Up Next, Similar, Comments — centered pill tabs at the top of the screen.
- Comments are stored locally in this browser (localStorage): write a comment, like and reply; a fresh song shows an empty state instead of fake comments — there is no comments data source, so nothing is invented.

**Album artwork**
- Three-dimensional tilt interaction.
- Sheen effects.
- Depth and perspective.
- Dynamic presentation.

**Lyrics presentation**
- Borderless synchronized lyrics.
- Automatic scrolling.
- Graduated depth-of-field blur.
- Highlighted current lyric.
- Instrumental section indicators.

**Now Playing controls**
- Playback controls.
- Track navigation.
- Lyrics access.
- Queue access.
- Download action.
- Visualizer selection.

### 10. Audio Visualizers

MusicAPI includes five audio visualization modes.

| Visualizer | Description |
|---|---|
| Classic | Traditional audio visualization |
| Bars | Frequency-based animated bars |
| Particles | Particle-based audio effects |
| Starfield | Animated starfield presentation |
| Scope | Oscilloscope-inspired waveform |

Visualizations use the Web Audio API's `AnalyserNode` to obtain real-time audio frequency and waveform information.

### 11. Lyrics System

Lyrics are retrieved through LRCLib.

**Supported lyric data**
- Plain lyrics.
- Synchronized LRC lyrics.
- Artist and title-based lookup.

**Playback integration**
- Current lyric tracking.
- Automatic lyric scrolling.
- Timed lyric synchronization.
- Instrumental section indicators.
- Dedicated lyrics drawer.
- Full-screen lyrics presentation.

### 12. Equalizer & Audio DSP

A built-in ten-band equalizer provides real-time audio customization.

**Frequency bands**
- 31Hz
- 62Hz
- 125Hz
- 250Hz
- 500Hz
- 1kHz
- 2kHz
- 4kHz
- 8kHz
- 16kHz

**Capabilities**
- Ten-band frequency adjustment.
- Eight built-in presets.
- Real-time audio processing.
- Browser-native Web Audio integration.
- Adjustable listening profile.

### 13. Playlists & Personalization

Personal music organization is handled through browser-local storage.

**Playlist management**
- Create playlists.
- Delete playlists.
- Import playlists.
- Add tracks to playlists.
- Browse playlist contents.

**Import support**
- JioSaavn playlist links.
- JioSaavn playlist IDs.

**Personal collections**
- Favorites.
- Listening history.
- Recently played tracks.
- Recently added music.
- Local playlists.

**2026 Replay**
- Listening statistics.
- Personal music activity.
- Replay-oriented listening summaries.

### 14. Local Media

MusicAPI also supports playback of audio files selected from the user's device.

- Select local audio files through the browser file picker.
- Play supported local audio formats.
- Access local media through the library.
- Keep local files on the user's device.

Local audio files are played locally and are not uploaded to the application server.

### 15. Downloads & Sharing

**Download functionality**
- Download button in the floating segmented player bar.
- Download button in Now Playing.
- MP3 download through the backend.
- Selected quality parameter.
- Existing right-click download action.

**Track sharing**
- Shareable track URLs.
- Track identification through URL parameters.
- Direct track linking using `?track=<id>`.

### 16. Context Menus & Navigation

Additional interaction features include:

- Right-click context menus.
- Track-specific actions.
- Search shortcuts.
- Back and forward navigation.
- Popover interactions.
- Overlay dismissal.
- Keyboard-controlled playback.

---

## Interface Screenshots

Real screenshots of the running application (v3.2.2).

<p align="center">
  <img src="docs/screenshots/Home.png" alt="Home" width="48%" />
  <img src="docs/screenshots/Search.png" alt="Search" width="48%" />
</p>

<p align="center">
  <img src="docs/screenshots/NowPlaying.png" alt="Now Playing" width="48%" />
  <img src="docs/screenshots/Library.png" alt="Library" width="48%" />
</p>

<p align="center">
  <img src="docs/screenshots/Mobile-Home.png" alt="Mobile Home" width="24%" />
  <img src="docs/screenshots/Mobile-NowPlaying.png" alt="Mobile Now Playing" width="24%" />
</p>

---

## Architecture

MusicAPI follows a backend/frontend architecture.

```text
                 USER BROWSER
                       │
                       ▼
             FLASK WEB APPLICATION
                       │
          ┌────────────┼────────────┐
          │            │            │
          ▼            ▼            ▼
      DISCOVERY      SEARCH       PLAYER
          │            │            │
          └────────────┼────────────┘
                       │
                       ▼
                MUSIC BACKEND
                       │
                       ▼
                  JIOSAAVN
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
        METADATA             AUDIO STREAMS

                       │
                       ▼
                  LRCLIB
                       │
                       ▼
                 LYRICS DATA

                       │
                       ▼
              BROWSER LOCAL STORAGE
                       │
             ┌─────────┼─────────┐
             ▼         ▼         ▼
          FAVORITES PLAYLISTS  HISTORY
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

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| Flask | Web application and API framework |
| JavaScript | Frontend application logic |
| HTML5 | Application structure |
| CSS3 | Styling and visual effects |
| JioSaavn | Music metadata and streaming source |
| LRCLib | Lyrics retrieval |
| Web Audio API | Audio processing and visualization |
| Canvas | Visual effects and rendering |
| localStorage | Browser-side persistence |
| Docker | Containerized deployment |
| Gunicorn | Production WSGI server |

---

## Project Structure

The following is a documentation-oriented example. Keep the actual filenames and directories consistent with the repository.

```text
MusicAPI/
│
├── app.py
├── jiosaavn.py
├── music_api.py
├── requirements.txt
├── render.yaml
├── Dockerfile
│
├── templates/
│   └── index.html
│
├── static/
│   ├── css/
│   ├── js/
│   ├── fonts/
│   ├── images/
│   └── assets/
│
├── docs/
│   └── screenshots/
│
└── README.md
```

---

## Installation

### Prerequisites

Before running MusicAPI, make sure you have:

- Python 3.10 or newer.
- pip package manager.
- Git.
- A modern web browser.
- An active internet connection.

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

The application should now be accessible through your browser.

---

## Configuration

MusicAPI is designed to run without requiring user-provided API credentials.

### External Services

| Service | Purpose |
|---|---|
| JioSaavn | Music metadata and audio streams |
| LRCLib | Plain and synchronized lyrics |

### Environment Variables

No environment variables are required by the documented default configuration.

For production deployment, configure the host and port according to the hosting provider.

---

## API Reference

All endpoints are exposed through the Flask backend.

### Discovery

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/discover` | Retrieve discovery content |

The discovery response provides trending music, new releases, albums, playlists, and top artists.

### Search

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/search?query=` | Unified music search |
| GET | `/api/search/songs?query=&limit=` | Song search |
| GET | `/api/suggest?query=` | Search autocomplete |

The unified search supports songs, albums, artists, playlists, and top-query results.

### Music Details

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/songs/<id>` | Retrieve song details |
| GET | `/api/albums/<id>` | Retrieve album details |
| GET | `/api/playlists/<id>` | Retrieve playlist details |
| GET | `/api/artists/<id>` | Retrieve artist details |

### Recommendations

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/recommendations/<id>` | Retrieve similar tracks for a seed track |

The recommendation endpoint powers the Infinite Radio experience.

### Lyrics

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/lyrics?artist=&title=` | Retrieve plain and synchronized lyrics |

### Downloads

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/download/<id>?quality=` | Retrieve an MP3 download response |

The available quality options depend on the stream formats returned by the music source.

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application health check |

### Example Requests

Search for a song:

```http
GET /api/search?query=Arijit%20Singh
```

Search for songs:

```http
GET /api/search/songs?query=Tum%20Hi%20Ho&limit=10
```

Retrieve song details:

```http
GET /api/songs/SONG_ID
```

Retrieve recommendations:

```http
GET /api/recommendations/SONG_ID
```

Retrieve lyrics:

```http
GET /api/lyrics?artist=Arijit%20Singh&title=Tum%20Hi%20Ho
```

Check application health:

```http
GET /api/health
```

---

## Keyboard Shortcuts

MusicAPI includes keyboard shortcuts for common listening and navigation actions.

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

### v3.3.0 — LastWave-Style Mobile UI & Audio Features

- Mobile UI rebuilt in the style of LastWave-Native (fresh code, no upstream code copied — LastWave is a GPL-3.0 Kotlin app, this stays MIT): obsidian dark surfaces, opt-in Liquid Glass dock / header / mini-player, cover-derived dynamic accent, 6 preset palettes (Crimson, Violet, Ocean, Sage, Amber, Rose) + Mono + Custom, AMOLED pure-black mode, and the LastWave Signature lime/teal theme. The desktop UI is unchanged.
- Mobile Now Playing rebuilt LastWave-style: cover gestures (swipe for next/prev, double-tap to like, double-tap the sides to seek ±5s), play pill with label, a 3-segment Shuffle / Audio / Repeat utility row, a quality badge with an honest signal-path dialog, queue drag reorder and swipe-to-remove with 3s undo, and lyrics anchored at 18% with tap-to-seek and font scale.
- New audio features on mobile (all off by default): sleep timer with a countdown pill, crossfade (1–12s), skip silence, tempo & pitch (0.50–1.50×), and in-browser loudness leveling (approximate — not true ReplayGain/LUFS metering).
- Lyrics: share the current lines as a quote card (canvas PNG or Web Share) and download a real .lrc sidecar (the button stays hidden when lyrics are unsynced — no fake timestamps).
- Library: Quick Picks from local listening history, drag to reorder playlist tracks, and a listening-stats section (plays, time listened, top tracks & artists).
- Offline: cache tracks in IndexedDB and play them offline, with an offline banner and per-playlist caching (500 MB cap, oldest-first eviction). No service worker yet, so the app shell itself is not available offline.
- Honest limits: streams stay at 320kbps AAC — no Hi-Res/FLAC, no USB DAC or bit-perfect output, no Spotify or YouTube Music login, no Listen Together rooms, no Discord presence. Those need native hardware or another service's account.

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
- Animated Now Playing background restored: the WebGL field (`static/js/np-bg.js`) is back, layered over the cover-color gradient and animating only while Now Playing is open.
- Now Playing top pill tabs (Lyrics / Up Next / Similar) centered at the top of the screen.
- Mobile rebuilt: iOS-style floating glass header and an AnimatedBottomBar-style floating bottom navigation pill (gliding liquid hill, droplet animation, lifting active icon); the icon rail is desktop-only and the player bar clears the mobile nav.
- Album and playlist pages use the two-column layout (artwork + info left, track list right) with cover-color page backgrounds.

### v3.2.0 — YesPlayMusic-Style Interface

- Rebuilt the web UI in the style of YesPlayMusic 3.0 (fresh code, no upstream code copied): 72px icon rail, floating segmented player bar, cover-color Now Playing, six accent colors (Lilac default), Archivo typography, squircle corners.
- Wired sileo toasts: every toast routes through `window.sileo` with a unique id, title + expanding description, bottom-center above the player bar, theme synced with the app.
- Wired gooey search tabs into the search view: All / Songs / Albums / Artists / Playlists scopes, collapsed by default so the tabs stay clickable, theme matched to the new tokens.
- Dropped by design: the 68-bar seekbar (replaced by a plain fill scrubber with lyric line on hover) and the WebGL fluid-mesh Now Playing background (replaced by a cover-color gradient); `static/js/np-bg.js` removed.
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
- Spotify/YouTube URL playback: MusicAPI plays JioSaavn tracks and local files only; pasting a Spotify or YouTube link is not supported.
- Voice-chat features: this is a file/streaming player, not a voice-chat bot — pause/resume/seek-in-voice-chat and voice-chat admin controls do not apply.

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

MusicAPI is an independent, unofficial music-player project. It is not affiliated with or endorsed by Apple or JioSaavn.

Music metadata, audio streams, lyrics, recommendations, and download availability depend on external services and may change without notice.

Users are responsible for complying with applicable copyright laws, service terms, and other relevant regulations when accessing or using music through the application.

---

## License

See the repository's `LICENSE` file for the applicable license terms.

Third-party dependencies and included assets may be subject to their own license conditions.

---

<p align="center">
  <strong>MusicAPI</strong>
  <br />
  <sub>A listening experience beyond the ordinary.</sub>
  <br /><br />
  <a href="#musicapi">Back to top ↑</a>
</p>

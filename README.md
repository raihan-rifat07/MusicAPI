# MusicAPI 3.1.1

<p align="center">
  <strong>An Apple Music-inspired Liquid Glass music experience.</strong>
  <br />
  A modern, full-featured web music player powered by JioSaavn.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-3.1.1-blue?style=for-the-badge" alt="Version" />
  <img src="https://img.shields.io/badge/Python-Flask-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python Flask" />
  <img src="https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Powered%20by-JioSaavn-00A86B?style=for-the-badge" alt="JioSaavn" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-deployment">Deployment</a> •
  <a href="#-api-reference">API</a> •
  <a href="#-credits">Credits</a>
</p>

---

## Overview

**MusicAPI** is a feature-rich, browser-based music player built around an Apple Music-inspired Liquid Glass interface.

Designed to bring a desktop-grade listening experience to the web, it combines a refined interface, immersive visual effects, live lyrics, advanced playback controls, and an extensive music discovery system.

Music data and streaming are powered directly by the JioSaavn backend implementation. Lyrics are provided through LRCLib.

No user account, API key, or third-party music API subscription is required.

### Highlights

- Apple Music-inspired Liquid Glass design
- JioSaavn-powered music discovery and streaming
- Full-screen immersive Now Playing experience
- Live synchronized lyrics
- Infinite Radio and personalized recommendations
- Advanced audio equalizer and visualizers
- Local playlists, favorites, and listening history
- Animated Music Search Mate-inspired search experience

---

## Screenshots

> Add your actual project screenshots below.

| Home | Search |
|:---:|:---:|
| ![Home](docs/screenshots/Home.png) | ![Search](docs/screenshots/Search.png) |

| Now Playing | Library |
|:---:|:---:|
| ![Now Playing](docs/screenshots/NowPlaying.png) | ![Library](docs/screenshots/Library.png) |

---

## Features

### 01. Interface & Experience

- Apple Music-inspired Liquid Glass interface.
- Compact 48px title bar.
- Acrylic sidebar with collapsible navigation.
- Floating player dock with translucent glass effects.
- Responsive search popovers and context menus.
- Light and dark themes.
- Smooth transitions and carefully designed animations.

### 02. Music Discovery

- Trending tracks and new releases.
- Featured albums and playlists.
- Top artists and artist discovery.
- Mood-based exploration:
  - Energize
  - Relax
  - Workout
  - Commute
  - Focus
- Recently played collections.
- Unified search across songs, albums, artists, and playlists.

### 03. Advanced Search Experience

Inspired by the visual language of Music Search Mate.

- Animated glass query chip.
- Three-dimensional fanned album-card deck.
- Shimmering loading status.
- Sliding progress animation.
- Rotating music facts.
- Animated transition into search results.
- Album artwork reveal and flash-sweep effects.

### 04. Music Library

A complete personal music collection stored locally in the browser.

- Recently Added
- Artists
- Albums
- Songs
- Favorites
- Local Media
- Radio
- Playlists
- Listening History

Additional library features:

- 3D Cover Flow with perspective effects.
- Grid and carousel views.
- Playlist creation and deletion.
- Import playlists using JioSaavn links or IDs.
- Add tracks to existing playlists.
- Local audio file playback without uploading files.

### 05. Advanced Music Player

- High-quality AAC audio streams.
- Selectable streaming quality.
- 68-bar animated audio seekbar.
- Shuffle playback.
- Repeat modes: Off, All, and One.
- Volume control and mute.
- Three-tier playback queue:
  - Yours
  - Context
  - Autoplay / Infinite Radio
- MP3 download at the selected quality.
- Track sharing through URL parameters.

### 06. Immersive Now Playing

A dedicated full-screen listening experience.

- Fluid animated mesh background.
- Dynamic artwork-based color palette.
- 3D-tilt album artwork with sheen effects.
- Blurred artwork and atmospheric lighting.
- Live synchronized lyrics.
- Automatic lyric scrolling.
- Instrumental section indicators.
- Multiple audio visualizers:
  - Classic
  - Bars
  - Particles
  - Starfield
  - Scope

Visualizers are driven by the Web Audio API's real-time `AnalyserNode`.

### 07. Lyrics & Queue

- Lyrics drawer with a dedicated side panel.
- LRCLib integration.
- Plain and synchronized lyrics.
- Automatic scrolling for timed lyrics.
- Up Next queue management.
- Context-aware playback controls.

### 08. Equalizer & Audio DSP

A built-in ten-band Web Audio equalizer.

- 31Hz–16kHz frequency range.
- Eight built-in audio presets.
- Real-time equalizer adjustments.
- Web Audio API-based processing.

### 09. Personalization & Extras

- Favorites and listening history.
- Local playlist persistence.
- 2026 Replay listening statistics.
- Right-click context menus.
- Copyable track share links.
- Keyboard shortcuts.
- Light and dark themes.
- Local media playback.
- Track downloads.

---

## Architecture

MusicAPI uses a Flask-based Python backend with a browser-based frontend.

```text
MusicAPI
│
├── app.py                 # Flask application and API routes
├── jiosaavn.py            # JioSaavn integration
├── music_api.py           # Music API backend
├── requirements.txt       # Python dependencies
├── render.yaml            # Render deployment configuration
│
├── templates/             # HTML templates
├── static/
│   ├── css/               # Stylesheets
│   ├── js/                # Frontend logic
│   └── assets/            # Images, fonts and visual assets
│
└── docs/
    └── screenshots/       # Project screenshots
```

*The tree above is a suggested documentation layout. Adjust it to match the actual repository structure.*

### Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python, Flask |
| Music source | JioSaavn |
| Music integration | `jiosaavn.py`, `music_api.py` |
| Lyrics | LRCLib |
| Audio processing | Web Audio API |
| Visualizations | Canvas / WebGL |
| Storage | Browser localStorage |
| Deployment | Docker, Render |

---

## Installation

### Requirements

- Python 3.10+
- pip
- Git

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
```

Replace the placeholders with your actual GitHub repository URL and folder name.

### 2. Create a virtual environment

**Windows PowerShell**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Linux / macOS**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the application

```bash
python app.py
```

Open your browser:

```text
http://127.0.0.1:5000
```

---

## Deployment

### Deploy with Render

The repository includes a `render.yaml` configuration for Docker-based deployment.

1. Push the project to GitHub.
2. Open [Render](https://render.com/).
3. Create a new deployment from your GitHub repository.
4. Let Render detect the deployment configuration.
5. Deploy the application.

The application includes a health-check endpoint:

```text
/api/health
```

For manual production execution:

```bash
gunicorn app:app --bind 0.0.0.0:$PORT
```

No environment variables are required according to the current project configuration.

---

## API Reference

All endpoints are served by the Flask backend.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/discover` | Trending, new releases, albums, playlists and artists |
| GET | `/api/search?query=` | Unified music search |
| GET | `/api/search/songs?query=&limit=` | Search songs |
| GET | `/api/suggest?query=` | Search autocomplete |
| GET | `/api/songs/<id>` | Song details |
| GET | `/api/albums/<id>` | Album details |
| GET | `/api/playlists/<id>` | Playlist details |
| GET | `/api/artists/<id>` | Artist details |
| GET | `/api/recommendations/<id>` | Similar tracks and radio recommendations |
| GET | `/api/lyrics?artist=&title=` | Plain and synchronized lyrics |
| GET | `/api/download/<id>?quality=` | Download track audio |
| GET | `/api/health` | Application health check |

### Example Requests

Search for music:

```http
GET /api/search?query=Arijit%20Singh
```

Get song details:

```http
GET /api/songs/SONG_ID
```

Fetch lyrics:

```http
GET /api/lyrics?artist=Arijit%20Singh&title=Song%20Name
```

Check application health:

```http
GET /api/health
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Space` | Play / Pause |
| `Ctrl + K` | Open Search |
| `← / →` | Seek backward / forward |
| `↑ / ↓` | Volume up / down |
| `M` | Mute / Unmute |
| `L` | Toggle lyrics |
| `N` | Next track |
| `Esc` | Close active overlay |
| `Alt + ←` | Navigate backward |
| `Alt + →` | Navigate forward |

---

## Version History

### v3.1.1

**Recommendation engine fix**

- Fixed an issue where `/api/recommendations/<id>` could return an empty list for tracks with a `general` mood.
- Added a final fallback using the seed artist's songs.
- Improved reliability of Infinite Radio for tracks without specific mood keywords.

### v3.1.0

**Search, player and visual improvements**

- Reworked the Music Search Mate-inspired search splash.
- Added animated album-card shuffling and artwork reveal effects.
- Added MP3 download buttons to the player dock and Now Playing interface.
- Integrated the WebGL lavender-field background into Now Playing.
- Fixed the Now Playing top bar auto-hide behavior.

### v3.1.1 changes

The recommendation fallback described above is the latest change included in this release.

---

## Desktop Features Not Included

The web edition focuses on browser-native capabilities. The following desktop-only features are not included:

- Rust `napi-rs` performance core.
- Electron IPC integration.
- Windows auto-updater.
- Discord Rich Presence.
- PartySync real-time shared listening.
- AutoEQ headphone profile database.
- Machine-learning vocal separation.
- Native local-directory scanner.
- Twelve additional desktop lyric visualizers.
- 2026 Replay Stories modal.

---

## Credits

This project builds upon the work and ideas of the following projects:

- **Music Search Mate** — Search splash inspiration and animation concepts.  
  [vonavikon/music-search-mate](https://github.com/vonavikon/music-search-mate)

- **JioSaavn API** — Music backend implementation, ported to Python.  
  [sumitkolhe/jiosaavn-api](https://github.com/sumitkolhe/jiosaavn-api)

- **LRCLib** — Lyrics and synchronized lyric data.  
  [lrclib.net](https://lrclib.net/)

- **Apple Music** — Interface and interaction design inspiration.

All third-party components and assets remain subject to their respective licenses.

---

## Disclaimer

MusicAPI is an independent, unofficial project. It is not affiliated with, endorsed by, or sponsored by Apple, JioSaavn, or LRCLib.

Music availability, streaming quality, metadata, and download functionality depend on the availability and behavior of external services.

Users are responsible for ensuring that their use of the application complies with applicable laws, copyright requirements, and the terms of the services involved.

---

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your changes locally.
5. Submit a pull request with a clear description.

For bug reports, include reproduction steps, expected behavior, actual behavior, and relevant logs.

---

## License

This project is distributed under the license included in the repository.

Third-party libraries, services, and assets retain their respective licenses.

---

<p align="center">
  <strong>MusicAPI</strong>
  <br />
  <sub>Discover music. Experience sound. Stay in the flow.</sub>
</p>

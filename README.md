<div align="center">
  <img src="public/favicon.svg" width="56" height="56" alt="Neostream" />
  <h1>Neostream</h1>
  <p><strong>Client-side IPTV &amp; XMLTV web player for HLS/M3U8 live streams.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6.0" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/HLS.js-1.6-E34F26?style=flat-square" alt="HLS.js 1.6" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
  </p>
</div>

Neostream connects directly to M3U/M3U8 playlists and XMLTV program guides inside your browser with zero backend infrastructure. Playlist and EPG parsing run off-thread in a module Web Worker, while channels, schedules, favorites, and playback preferences persist locally via IndexedDB and `localStorage`.

---

## Features

| Area | Capabilities |
|---|---|
| **HLS Streaming** | Powered by [HLS.js](https://github.com/video-dev/hls.js) with low-latency mode, manifest retry, and native Safari HLS fallback |
| **Track & Quality Control** | Adaptive or manual resolution switching, multi-language audio tracks, and embedded subtitle selection |
| **Video Calibration** | On-screen sliders for brightness, contrast, saturation, and aspect ratio (`Fit` / `Fill` / `Zoom`) |
| **M3U & Local Files** | Parses `#EXTINF` metadata (`tvg-id`, `tvg-logo`, `tvg-name`, `group-title`) from remote URLs or local `.m3u`, `.m3u8`, and `.txt` files |
| **XMLTV Program Guide** | Auto-discovers `url-tvg` / `x-tvg-url` headers or accepts manual XMLTV feeds, with live "On Air" progress updated every 30s |
| **Off-Thread Parsing** | Dedicated module Web Worker keeps the UI responsive across large channel lists and multi-day EPG schedules |
| **Virtualized Sidebar** | Windowed channel list with deferred search, category filtering, **Favorites**, and **Recent** history (last 15 watched) |
| **Viewport Modes** | Floating Mini-Player dock, native browser Picture-in-Picture, fullscreen, and responsive mobile drawer |
| **CORS Proxy Relay** | Configurable CORS proxy toggle with URL encoding for tokenized feeds |
| **Local Persistence** | 1-hour TTL playlist cache, EPG storage, active channel, favorites, and history stored in IndexedDB |

---

## Getting Started

### Prerequisites

- [Mise](https://mise.jdx.dev) (recommended — manages `bun` and `node` automatically via `mise.toml`), or
- [Bun](https://bun.sh) / **Node.js ≥ 22.6** (required for `npm test` via `node --test`)

### Quick Start with Mise

```bash
git clone https://github.com/rheatkhs/neostream.git
cd neostream

mise trust
mise install
mise run dev
```

### Quick Start with Bun or npm

```bash
git clone https://github.com/rheatkhs/neostream.git
cd neostream

bun install   # or: npm install
bun run dev   # or: npm run dev
```

The development server starts at `http://localhost:5173`.

### Production Build

```bash
bun run build    # Type-checks with tsc -b and outputs to dist/
bun run preview  # Serves the production build locally
```

---

## Configuration

### CORS Proxy

Many IPTV providers omit `Access-Control-Allow-Origin` headers, causing browsers to block direct playlist or segment requests.

1. Toggle **Route via CORS Proxy** on the landing screen or inside the **Change Source** modal.
2. The default relay endpoint is `https://corsproxy.io/?` (configurable to a custom proxy URL in **Change Source**).
3. Target URLs are automatically URI-encoded when appended to query-based proxy endpoints so stream query tokens remain intact.

### XMLTV EPG

- **Auto-discovery:** If an `#EXTM3U` header includes `url-tvg` or `x-tvg-url`, Neostream fetches and parses the guide automatically.
- **Manual entry:** Provide any XMLTV feed URL in the **XMLTV EPG Feed URL** field.
- Parsed schedules are cached in IndexedDB and matched by `tvg-id`, channel ID, or display name.

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `F` | Toggle Fullscreen |
| `M` | Toggle Mute |
| `↑` / `↓` | Volume Up / Down |
| `←` / `→` | Adjust Brightness & Contrast |

---

## Architecture

```text
neostream/
├── public/
│   └── favicon.svg                 # Application icon
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx          # Top bar with feed/EPG telemetry and source actions
│   │   │   └── Footer.tsx          # Landing page footer
│   │   ├── ui/                     # Reusable controls (Logo, Badge, CorsToggle, GlassInput)
│   │   ├── VideoPlayer.tsx         # HLS.js & native video player, OSD, calibration & tracks
│   │   ├── Sidebar.tsx             # Virtualized channel list, search, categories & favorites
│   │   ├── MobileDrawer.tsx        # Slide-over channel drawer for mobile viewports
│   │   ├── ChangePlaylistModal.tsx # Playlist, EPG & custom CORS proxy modal
│   │   └── CorsErrorModal.tsx      # Recovery dialog for CORS-blocked feeds
│   ├── hooks/
│   │   ├── usePlaylist.ts          # Playlist fetch, TTL cache, local file load & persistence
│   │   ├── useEpg.ts               # XMLTV fetch, IndexedDB hydration & 30s clock tick
│   │   └── useProxy.ts             # CORS proxy state & URL builder
│   ├── utils/
│   │   ├── m3uParser.ts            # M3U parser with deterministic channel IDs
│   │   ├── epgParser.ts            # XMLTV parser & binary-search schedule lookups
│   │   ├── parserWorker.ts         # Web Worker runner wrapper
│   │   ├── parserWorkerEntry.ts    # Module Web Worker entry point
│   │   └── db.ts                   # IndexedDB wrapper with connection reuse & TTL eviction
│   ├── pages/
│   │   ├── LandingPage.tsx         # Source connection page (/)
│   │   └── PlayerPage.tsx          # Main player workspace (/player)
│   ├── App.tsx                     # HashRouter route definitions
│   ├── main.tsx                    # React entry point
│   └── index.css                   # Tailwind v4 tokens & macOS vibrancy styles
├── tests/
│   └── core.test.ts                # Unit tests for M3U, XMLTV, proxy encoding & TTL cache
├── index.html                      # Document shell
├── mise.toml                       # Toolchain & task configuration
├── vite.config.ts                  # Vite + React + Tailwind CSS configuration
├── tsconfig.json                   # TypeScript project references
└── package.json                    # Dependencies & npm scripts
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run preview` | Preview the `dist/` production build locally |
| `npm run lint` | Run Oxlint across the codebase |
| `npm test` | Run unit tests via `node --test tests/*.test.ts` |

---

## Tech Stack

- **UI & Routing:** React 19, React Router 7 (`HashRouter`), Lucide React
- **Language & Tooling:** TypeScript 6, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), Oxlint, Node Test Runner
- **Media & Storage:** HLS.js 1.6, Module Web Workers, IndexedDB, `localStorage`
- **Typography:** System UI (`SF Pro` / `Public Sans`) & Monospace (`SF Mono` / `Fragment Mono`)

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Ensure checks pass before opening a pull request:
   ```bash
   npm test && npm run lint && npm run build
   ```
3. Commit your changes and open a Pull Request.

---

## License

Licensed under the **MIT License**.

## Disclaimer

Neostream is strictly a client-side media player and does not host, store, or distribute any media streams. Users are solely responsible for ensuring that any playlist URLs or streams they load comply with applicable copyright laws and provider terms of service.

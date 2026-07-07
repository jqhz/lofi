# Lofi

A desktop lofi music app built with Electron and TypeScript. Plays curated lofi tracks over aesthetic scene backgrounds with toggleable ambient soundscapes — a focused, distraction-free companion for your second monitor.

## Features

- **5 ambient scenes** with crossfade transitions and subtle CSS animations
- **Shuffled music playback** with 2s crossfade between tracks
- **3 mood playlists** — Chill, Focus, Sleep
- **5 soundscapes** — rain, café chatter, fireplace, fan, waves — each with individual volume
- **Frosted glass UI** with auto-hiding controls
- **Persistent preferences** via electron-store (scene, mood, volumes, window bounds)
- **Global MediaPlayPause** keyboard shortcut support

## Getting Started

```bash
npm install
npm start
```

## Building

```bash
npm run package   # Package without installers
npm run make      # Create platform installers
```

## Project Structure

```
src/
├── main/           # Electron main process + preload
├── renderer/       # UI, components, audio engines
└── shared/         # Shared TypeScript types
assets/
├── scenes/         # Background images
├── music/          # Lofi tracks + tracks.json metadata
└── sounds/         # Ambient sound loops
```

## Adding Your Own Audio

Replace the placeholder files in `assets/music/` and `assets/sounds/` with royalty-free tracks. Update `assets/music/tracks.json` with metadata:

```json
[
  { "file": "track-01.mp3", "title": "Late Night Coffee", "artist": "chillhop", "mood": "chill" }
]
```

See `assets/CREDITS.md` for attribution requirements.

## Tech Stack

- Electron + TypeScript (strict)
- Howler.js for audio
- electron-store for persistence
- HTML/CSS (no React)

## License

MIT

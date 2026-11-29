# KeyFinder

A browser-based music analysis tool that estimates a song's musical key and mode, with Camelot notation, confidence, BPM, waveform playback, and a 12-note chroma profile.

## Features
- Drag-and-drop or file-picker audio upload.
- Local Web Audio API and FFT-based chroma extraction.
- Major/minor key estimation using Krumhansl–Schmuckler profiles.
- Confidence estimate, Camelot code, compatible keys, BPM estimate and chroma visualization.
- Waveform playback controls.
- No API key or remote audio upload required for analysis.

## Stack
React 19, TanStack Start, JavaScript, Vite, Cloudflare Workers tooling, Web Audio API, Tailwind CSS, Radix UI, shadcn/ui, Lucide icons, and Base44 SDK.

## Local development
```bash
npm install
npm run dev
```
For Base44-connected development, install the Base44 CLI, then run `base44 login`, `base44 link`, and `base44 dev`.

## Build
```bash
npm run build
npm run lint
```

## Accuracy
Key and BPM are estimates. Short clips, percussion-heavy tracks, noisy mixes, modal music, key changes, and ambiguous harmony can reduce accuracy. BPM may be interpreted at half-time or double-time.

## Privacy
The key-detection routine analyzes the selected audio locally in the browser; it does not upload the audio file.

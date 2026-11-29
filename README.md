# KeyFinder

<p align="center">
  <a href="https://key-finder-4ecj.vercel.app/"><strong>🚀 Live Demo — Open KeyFinder</strong></a>
</p>

<p align="center">
  <a href="https://key-finder-4ecj.vercel.app/">https://key-finder-4ecj.vercel.app/</a>
</p>

<p align="center">
  <strong>Find the musical key of a track — right in your browser.</strong><br />
  Analyze audio, explore its key and mode, check Camelot compatibility, and inspect its chroma profile.
</p>

<p align="center">
  <a href="https://github.com/daxlerboi/KeyFinder"><img src="https://img.shields.io/badge/Project-KeyFinder-7c3aed?style=for-the-badge" alt="KeyFinder project" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/TanStack-Start-FF4154?style=for-the-badge" alt="TanStack Start" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Audio-Web_Audio_API-0A7B83?style=flat-square" alt="Web Audio API" />
  <img src="https://img.shields.io/badge/Analysis-Client--side-16A34A?style=flat-square" alt="Client-side analysis" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-black?style=flat-square&logo=vercel" alt="Vercel deployment target" />
  <img src="https://img.shields.io/badge/API_Key-Not_required-16A34A?style=flat-square" alt="No API key required" />
</p>

---

## Overview

**KeyFinder** is a browser-based music analysis application that estimates the musical key and mode of an audio track. It is designed for music producers, DJs, remixers, and anyone who wants a quick starting point for harmonic analysis.

Select or drop an audio file into the app to inspect its estimated key, Camelot notation, confidence score, BPM estimate, waveform, and 12-note chroma profile. Audio analysis runs locally in the browser; the selected audio is not uploaded to a remote analysis service.

## Features

- **Audio import** — choose an audio file or drag and drop it into the application.
- **Musical key detection** — estimate the track's key and major/minor mode.
- **Chroma analysis** — inspect the relative strength of the 12 pitch classes.
- **Camelot notation** — view the detected key in Camelot format for DJ harmonic-mixing workflows.
- **Harmonic compatibility** — see related keys that may work for harmonic transitions.
- **Confidence estimate** — get an indication of how strongly the analysis supports the predicted key.
- **BPM estimation** — get an estimated tempo, with the usual possibility of half-time or double-time readings.
- **Waveform and playback** — view the audio waveform and listen while reviewing the analysis.

## Producer toolkit

The analyzer now includes a first set of producer and DJ workflows:

- **Interactive Camelot wheel** — highlights the detected key, relative key, and adjacent harmonic-mixing positions.
- **Two-track compatibility check** — analyze a second audio file locally and compare Camelot compatibility and BPM.
- **Batch analysis** — process up to 20 selected tracks sequentially and export key, Camelot, BPM, confidence, and duration as JSON.
- **Local track library** — save analysis metadata in browser storage, search it, remove entries, and export the library as JSON. Audio files themselves are not stored.
- **Tempo and transposition calculator** — manually correct the displayed tempo, inspect half/double-time readings, and calculate semitone/cents changes to a target key.
- **Light and dark themes** — switch themes from the header; the preference is remembered in the browser.

All of these features use the existing in-browser analysis pipeline. The compatibility result is a Camelot-rule suggestion, not a guarantee that two arrangements will blend well. Key and BPM estimates should be treated as analysis aids and checked by ear.

## Development roadmap

The next planned engineering stages are:

1. **Playback and analysis upgrades:** loop points, playback-rate control, improved tempo/onset analysis, and an actual frequency-spectrum view.
2. **Producer analysis:** beat/downbeat grid, key-over-time visualization, chord estimates, and arrangement/section estimates.
3. **Library and workflow maturity:** richer metadata, CSV export, filtering/sorting, persistence controls, and installable PWA support.
4. **Optional advanced processing:** similarity search and optional stem separation, with clear compute and privacy requirements.

Features in this roadmap are planned work, not claims that they are already implemented.

## How it works

KeyFinder uses browser audio-processing capabilities to analyze the selected track. Its analysis pipeline uses the Web Audio API and frequency-domain information to derive pitch-class/chroma data, then compares the resulting profile against major and minor key profiles using the **Krumhansl–Schmuckler** approach.

The resulting key, mode, confidence, and Camelot value are estimates—not a guarantee of the track's definitive musical key.

## Tech stack

| Area | Technology |
| --- | --- |
| UI | React 19 |
| Application framework | TanStack Start |
| Language | JavaScript (ES modules) |
| Build tooling | Vite 8 |
| Deployment adapter | Nitro |
| Audio processing | Web Audio API, FFT-based analysis |
| Styling | Tailwind CSS |
| UI components | Radix UI and Lucide icons |
| Hosting target | Vercel |

## Getting started

### Prerequisites

- Node.js 20.19+ (or a compatible newer release)
- npm

### Install dependencies

```bash
git clone https://github.com/daxlerboi/KeyFinder.git
cd KeyFinder
npm install
```

### Start the development server

```bash
npm run dev
```

Follow the local URL printed by Vite in your terminal.

### Build for production

```bash
npm run build
```

### Run lint checks

```bash
npm run lint
```

## Deploy to Vercel

KeyFinder is configured as a TanStack Start application using the Nitro Vite plugin.

1. Push the repository to GitHub.
2. In Vercel, select **Add New → Project** and import `daxlerboi/KeyFinder`.
3. Confirm that Vercel detects **TanStack Start** as the framework.
4. Leave the build command and output directory on their automatic defaults.
5. Deploy.

The core audio-analysis feature does not require environment variables or API keys. The repository includes a `vercel.json` framework hint so Vercel can identify the application consistently.

## Environment configuration

The current core audio-analysis workflow does not require API keys or environment variables.

- `.env.example` is the safe template for documenting future environment variables.
- Create a local `.env` only if you add a feature that needs configuration.
- Never commit real API keys, tokens, credentials, or local `.env` files.

## Project structure

The repository contains the TanStack Start application, UI components, audio-analysis logic, styling, and deployment configuration. Generated route files and local build artifacts are excluded through `.gitignore`.

## Accuracy and limitations

Key and tempo detection are inherently approximate. Results can be affected by:

- Very short audio excerpts.
- Percussion-heavy or atonal material.
- Dense arrangements, distortion, and background noise.
- Modal harmony, key changes, or tracks that blend multiple tonal centres.
- Strong bass notes or melodies that emphasize notes outside the main chord progression.

BPM estimators may report half-time or double-time values. Treat the output as a useful analytical starting point and verify it by ear or with another tool when precision matters.

## Privacy

Audio selected for the core analysis is processed in the browser and is not uploaded to a remote audio-analysis service. As with any web application, network requests may still occur for application assets.

## Contributing

Bug reports, feature ideas, and improvements are welcome. When proposing changes to the audio-analysis algorithm, include example tracks or test cases where possible so that results can be compared.

## License

No license has been specified for this repository yet. Unless a license is added, the source remains subject to the default copyright rules; reuse and redistribution are not automatically granted.

---

<p align="center">
  Built for music discovery, harmonic mixing, and the producer workflow.
</p>

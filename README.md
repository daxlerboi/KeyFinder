# KeyFinder

<p align="center">
  <a href="https://key-finder-4ecj.vercel.app/"><strong>Open the live app ↗</strong></a>
</p>

<p align="center">
  <strong>A browser-based key, tempo and harmonic-mixing companion for music producers and DJs.</strong><br />
  Analyze tracks locally, compare harmonic compatibility, organize results and plan pitch changes.
</p>

<p align="center">
  <a href="https://github.com/daxlerboi/KeyFinder"><img src="https://img.shields.io/badge/Project-KeyFinder-7c3aed?style=for-the-badge" alt="KeyFinder" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/TanStack-Start-FF4154?style=for-the-badge" alt="TanStack Start" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Audio-Web_Audio_API-0A7B83?style=flat-square" alt="Web Audio API" />
  <img src="https://img.shields.io/badge/Processing-Client--side-16A34A?style=flat-square" alt="Client-side processing" />
  <img src="https://img.shields.io/badge/Hosting-Vercel-black?style=flat-square&logo=vercel" alt="Vercel" />
  <img src="https://img.shields.io/badge/API_key-Not_required-16A34A?style=flat-square" alt="No API key required" />
  <a href="https://github.com/daxlerboi/KeyFinder/actions/workflows/ci.yml"><img src="https://github.com/daxlerboi/KeyFinder/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
</p>

---

## What is KeyFinder?

KeyFinder is a music-analysis tool for producers, DJs, remixers and curious listeners. Drop in an audio file to estimate its musical key, mode and tempo, then use the producer toolkit to explore Camelot relationships, compare another track, process a batch or save analysis notes in a local library.

The application is designed to keep the core audio workflow on your device. It does not need an account, API key or remote audio-analysis backend.

> **Where are the producer tools?** Upload a track and wait for its analysis to finish. The Producer Tools section appears below the main analysis results; it is not shown on the empty home screen.

**Live app:** https://key-finder-4ecj.vercel.app/

## Features

### Track analysis

- **Audio upload:** choose a supported audio file or drag and drop it into the upload area.
- **Key and mode estimation:** estimate the track's musical tonic and major/minor mode.
- **Camelot notation:** view the detected key in DJ-friendly Camelot format.
- **Confidence indicator:** inspect the analyzer's confidence estimate alongside the predicted key.
- **Tempo estimation:** get an estimated BPM, candidate tempo interpretations, a relative confidence estimate and an automatically aligned beat-grid starting point. Treat these as suggestions and verify by listening.
- **Waveform and playback:** view the track waveform and play or seek through the selected audio.
- **Chroma visualization:** inspect the relative distribution of the 12 pitch classes.
- **Key over time:** compare overlapping 16-second key estimates across the track to spot possible harmonic changes.
- **Alternative key candidates:** inspect the next-best major/minor profile matches when the mix is harmonically ambiguous.
- **Chord progression estimates:** inspect overlapping chroma-template triad estimates as a harmonic guide.
- **Phrase & energy guide:** view beat-grid-aligned 8-, 16- or 32-bar RMS energy blocks for DJ preparation.
- **Transient markers:** inspect lightweight onset-like peaks derived from the RMS novelty envelope.
- **Configurable BPM range:** constrain tempo analysis and choose whether to prefer common full-time DJ tempo readings.
- **Frequency spectrum:** inspect an averaged logarithmic frequency-spectrum snapshot from low to high frequencies.
- **Audio level meters:** view sample peak, RMS and crest factor in dBFS for a quick technical reference (not LUFS).
- **File information:** review audio duration and available file/analysis details.

### Producer tools

These tools appear after a successful track analysis.

| Tool | What it does |
| --- | --- |
| Interactive Camelot wheel | Displays all 24 Camelot positions and highlights the detected key and suggested neighboring/relative positions. |
| Two-track harmonic comparison | Analyzes a second audio file and compares its Camelot relationship and BPM difference with the current track. |
| Batch analysis | Analyzes up to 20 selected audio files sequentially and displays key, Camelot, BPM, confidence and duration where available. |
| Local track library | Saves analysis metadata in this browser, supports searching and removing entries, and exports the library as JSON. |
| Tempo reference calculator | Lets you edit a BPM reference and view half-time, original-time and double-time values. |
| Waveform Studio | Provides an editable BPM-based beat/bar guide, four locally saved hot cues and 4/8/16/32-beat playback loops. The beat grid is an estimate and supports manual offset adjustment. |
| Audio Lab | Provides a dedicated view for the averaged spectrum, sample peak, RMS, crest factor, spectral centroid and relative low/mid/high band magnitudes. Measurements are clearly distinguished from LUFS and true peak. |
| Mix Planner | Ranks tracks already saved in the local library using Camelot distance and BPM difference, with optional half/double-time matching. It does not assess phrase or energy compatibility. |
| Pitch transposition calculator | Calculates a semitone/cents shift and playback-rate ratio from the detected key to a selected target key. |
| Light and dark themes | Switches between light and dark appearance; the preference is remembered in this browser. |
| Spectrum and level panel | Shows an averaged relative spectrum plus sample peak, RMS and crest-factor measurements. |

### Privacy by design

- Audio analysis runs in the browser using the Web Audio API.
- The selected audio is not sent to a remote analysis server by the core workflow.
- The local library stores analysis metadata, not copies of your audio files.
- No API key or account is required for the current feature set.

Application assets still need to load over the network, as with any hosted website.

## How to use it

1. Open the [KeyFinder web app](https://key-finder-4ecj.vercel.app/).
2. Select or drag in an audio file.
3. Wait for key, tempo and chroma analysis to complete.
4. Review the main result, waveform, Camelot card and file information.
5. Scroll down to **Producer Tools** to compare tracks, inspect the Camelot wheel, run a batch, calculate pitch changes or save the result to your local library.
6. Export batch results or your saved library as JSON when needed.

For a two-track comparison, upload the first track on the main screen and use **Upload second track** in the Harmonic Compatibility panel.

## How the analysis works

The application uses browser audio-processing capabilities to derive frequency-domain information, an averaged logarithmic spectrum and a 12-note chroma profile. The estimated chroma distribution is compared with major and minor key profiles using a **Krumhansl–Schmuckler-style key-estimation approach**.

The result is an estimate, not a definitive transcription. Real tracks can contain key changes, modal harmony, ambiguous tonal centers, layered samples and percussion that complicate automatic detection.

Camelot compatibility is a rule-based harmonic-mixing suggestion. It cannot determine whether two arrangements, basslines, melodies or phrases will sound good together.

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19 |
| Application framework | TanStack Start |
| Language | JavaScript (ES modules) |
| Build tooling | Vite 8 |
| Deployment integration | Nitro / Vercel |
| Audio processing | Web Audio API and frequency-domain analysis |
| Styling | Tailwind CSS |
| UI primitives | Radix UI |
| Icons | Lucide React |
| Local persistence | Browser localStorage |

## Run locally

### Requirements

- Node.js 20.19 or newer
- npm

### Install

```bash
git clone https://github.com/daxlerboi/KeyFinder.git
cd KeyFinder
npm install
```

### Development

```bash
npm run dev
```

Open the local URL printed in the terminal.

### Production build

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

## Deployment

The project is configured for Vercel with TanStack Start and Nitro.

1. Import `daxlerboi/KeyFinder` into Vercel.
2. Keep the detected framework and default build settings.
3. Deploy the `main` branch.

The current core feature set does not require environment variables or API keys. See `.env.example` for the repository's environment-variable template. Never commit secrets or a local `.env` file.

## Project layout

```text
src/
  components/
    UploadZone.jsx       # Audio file selection
    KeyHero.jsx          # Main key and tempo result
    WaveformBar.jsx      # Waveform and playback controls
    ChromaVisualizer.jsx # 12-note chroma display
    SpectrumAnalyzer.jsx # Averaged spectrum and sample-level meters
    CamelotCard.jsx      # Camelot key information
    FileSpecs.jsx        # Audio/file details
    ToolkitPanel.jsx     # Producer tools and local library
  lib/
    audioAnalysis.js     # Browser-based audio analysis
  routes/
    index.jsx            # Main application route
    waveform-studio.jsx  # Dedicated waveform preparation route
    audio-lab.jsx        # Dedicated audio diagnostics route
    mix-planner.jsx      # Library-based DJ set planning route
```

## Accuracy, behavior and limitations

Please treat the outputs as production aids rather than ground truth.

- Key detection may be less reliable for short clips, percussion-heavy music, atonal material, distorted audio, dense arrangements or tracks with changing keys.
- A track may emphasize notes outside its overall key, especially in intros, breakdowns, bass drops or sampled sections.
- Tempo detection can return half-time or double-time interpretations. The tempo calculator displays arithmetic alternatives; it does not independently re-detect the beat.
- The two-track panel reports a Camelot-rule relationship and BPM difference. It does not perform beat alignment, phrase matching or an audio mix.
- The pitch calculator reports a theoretical transposition ratio. It does not pitch-shift, time-stretch or export the audio.
- Batch processing is sequential and limited to 20 selected files per run.
- The local library is browser-specific. Clearing site data or using another browser/device can remove or hide saved entries unless you export them first.
- The confidence value is an internal estimate, not a calibrated probability that the detected key is correct.
- The spectrum is averaged across sampled frames and normalized for visual comparison; it is not a live analyzer or calibrated measurement. Peak/RMS values are sample-based dBFS, not integrated LUFS.

## Roadmap

Potential next stages (not implemented features):

- Further tempo/beat tracking validation against a labelled dance-music test set; improve onset features and downbeat/bar-phase estimation.
- Playback upgrades: loop points, playback-rate control, A/B sections and more precise seeking.
- More advanced key-change tracking and a labelled accuracy test set (the current key timeline uses overlapping 16-second chroma windows).
- Chord recognition and chord-progression estimates.
- Track metadata editing, sorting/filtering and CSV export.
- Arrangement/section estimation.
- Installable PWA support and more robust library backup/restore.
- Optional advanced processing such as similarity search or stem separation, with clear performance and privacy trade-offs.

## Audio-analysis research

The design references and implementation decisions behind the current analysis engine are documented in [Audio Analysis Research](docs/audio-analysis-research.md). This distinguishes public documentation research from any future REA-based runtime or binary investigation.

## Contributing

Suggestions, bug reports and pull requests are welcome. For algorithm changes, include representative audio examples or reproducible test cases where possible. Please distinguish measured accuracy from subjective listening impressions.

## License

No open-source license has been added to this repository. Until a license is included, the code remains under default copyright; do not assume permission to reuse, modify or redistribute it.

---

<p align="center">
  Made for music discovery, harmonic mixing and the producer workflow.
</p>

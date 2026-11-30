# Six-project audio-analysis research and implementation

Updated: 2026-11-30

## Scope and honesty about evidence

This investigation covers all six named references. Mixxx, Essentia, aubio and libKeyFinder were inspected through public source repositories and algorithm documentation. rekordbox and Serato are proprietary products: their official manuals and support documentation were analyzed, but their private source code was not available and no binary decompilation is claimed.

KeyFinder is an independently implemented browser application. No source code was copied from these projects. This matters especially because aubio is GPL-3.0-or-later, libKeyFinder is GPL-3.0-or-later, and Essentia is AGPL-3.0-or-later. Any future code reuse or linking needs a deliberate license review.

## 1. Mixxx — analyzer pipeline, beat grid, beat map, key and waveform

Evidence inspected:
- `src/analyzer/analyzerbeats.cpp`
- `src/analyzer/analyzerkey.cpp`
- `lib/qm-dsp/dsp/keydetection/GetKeyMode.cpp`
- Analyzer developer guide and beat-grid/beat-map documentation.

Findings:
- Analysis is a pipeline of independent analyzers that consume decoded audio in chunks, then commit results to track metadata.
- Beat analysis has selectable plugins and preferences for fixed tempo, fast analysis, re-analysis and BPM locking.
- A fixed beat grid is compact (`BPM + first beat position`); a beat map stores each beat position and supports variable-tempo/live material.
- Key and waveform analysis are separate stages. Mixxx can also analyze gain and silence.

Applied to KeyFinder:
- Added detected beat phase/offset and a beat-time sequence to the existing tempo result, then use it to initialize Waveform Studio's grid while preserving a saved manual offset.
- Added transient marker estimates for waveform/analysis workflows.
- Kept the current constant-tempo grid explicit. A true adaptive beat map is still future work; the current `beatTimes` sequence is generated from one tempo and is not a variable-tempo map.

## 2. rekordbox — track preparation, analysis modes, phrase and vocal workflow

Evidence inspected:
- Official rekordbox 6.8.0 manual, "Analysis of music files" and track-analysis preferences.
- Documented analysis choices: BPM/Grid, Key, Phrase and Vocal; Normal and Dynamic modes; auto-analysis on import; optional memory cue at first beat.

Findings:
- rekordbox treats track analysis as a configurable preparation workflow rather than one monolithic key/BPM action.
- Normal analysis targets steady-tempo material with a BPM range; Dynamic mode is intended for tracks whose tempo changes.
- Phrase and vocal-position analysis are distinct outputs and should not be conflated with simple loudness measurements.

Applied to KeyFinder:
- Added a beat-grid-aligned phrase/energy guide with configurable 8-, 16- or 32-bar blocks.
- It measures RMS energy in each block and labels relative energy. It is explicitly a DJ preparation guide, not a trained phrase classifier or vocal detector.
- Vocal-position detection remains deferred; reliable vocal analysis needs a dedicated model or validated signal-processing method and labelled audio.

## 3. Serato DJ — analyze-on-import, BPM range, fixed/flexible beatgrids, library workflow

Evidence inspected:
- Official Serato DJ Pro/iOS analysis settings, Analyze Files, BPM range and Beatgrids support pages.

Findings:
- Serato prepares waveform overviews, key, BPM and beatgrids before performance; it supports analyzing selections, crates and whole libraries.
- BPM-range preferences reduce half/double-time mistakes.
- Fixed grids suit stable electronic tracks; flexible grids suit recordings with tempo variation.
- The downbeat marker anchors bar numbering and downstream beat-aware operations. Manual grid corrections remain important.

Applied to KeyFinder:
- Added user-configurable minimum and maximum BPM in Settings, saved locally and applied to single-track, comparison and batch analysis.
- Added a switch to turn the common full-tempo ranking preference on or off.
- Exposes transient times and retains the editable Waveform Studio beat offset.
- Flexible variable-tempo grids are not yet implemented; don't treat the current fixed grid as equivalent to Serato's flexible grid.

## 4. Essentia — rhythm, tonal, chord and spectral feature extraction

Evidence inspected:
- Algorithm overview and documentation.
- Source for `BeatTrackerMultiFeature` and `ChordsDetection`.
- Essentia documents multi-feature beat tracking (RMS, complex-domain, Mel-flux and beat-emphasis-related onset features), beat confidence, HPCP-based tonal analysis, chords and key/scale extractors.

Findings:
- Robust beat tracking is not just one RMS envelope: combining complementary onset features can improve reliability.
- Chord detection is based on sequences of harmonic pitch-class profiles and is explicitly described by Essentia as experimental/prone to errors.
- Essentia's full tonal/rhythm feature set is much broader than a simple chroma vector.

Applied to KeyFinder:
- Added a lightweight chroma-template major/minor chord timeline from the existing overlapping chroma windows.
- Added a phrase-block RMS energy guide and relative confidence/score displays.
- These are clearly labelled estimates, not Essentia implementations or calibrated probabilities.
- Multi-feature beat tracking, HPCP tuning estimation, loudness descriptors and learned models remain candidates for later measured improvements.

## 5. aubio — onset, pitch and tempo primitives

Evidence inspected:
- Source for `src/onset/onset.c`, `src/tempo/tempo.c` and `src/pitch/pitch.c`, plus the aubio manual.
- aubio uses a phase-vocoder/spectral descriptor pipeline, peak picker, silence threshold, minimum inter-onset interval and optional spectral whitening for onsets.
- Tempo combines onset detection, peak picking and beat tracking; pitch supports multiple estimators including YIN-family, comb-filter and spectral-autocorrelation methods.

Findings:
- Onset detection benefits from spectral descriptors and adaptive peak picking, not only raw amplitude rises.
- Pitch is a separate estimation problem; polyphonic music cannot be represented accurately by one naive frequency peak.

Applied to KeyFinder:
- Added bounded transient markers from the current normalized RMS novelty envelope with local peak and refractory checks.
- These markers are a lightweight heuristic and are not claimed to reproduce aubio's spectral onset algorithms.
- Dedicated pitch tracking and spectral-flux onset detection remain future work.

## 6. libKeyFinder — chromagram, preprocessing and key classification

Evidence inspected:
- `src/keyfinder.cpp`, `src/chromagram.cpp`, `src/keyclassifier.cpp`, plus chromagram, spectral analyser, tone-profile and temporal-window modules.
- libKeyFinder progressively builds a chromagram, performs preprocessing and finalizes the buffered signal, then collapses the chromagram for key classification.
- Its classifier compares rotated major/minor tone profiles using cosine similarity and includes a silence profile. The chromagram uses 72 bands rather than KeyFinder's current 12 pitch classes.

Findings:
- Temporal chroma is useful, not just one global vector.
- A separate silence/no-tonal-content path avoids forcing a musical key on non-tonal material.
- Profile matching should expose ambiguity rather than implying a perfect single answer.

Applied to KeyFinder:
- Added ranked alternative major/minor profile matches alongside the current key result.
- Retained the 12-bin Krumhansl-Schmuckler-style classifier and overlapping key timeline; the algorithm has not been replaced with libKeyFinder.
- A 72-bin HPCP/chromagram implementation, tuning correction and silence/no-key confidence gate are future research tasks.

## Changes in this branch

- Configurable BPM minimum/maximum and full-time ranking preference, persisted in local browser settings.
- Transient marker times from a bounded local-peak detector.
- Ranked alternative key candidates.
- Chroma-template chord timeline.
- Configurable beat-grid-aligned 8/16/32-bar RMS phrase/energy guide.
- New UI panels for key alternatives, chord estimates and phrase energy.
- Automated tests for tempo range and transient markers, in addition to existing tempo/silence/short-clip tests.

## Validation and limitations

- Synthetic pulse tests cover simple stable-tempo signals, not a representative real-world DJ music corpus.
- Tempo and key scores are heuristic relative scores, not calibrated probabilities.
- Chord labels are experimental triad-template estimates.
- Phrase blocks are mathematically aligned to the estimated constant BPM and can drift if the track changes tempo.
- No proprietary rekordbox/Serato source or binary analysis is claimed.
- No code was copied from GPL/AGPL reference repositories. The features above are independent implementations based on public documentation and algorithm concepts.

## Primary sources

- Mixxx analyzer guide: https://github.com/mixxxdj/mixxx/wiki/Developer-Guide-Analysers
- Mixxx analyzer source: https://github.com/mixxxdj/mixxx/tree/main/src/analyzer
- Mixxx beat model: https://github.com/mixxxdj/mixxx/wiki/Beat-and-Bar-Edit-Workflow
- rekordbox manual: https://cdn.rekordbox.com/files/20231201105226/rekordbox6.8.0_manual_EN.pdf
- Serato analysis settings: https://support.serato.com/hc/en-us/articles/14361435885327-Analysis-setting
- Serato analyze files: https://support.serato.com/hc/en-us/articles/14361068095759-Analyzing-Files
- Serato beatgrids: https://support.serato.com/hc/en-us/articles/227626808-Beatgrids
- Essentia algorithms: https://essentia.upf.edu/algorithms_overview.html
- Essentia multi-feature beat tracker: https://github.com/MTG/essentia/blob/master/src/algorithms/rhythm/beattrackermultifeature.cpp
- Essentia chord detection: https://github.com/MTG/essentia/blob/master/src/algorithms/tonal/chordsdetection.cpp
- aubio manual: https://aubio.org/manual/latest/
- aubio onset/tempo/pitch source: https://github.com/aubio/aubio/tree/master/src
- libKeyFinder: https://github.com/mixxxdj/libkeyfinder

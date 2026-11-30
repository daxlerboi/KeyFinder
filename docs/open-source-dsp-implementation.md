# Open-source DSP implementation pass

Updated: 2026-11-30

## Scope

This pass translates public algorithmic ideas from Mixxx, Essentia and aubio into an independent browser-native implementation. No source files were copied or ported. This pass also adds a tuning-corrected 36-bin pitch-class profile inspired by higher-resolution chromagram/HPCP approaches; it remains an independent lightweight browser implementation, not a libKeyFinder or Essentia port.

## Implemented

### Spectral-flux onset envelope

`src/lib/tempoAnalysis.js` now:
- Resamples mono audio to 11.025 kHz to bound CPU cost on phones and low-power laptops.
- Uses 1024-sample Hann-windowed FFT frames with 256-sample hops.
- Calculates positive spectral-magnitude differences (spectral flux), with mild spectral whitening.
- Blends spectral flux with a smaller positive RMS-energy-difference feature.
- Applies local-peak selection and a 90 ms refractory interval to generate transient markers.

This replaces the prior RMS-rise-only onset envelope. It is an independent approximation of the published spectral-flux / peak-picking approach, not an aubio or Mixxx source port.

### Tempo estimation

- Normalized onset-envelope autocorrelation is retained.
- Candidate scoring adds harmonic support at 2x, 3x and 4x the candidate lag to reduce octave/metrical ambiguity.
- Parabolic interpolation refines the selected period.
- Phase search aligns a constant beat grid to onset evidence.
- The result exposes `beatMap` as an explicit ordered beat-position array, currently identical to the constant-tempo grid. It is **not yet a variable-tempo beat map**.

## Research links

- Mixxx analyzer pipeline and beat-grid/beat-map model: https://github.com/mixxxdj/mixxx/wiki/Developer-Guide-Analysers
- Mixxx beat-map implementation: https://github.com/mixxxdj/mixxx/blob/main/src/track/beats.cpp
- Essentia multi-feature beat tracker: https://essentia.upf.edu/reference/std_BeatTrackerMultiFeature.html
- Essentia.js API for the multi-feature tracker: https://mtg.github.io/essentia.js/docs/api/EssentiaExtractor.html
- aubio source: https://github.com/aubio/aubio/tree/master/src

### Silence boundaries inspired by Mixxx

- Added a separate `detectSilenceBounds` module using a 10 ms scan and the documented -60 dBFS amplitude threshold (0.001).
- Analysis results expose the first/last audible boundaries plus leading/trailing silence, and Track Details displays the durations.
- This is a lightweight boundary detector, not a full silence classifier or ReplayGain implementation.

## High-resolution tonal profile

- Each FFT frame estimates a weighted circular tuning deviation from nearby equal-tempered semitones.
- Spectral energy is interpolated into 36 pitch-class bins (three subdivisions per semitone) after tuning correction.
- The 36-bin profile is collapsed into 12 pitch classes for the existing key/chord classifiers; the full normalized profile is also exposed to the UI.
- This is an HPCP-inspired 36-bin chromagram, not Essentia's full HPCP implementation or libKeyFinder's 72-band chromagram. The tuning estimate is heuristic and should be validated against detuned/live recordings.

## Not yet implemented

- True variable-tempo beat-map extraction with local beat-period tracking and manual beat-marker editing.
- Full Essentia-style multi-feature beat tracking (complex-domain difference, Mel-band flux, beat emphasis and information gain).
- Full Essentia HPCP and libKeyFinder-style 72-bin chromagram, plus a calibrated silence/no-key confidence classifier.
- Dedicated pitch tracking and EBU R128 integrated loudness / ReplayGain.
- A labelled real-world test corpus. Synthetic pulse tests are regression checks, not an accuracy benchmark.

## Licensing

The implementation is original JavaScript and does not copy code from GPL/AGPL projects. Before adding a dependency or porting source from aubio, libKeyFinder or Essentia, review the exact license and distribution implications. Public documentation and algorithm concepts are used as research references only.

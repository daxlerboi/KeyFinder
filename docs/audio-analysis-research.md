# Audio-analysis research and implementation notes

## Scope and evidence

This review compares public documentation and open-source analyzer architecture. It is not a claim that proprietary Rekordbox, Serato or Traktor binaries have been decompiled. REA's local MCP server has not yet been connected to the coding environment used for this repository, so no REA runtime or binary evidence is claimed.

The purpose is to identify observable workflows and algorithmic patterns, then implement independent versions that fit KeyFinder's browser-only architecture.

## Reference findings

### Mixxx

Mixxx separates track analysis into analyzers for beats, key, waveform, gain and silence. Its beat model distinguishes a compact constant-tempo grid (BPM plus first-beat position) from a beat map containing individual beat positions. This is a useful architectural boundary: a fixed BPM grid is fast and compact, while a beat map is needed for tempo variation.

Sources:
- https://github.com/mixxxdj/mixxx/wiki/Developer-Guide-Analysers
- https://github.com/mixxxdj/mixxx/wiki/Beat-and-Bar-Edit-Workflow

### Serato DJ

Serato's analysis workflow prepares waveform overviews and can calculate key, BPM and beatgrids in advance. Its documentation exposes a BPM range setting to reduce half/double-time mistakes, supports analyzing selected files or crates, and distinguishes fixed from flexible beatgrid behavior in newer versions.

Sources:
- https://support.serato.com/hc/en-us/articles/14361068095759-Analyzing-Files
- https://support.serato.com/hc/en-us/articles/14361435885327-Analysis-setting
- https://support.serato.com/hc/en-us/articles/17922743137295-Analysis-setting

### Traktor Pro

Traktor's beatgrid uses grid markers, with each marker defining a tempo until the next marker. Multiple markers allow a track to represent tempo changes. The manual also describes BPM-range preferences, automatic downbeat alignment and key-notation choices. Cue points and beatgrid markers are separate concepts.

Sources:
- https://docs.native-instruments.com/ni-tech-manuals/traktor-pro-manual/en/preferences
- https://www.native-instruments.com/fileadmin/ni_media/downloads/manuals/traktor/Traktor-Pro-4-Manual-English-170724.pdf

### rekordbox

rekordbox documents Normal and Dynamic analysis modes and separate analysis options for BPM/grid, key, phrase and vocal positions. It can also set a memory cue at the first beat. These features show a broader preparation workflow than key/BPM alone.

Source:
- https://cdn.rekordbox.com/files/20231201105226/rekordbox6.8.0_manual_EN.pdf

### Music-information-retrieval algorithms

Essentia's rhythm extraction combines onset/periodicity features and can return beat positions and confidence. librosa describes a three-stage beat-tracking process: measure onset strength, estimate tempo from onset correlation, then choose beat positions consistent with the tempo. These references informed the shape of KeyFinder's independent lightweight tempo estimator; they are not copied implementations.

Sources:
- https://essentia.upf.edu/tutorial_rhythm_beatdetection.html
- https://librosa.org/doc/main/api/generated/librosa.beat.beat_track.html
- https://github.com/aubio/aubio

## Changes implemented in this branch

- Added a browser-safe tempo-analysis module using an RMS onset envelope, normalized autocorrelation, sub-frame lag refinement and phase alignment.
- Retained several tempo interpretations and added a DJ-oriented preference for full-tempo readings; the Waveform Studio lets the user choose among candidates.
- Added beat offset and beat timestamps to the analysis result, and uses the detected phase to initialize the Waveform Studio grid unless a saved manual offset exists.
- Added a key-over-time timeline from overlapping 16-second windows with an 8-second step, reusing the chroma FFT pass rather than decoding and analyzing the track again.
- Fixed short-clip frame padding and waveform peak bucketing edge cases.
- Changed the static logarithmic spectrum to average FFT energy across each band instead of sampling a single bin.
- Added deterministic synthetic tempo tests and included them in CI.

## Deliberately not implemented yet

- A variable-tempo beat map or adaptive multi-marker grid. The current grid is constant-tempo; the key timeline is not a beat tracker.
- Phrase, vocal-position or energy analysis. These need separate validated models/features and representative labelled test material.
- LUFS, true-peak or broadcast loudness metering. Current peak/RMS metrics remain sample-based dBFS.
- Commercial-product binary inspection or runtime tracing. This requires REA installed and connected locally, plus lawful access to the target application and any required analysis provider.

## Validation caveats

Tempo confidence and key confidence are heuristic relative scores, not calibrated probabilities. Synthetic tests verify deterministic behavior on simple pulse trains, silence and short clips; they do not establish accuracy on real mixed music. Before relying on results for performance, compare against a labelled set spanning house, hard house, garage, techno, drum and bass, breaks, live drums, intros, breakdowns and tempo changes.

## Source and licensing boundary

KeyFinder currently has no repository license file. This branch uses independent implementations and public documentation as design references; it does not copy proprietary application code or port code from the referenced open-source projects.

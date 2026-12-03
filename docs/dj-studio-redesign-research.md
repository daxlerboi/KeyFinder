# KeyFinder DJ workflow redesign research

Date: 2026-11-30

## Source review

This implementation is an independent UI/UX translation of public, inspectable ideas. It does not copy project source, assets, or proprietary product code.

| Reference | Public source area inspected | Applied design/workflow idea |
|---|---|---|
| Mixxx | Key detection implementation and waveform/deck UI | Explicit beat/bar hierarchy, track-analysis context, technical controls separated from collection management |
| openDJ | Slint library, deck, waveform and theme components | Dense track metadata columns, persistent workspace navigation, session state, compact DJ-oriented visual hierarchy |
| xwax | Cue-point and library indexing modules | Cue-first workflow, quick track search, collection-oriented controls |
| Essentia | KeyExtractor and RhythmExtractor2013 | Surface key confidence and analysis measurements as diagnostics; do not imply the browser implementation is a full Essentia port |
| aubio | Public onset/tempo concepts and API documentation | Keep transient markers distinct from beat-grid markers and allow manual beat-grid correction |
| libKeyFinder | Public project and algorithm documentation | Keep pitch-class/key analysis separate from deck preparation UI; do not copy GPL implementation code |
| REA | Official README, quick start, CLI and evidence model | Use evidence-first investigation; distinguish observed behavior from inference and unknowns |

## Changes in this branch

- Replaced the top-only navigation with a persistent responsive studio sidebar and active workspace state.
- Added a session status card and route-aware page heading.
- Upgraded the local track library to a sortable table with multi-selection, bulk removal and selected-track export.
- Added a waveform lane to Waveform Studio using the existing analyzed peak data, with beat/bar grid overlays, hot-cue markers, and 10 ms beat-offset nudging.
- Preserved the current browser-only audio analysis and existing file-picker / drag-and-drop entry points.
- Kept the implementation dependency-light and usable on mobile devices.

## REA execution status — important limitation

REA is designed to inspect shipped application targets, not to replace ordinary source-code review of public repositories. Its official quick start documents the setup command and the analyze-javascript-application CLI. Website inspection additionally requires a Chrome-family browser; native binary decompilation requires a supported analysis provider such as Ghidra, IDA, Hopper or Kuna.

**REA has not been executed against Mixxx, rekordbox, Serato, openDJ, or the KeyFinder production website in this branch.** The connected session has GitHub source access but no originating browser context or local Termux/OpenCode REA MCP session. An attempt to provision an isolated execution sandbox was rejected by the compute provider with HTTP 402. It would be misleading to label the source review above as an actual REA runtime reverse-engineering pass.

The user can run the official REA CLI locally against an extracted JavaScript/Electron application. For website/runtime inspection, connect the REA MCP server to an agent with browser access and investigate the specific pages and interactions. Proprietary apps must only be inspected where the user has lawful access and authorization.

## Licensing and provenance

The work in this branch is original UI code and uses public behavior/design concepts as references. No GPL/AGPL source was copied into KeyFinder. Before porting any implementation code or adding a dependency from Mixxx, xwax, aubio, libKeyFinder or Essentia, review the exact license and distribution obligations. rekordbox and Serato remain proprietary; only public documentation and observable workflows are appropriate references here.

## Validation still required

Run lint, tests and a production build on the branch, then inspect the deployed preview at desktop and mobile widths. The waveform visualization is a rendering of the existing peak envelope and estimated constant-tempo grid; it is not a variable-tempo beat map or a full DJ deck engine.
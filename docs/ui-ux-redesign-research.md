# KeyFinder Pro Studio UI/UX Research

## Scope

This redesign is an independent implementation for KeyFinder. It uses public product documentation and source-level observations to inform information architecture and interaction priorities. It does not copy Mixxx assets, skin files, source code, proprietary UI assets, or branding.

## REA workflow and limits

[REA](https://github.com/morluto/rea) is an MIT-licensed reverse-engineering toolkit and MCP/CLI workflow. Its documented approach is evidence-first: inspect a target, trace the relevant implementation or runtime behaviour, record evidence and unknowns, then implement and test an independent equivalent.

REA supports static JavaScript/Electron inspection and multiple native analysis providers. A local REA MCP session and target application binaries were not available in this GitHub-only implementation session, so this change does not claim a completed REA runtime trace or binary decompilation. The REA repository and documented workflow were inspected; the UI decisions below are based on public Mixxx documentation and the current KeyFinder source.

## Open-source DJ workflow references

### Mixxx

Public Mixxx documentation and source are useful for DJ-oriented information architecture:

- Configurable skins support different layouts and use cases.
- The UI separates waveform, decks, library, settings and other working sections.
- Waveform overview is treated as a high-value visual navigation surface.
- Track information, BPM, key, beat markers and library controls are presented as operational context.
- The interface supports full, compact and mini deck densities, reflecting different screen sizes and task focus.
- The Mixxx 3.0 redesign explicitly prioritizes customization, accessibility and lightweight/touchscreen devices.

Sources:
- https://github.com/mixxxdj/mixxx/wiki/Creating-Skins
- https://manual.mixxx.org/2.5/en/chapters/user_interface.html
- https://mixxx.org/news/2025-08-06-qml-project/index.html

## Design decisions applied to KeyFinder

- Establish a stronger visual hierarchy for the workspace, primary navigation and analysis content.
- Increase the usable desktop canvas while retaining a compact mobile layout.
- Improve the studio shell with a translucent sticky top bar, more legible navigation states and clearer brand treatment.
- Give the dashboard a more distinctive visual focal point and more deliberate module-card hierarchy.
- Use layered but restrained accent lighting, subtle depth and consistent rounded surfaces rather than decorative clutter.
- Preserve light/dark theme variables and reduced-motion support.
- Keep existing routes, audio-analysis components, upload/select and drag/drop interactions, and local-only processing intact.

## Explicitly not implemented or claimed

This UI pass does not add live two-deck playback, a hardware mixer, real-time beatmatching, or new analysis algorithms. It is a visual and information-architecture refresh of the existing analysis and DJ-preparation application. These functions require separate product and engineering work.

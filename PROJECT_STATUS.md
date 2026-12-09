# Project status

## v0.4.0 — Media Engine

60 working tools. Added 12 audio tools and three video tools, native codec detection, playable previews, measurable progress, and cleanup on cancellation.

Lint, strict TypeScript, 43 unit/integration tests, 48 browser tests and the production build passed. Tests verified PCM sample values, rates, lengths, duration, frame and contact sheet dimensions, malformed inputs, worker termination and retry. The shell JavaScript was 88.85 kB gzip in Vite’s build report.

Audio edits export PCM16 WAV. Video exports are static PNGs. Browser codecs and device memory determine which inputs work. Native decoders use local Blob URLs and the audio worker receives transferable buffers. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.4.0` on `main`. Next milestone is File Vault with archive verification, Web Crypto and the expanded Privacy Center.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

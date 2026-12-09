# Handoff

The latest verified checkpoint is `v0.4.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added 12 audio tools and three video tools, native codec detection, playable previews, measurable progress, and cleanup on cancellation. Lint, strict TypeScript, 43 unit/integration tests, 48 browser tests and the production build passed. Tests verified PCM sample values, rates, lengths, duration, frame and contact sheet dimensions, malformed inputs, worker termination and retry.

Audio edits export PCM16 WAV. Video exports are static PNGs. Browser codecs and device memory determine which inputs work. Native decoders use local Blob URLs and the audio worker receives transferable buffers. npm reported zero production dependency vulnerabilities.

Next milestone is File Vault with archive verification, Web Crypto and the expanded Privacy Center. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

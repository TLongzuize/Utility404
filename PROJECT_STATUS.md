# Project status

## v1.0.0 — Freedom

121 working tools. Completed the local release build, separate Web/PWA, self-hosted, source and offline-resource packages, a manual Pages deployment workflow, and runtime license notices.

Lint, strict TypeScript, 101 unit/integration tests, 100 browser tests and the production build passed. The cross-browser suite verified real outputs, layouts from 320 to 1440 pixels, keyboard and theme behavior, selected axe checks, local storage deletion, offline packs, and worker updates. Desktop startup measured 186 ms median. The constrained profile measured 505 ms. The shell JavaScript was 99.31 kB gzip in Vite’s build report.

OCR, Office conversion and video transcoding remain deferred. Media codecs are browser-dependent, and some detailed Vietnamese UI uses English fallback. The privacy and security checks passed. npm reported zero known vulnerabilities in the full audit, and the build copied notices for 42 runtime packages.

Git checkpoint `v1.0.0` on `main`. Future work can broaden codec, localization and physical-device coverage. See [release readiness](RELEASE_READINESS.md).

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

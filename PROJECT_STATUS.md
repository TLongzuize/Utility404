# Project status

## v0.9.0 — Offline Revolution

121 working tools. Added an installable PWA, scoped offline shell, optional PDF and full-engine packs, cache and update controls, and English and Vietnamese catalog navigation.

Lint, strict TypeScript, 100 unit/integration tests, 96 browser tests and the production build passed. Browser tests verified cold offline reload, worker-based PDF rendering offline, selective cache deletion, a subdirectory deployment, worker updates and selected WCAG axe checks. The shell JavaScript was 104.10 kB gzip in Vite’s build report.

Browser installation controls vary by platform. Vietnamese uses English fallback for some advanced fields, descriptions and engine messages. The service worker caches only build assets and the shell. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.9.0` on `main`. Next milestone is Freedom, covering release verification, benchmarks and distribution.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

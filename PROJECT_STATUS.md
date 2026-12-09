# Project status

## v0.8.0 — Automation

121 working tools. Added the visual workflow builder, versioned JSON import and export, six presets, saved workflows, compatibility checks, batch execution and cancellation.

Lint, strict TypeScript, 100 unit/integration tests, 80 browser tests and the production build passed. Verified actual PDF and CSV output, import roundtrips, rejected fields and formats, step reordering, and abort behavior. The shell JavaScript was 98.15 kB gzip in Vite’s build report.

Workflow steps are limited to an explicit compatible tool set. The current run stops when its tab closes or a step fails. Definitions are data validated against a registered tool allowlist. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.8.0` on `main`. Next milestone is Offline Revolution with PWA installation, offline packs, Vietnamese localization and accessibility checks.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

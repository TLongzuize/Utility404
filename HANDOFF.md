# Handoff

The latest verified checkpoint is `v0.8.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added the visual workflow builder, versioned JSON import and export, six presets, saved workflows, compatibility checks, batch execution and cancellation. Lint, strict TypeScript, 100 unit/integration tests, 80 browser tests and the production build passed. Verified actual PDF and CSV output, import roundtrips, rejected fields and formats, step reordering, and abort behavior.

Workflow steps are limited to an explicit compatible tool set. The current run stops when its tab closes or a step fails. Definitions are data validated against a registered tool allowlist. npm reported zero production dependency vulnerabilities.

Next milestone is Offline Revolution with PWA installation, offline packs, Vietnamese localization and accessibility checks. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

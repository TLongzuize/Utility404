# Handoff

The latest verified checkpoint is `v0.9.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added an installable PWA, scoped offline shell, optional PDF and full-engine packs, cache and update controls, and English and Vietnamese catalog navigation. Lint, strict TypeScript, 100 unit/integration tests, 96 browser tests and the production build passed. Browser tests verified cold offline reload, worker-based PDF rendering offline, selective cache deletion, a subdirectory deployment, worker updates and selected WCAG axe checks.

Browser installation controls vary by platform. Vietnamese uses English fallback for some advanced fields, descriptions and engine messages. The service worker caches only build assets and the shell. npm reported zero production dependency vulnerabilities.

Next milestone is Freedom, covering release verification, benchmarks and distribution. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

# Handoff

The latest verified checkpoint is `v0.7.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added a shared temporary file workspace, batch transfer, sequential background jobs, optional IndexedDB saves, undo for temporary removals and reusable option presets. Lint, strict TypeScript, 96 unit/integration tests, 72 browser tests and the production build passed. Verified image-to-PDF transfer, result bytes, queue completion, history clearing, and only consented files surviving reload across desktop and mobile browsers.

Saved files and transient work still depend on browser quota and available memory. Queue jobs run inside the current tab. Secrets and file contents are excluded from automatic persistence. WebKit stores copies as byte buffers. npm reported zero production dependency vulnerabilities.

Next milestone is Automation with validated declarative workflows. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

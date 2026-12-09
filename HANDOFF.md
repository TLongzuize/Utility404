# Handoff

The latest verified checkpoint is `v0.6.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added 41 tools for structured data, formatting, regex, diffs, Markdown, QR codes, design and calculation. Large parsers and editors remain lazy. Lint, strict TypeScript, 96 unit/integration tests, 64 browser tests and the production build passed. Verified JSON token preservation, CSV quoting, XML and YAML validation, UTF-8 QR roundtrips, calendar math and the restricted Markdown preview across the unit and browser suites.

The JWT inspector decodes unverified claims. XML DTDs and network-capable preview elements are unsupported. Native numeric calculations use JavaScript floating-point values. Markdown HTML is sanitized before display and regex processing has a cancellable worker and time budget. npm reported zero production dependency vulnerabilities.

Next milestone is Connected Workspace with file transfer, queues and optional file saving. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

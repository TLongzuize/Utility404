# Handoff

The latest verified checkpoint is `v0.3.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added 15 PDF utilities for page operations, editing, image export, text extraction and simple forms. Added self-hosted PDF.js resources and a nested worker for PDF parsing. Lint, strict TypeScript, 40 unit/integration tests, 32 browser tests and the production build passed. Verified text extraction, glyph rendering, real PNG dimensions, PDF structure, form values, geometry and rejection of unsupported documents across the unit and browser suites.

Encrypted PDFs, XFA, OCR and general Office conversion are deferred. Page assembly rejects complex features it cannot preserve. PDF previews render pixels without initializing PDF scripting. npm reported zero production dependency vulnerabilities.

Next milestone is Media Engine with native codec diagnostics and worker-based audio operations. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

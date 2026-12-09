# Handoff

The latest verified checkpoint is `v0.2.0` on `main`. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Added 15 raster utilities, sequential worker batches, previews, size comparison, output naming and ZIP export. Lint, strict TypeScript, 35 unit/integration tests, 24 browser tests and the production build passed. Chromium, mobile Chromium, Firefox and WebKit verified all image tools, valid output signatures, resized dimensions, ZIP contents and recovery from malformed input.

Animated images and SVG are outside this release. WebP encoding depends on the browser. Re-encoding drops source metadata except when exact bytes are exported. Signature checks reject mismatched image content. npm reported zero production dependency vulnerabilities.

Next milestone is Document Lab with PDF rendering, page management and export. See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

# Project status

## v0.2.0 — Pixel Workshop

30 working tools. Added 15 raster utilities, sequential worker batches, previews, size comparison, output naming and ZIP export.

Lint, strict TypeScript, 35 unit/integration tests, 24 browser tests and the production build passed. Chromium, mobile Chromium, Firefox and WebKit verified all image tools, valid output signatures, resized dimensions, ZIP contents and recovery from malformed input. The shell JavaScript was 85.64 kB gzip in Vite’s build report.

Animated images and SVG are outside this release. WebP encoding depends on the browser. Re-encoding drops source metadata except when exact bytes are exported. Signature checks reject mismatched image content. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.2.0` on `main`. Next milestone is Document Lab with PDF rendering, page management and export.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

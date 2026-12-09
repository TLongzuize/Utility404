# Utility404 v1.0.0 release readiness

## Catalog

| Category | Stable tools |
| --- | ---: |
| PDF | 15 |
| Image | 15 |
| Audio | 12 |
| Video | 3 |
| File and archive | 13 |
| Developer | 22 |
| Text | 12 |
| Security and privacy | 9 |
| Web and design | 10 |
| Calculators | 10 |
| **Total** | **121** |

The stable catalog includes local file processing, an optional persistent workspace, a sequential processing queue, six workflow presets, an installable shell, optional offline engines, and English and Vietnamese navigation. The workflows in [WORKFLOWS.md](WORKFLOWS.md) describe their supported inputs and compatibility rules.

## Support boundaries

- **Fully implemented within declared formats.** Core raster operations, basic PDF page assembly and overlays, PCM audio edits, local ZIP, file integrity and AES-GCM encryption, developer utilities, QR codes and calculators.
- **Browser-dependent.** WebP encoding, non-WAV audio decoding, native video decoding, Web Crypto secure contexts, and PWA installation controls. Video tools export frames and contact sheets as PNG.
- **Partial coverage.** PDF rendering and extraction depend on document structure and fonts. Page assembly rejects interactive or tagged PDFs it cannot safely preserve. Form handling covers common AcroForm fields. Vietnamese covers catalog names and common interface controls. Advanced options and some tool messages remain in English.
- **Deferred or unsupported.** OCR, PDF password operations, Office conversion, arbitrary SVG or GIF transformations, video transcoding and editing, audio tag editing, encrypted ZIP, RAR and 7z. These capabilities are outside the stable catalog.
- **Experimental.** The release exposes no experimental tools.

## Preliminary name search

On 2026-12-09, an exact-name GitHub search found repositories named Utility404 under two existing owners. npm returned no exact-name package results. Trademarkia’s indexed search returned “No results” for Utility404. The official USPTO search page uses a browser challenge and was consulted as a primary search resource. The preliminary search leaves the name’s legal status unresolved.

[GitHub name search](https://github.com/search?q=Utility404%20in%3Aname&type=repositories) · [npm name search](https://www.npmjs.com/search?q=Utility404) · [Trademark directory search](https://www.trademarkia.com/search/trademarks?q=utility404) · [USPTO trademark search](https://tmsearch.uspto.gov/search/search-information)

## Verification

A clean `npm ci`, lint, strict TypeScript, 101 unit and integration tests, 100 browser tests and the production build passed. Browser runs used desktop Chromium, Pixel 7 Chromium emulation, Firefox and Playwright WebKit. The release checks covered 320 px, 768 px and 1440 px layouts, keyboard navigation, both themes and selected axe WCAG 2.2 checks. Physical-device and manual assistive-technology results remain pending.

The suite checked output bytes and structure for images, PDF, WAV, ZIP and encrypted files, malformed inputs, cancellation, saved-file deletion, preview sanitization, and offline reload and update behavior. An additional private-preview smoke test installed the all-engine pack and formatted CSS after disconnecting. npm reported zero known advisories in the full dependency audit. The build copied notices for 42 installed runtime packages. The README and security policy describe the trust model and hosting requirements.

## Performance

The v1.0.0 production shell contained 98,387 gzip bytes of entry JavaScript and 6,832 gzip bytes of CSS. Processing engines are loaded separately.

| Headless Chromium profile | Cold navigation to visible heading | Resize six 800 × 600 WebPs to 400 × 300 PNG | Main-page JS heap after resizing | Largest animation-frame gap during the job |
| --- | ---: | ---: | ---: | ---: |
| Desktop viewport, default CPU and heap | 186 ms | 250 ms | 4.8 MiB | 17 ms |
| 390 px viewport, 4× CPU throttling, 128 MiB V8 old-space cap | 505 ms | 374 ms | 6.2 MiB | 50 ms |

Values are medians of three local runs using Chromium 159.0.8154.6. One constrained run recorded a 317 ms frame gap. The heap figure covers the main page's JS heap. Worker heaps and native image allocations fall outside that measure. Run `npm run build` and `npm run benchmark` to repeat the measurements.

## Distribution

The local Git release follows all ten version milestones from v0.1.0 through v1.0.0. The [changelog](CHANGELOG.md) records the scope and verification of each checkpoint. The web/PWA bundle, self-hosted package, source archive and two offline resource packs are packaged separately with SHA-256 checksums. The manual GitHub Pages workflow is available for an authorized publication. [Self-hosting guide](SELF_HOSTING.md)

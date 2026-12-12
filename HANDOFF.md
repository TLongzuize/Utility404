# Maintainer handoff

Continue stable release verification on `redesign/utility404-studio`, based on `v1.0.0-r4` at `f95aaf3d8d23500e597659d8dccafcbe784bbdab`. Resolve the exact candidate commit with `git rev-parse 'v1.0.0-r8^{commit}'` or read the extracted Web/PWA RELEASE.json. Keep all prior tags intact. The previous audit branch is `audit-remediation`. The original `v1.0.0` tag points to `b5b70611587bf22cf5bc666e12666ec56d24f141`. Check the current revision with `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD`. The [audit report](AUDIT_REMEDIATION.md) has the issue-level checks and release status.

Utility404 and its 121 tools take version `1.0.0` from the package metadata. The candidate archives are under `release/v1.0.0-r8/`. See [project status](PROJECT_STATUS.md) for the findings, test results and verification limits. Keep the original R2, R3, R4, R5, R6 and R7 archives for upgrade replays.

## R8 stable candidate

R8 builds on R7 at `996cb40ee35cfdb44f6c2d9283503d74ca870121`. The browser may expose a service worker getter that throws. Preserve the guarded access in `src/app/OfflineProvider.tsx`, the retry path and the registration deadline. Keep service worker cache names scoped to the build and project path. Consume each shell response as it arrives to avoid exhausting HTTP/1.1 connections. Test interruption, retry and stale messages in `tests/e2e/offline.spec.ts`.

Extract the R7 Web/PWA ZIP and set `UTILITY404_UPGRADE_FROM` to its directory before the full browser run so that the upgrade test runs. After the production build, use the following additional checks from the repository root.

```sh
for profile in chromium mobile firefox webkit
do
  node scripts/verify-catalog.mjs "release/catalog-$profile.json" dist "$profile" || exit 1
done
node scripts/verify-catalog.mjs release/catalog-offline.json dist chromium --offline
node scripts/audit-layout.mjs release/layout
node scripts/review-layout.mjs release/layout-plus
```

The catalog run uses synthetic files and built-in samples, monitors browser HTTP requests and checks downloads. The offline run installs all engines and reloads after disconnecting the browser context. Keep the generated evidence under `release/stable-review/` separate from the source archive. The next release step is verification on physical devices and an approved HTTPS project path. Wait for explicit owner approval before publishing or deploying.

## R7 offline review

Base commit `40a9b20cc3bb3d82348b85b7131a1cc523238c4a` is the R6 review. Inspect `scripts/build-offline.mjs` and `scripts/service-worker.js` when changing entry chunks. Check the selection of self-contained tools in `src/app/ToolPage.tsx` before adding dynamic imports. Keep the previous `#/privacy?section=offline` link working alongside `#/settings?section=offline`.

Use an extracted R6 Web/PWA ZIP for `UTILITY404_UPGRADE_FROM`. Run the full lane below with this variable set. Use `npm run test:e2e -- tests/e2e/offline.spec.ts tests/e2e/studio.spec.ts` for focused checks. Review evidence lives under `release/offline-review/`. Verify the public path and mobile browser storage retention on physical devices after obtaining approval.

## Studio icons

The R6 review extends R5 (`6616dac87c96a1f96c92034dd6958d3646b67901`). Keep one tool symbol per manifest ID. Use `ToolIcon` for tools and `Sprite` for navigation and categories. Small action icons inherit the control color in `src/app/icons.tsx`. Keep visible labels or accessible names on the parent controls. To regenerate the asset and verify that it matches a clean checkout, run

```sh
node scripts/studio-icons.mjs
git diff --exit-code -- public/assets/sprites.svg
npm test -- tests/integration/release.test.ts
npm run build
npm run test:e2e -- tests/e2e/studio.spec.ts
```

Edit the category artwork in `scripts/studio-categories.svg` and the tool and navigation marks in the generator. R6 review evidence lives in `release/icon-review/`. After packaging, use the two-directory replay below.

## Studio handoff

Review [design decisions and measured results](DESIGN_REVIEW.md) before changing the visual system. The shell, discovery and interaction styles are under `src/styles`. The two landscape PNGs and original SVG sprites live in `public/assets`. The optional art generator in `scripts/studio-landscape.mjs` requires ImageMagick. It is outside the build. Tool names are in `src/app/vi-names.ts` for bilingual lookup. The larger translation tables load on demand. Do not change retained workflow keys, saved file stores or the allowlist in the service worker to fix a visual issue.

The original R5 review evidence lives outside Git under `release/studio-review/`. Regenerate after a production build with the following commands, substituting the path to an extracted R4 Web/PWA package.

```sh
node scripts/review-capture.mjs release/studio-review/before /path/to/r4
node scripts/review-capture.mjs release/studio-review/after
node scripts/audit-layout.mjs release/studio-review/layout
node scripts/review-layout.mjs
node scripts/review-performance.mjs /path/to/r4
```

Next, verify with real devices and assistive technology, then repeat the packed upgrade on an approved HTTPS origin. Obtain explicit owner approval before publishing or deploying. See the latest results in [project status](PROJECT_STATUS.md).

## Verification

Run a focused lane while editing. Run the full lane at a checkpoint.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
npm audit
```

The Playwright suite serves the production build. For a quick browser replay after building, use `npm run test:e2e -- --project=chromium tests/e2e/stabilization.spec.ts` or substitute a relevant suite below. Vitest accepts a specific path after `npm test --`. The Cloud test environment has supplementary WebKit libraries in the Playwright cache and runs with `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`. A clean host should install the Playwright system dependencies and allow normal validation.

| Area | Manifests and processors | Representative verification |
| --- | --- | --- |
| Text and foundation developer tools | `tools/manifests.ts` and `tools/foundation.ts` under `src/` | `tests/unit/foundation.test.ts`, `tests/e2e/foundation.spec.ts` |
| Structured data, code, calculators and design | `src/tools/extra-manifests.ts`, `extras.ts`, `developer.ts`, `calculators.ts`, `design.ts` | `tests/integration/extras.test.ts`, `tests/e2e/extras.spec.ts` |
| JPEG, PNG and static WebP | `src/tools/image-manifests.ts`, `image.ts`, `src/engine/raster.ts` | `tests/e2e/image.spec.ts`, `discovery.spec.ts`, `stabilization.spec.ts` |
| PDF, searchable text and page render | `src/tools/pdf-manifests.ts`, `pdf.ts`, `pdf-render.ts` | `tests/integration/pdf.test.ts`, `tests/e2e/pdf.spec.ts`, `stabilization.spec.ts`, `offline.spec.ts` |
| PCM WAV and native decoding | `src/tools/media-manifests.ts`, `audio.ts`, `src/engine/native-audio.ts` | `tests/integration/audio.test.ts`, `tests/e2e/media.spec.ts` |
| Video properties, PNG frames and contact sheets | `src/tools/media-manifests.ts`, `video.ts` | `tests/e2e/media.spec.ts` with timestamp-aware WebM and available H.264 MP4 |
| Files, ZIP and privacy tools | `src/tools/file-manifests.ts`, `files.ts`, `archives.ts`, `file-security.ts`, `src/engine/crypto.ts` | `tests/integration/files.test.ts`, `archive.test.ts`, `tests/e2e/vault.spec.ts` |
| Workspace, workflow JSON v1 and manifests | `src/engine/workspace.ts`, `workspace-db.ts`, `workflow.ts`, `src/tools/registry.ts` | `tests/integration/registry.test.ts`, `workflows.test.ts`, `tests/e2e/workflows.spec.ts`, `workspace.spec.ts` |
| Shell, offline resources and package provenance | `scripts/build-offline.mjs`, `service-worker.js`, `artifacts.mjs`, `verify-artifacts.mjs` | `tests/integration/release.test.ts`, `tests/e2e/offline.spec.ts`, packed root and prefix smoke checks |

Check manifest formats, browser support and limits before adding a catalog entry. Browser codecs determine which compressed recordings and videos decode. Video export produces PNGs. WebP encoding varies by browser. Page assembly rejects PDFs with interactive or structured content and encrypted inputs. The watermark subsetter receives the bundled font only. ZIP extraction accepts unencrypted entries and uses path, expansion and CRC guards. AES-GCM operates on authenticated, local buffers. Review [security](SECURITY.md) and [privacy](PRIVACY.md) when a change touches these paths.

## Release and offline checks

From the clean candidate tag, run `npm run release:packages -- v1.0.0-r8`. The script installs from the Git source ZIP, builds, verifies the archive contents and checks the extracted root and subdirectory in headless Chromium. The output directory contains the ZIPs, SHA-256 manifest, build and Git provenance, and package verification. Run `node scripts/verify-artifacts.mjs release/v1.0.0-r8` to replay archive verification. See [self-hosting](SELF_HOSTING.md) for the local server and deployment response headers.

To replay the R7-to-R8 update or earlier updates, extract each web/PWA ZIP into its own directory. Point both variables to those directories and run the browser test:

```sh
UTILITY404_UPGRADE_FROM=/path/to/extracted-old UTILITY404_UPGRADE_TO=/path/to/extracted-new \
  npm run test:e2e -- tests/e2e/offline.spec.ts -g 'Packed PWA upgrade'
npm run test:e2e -- --project=webkit -g red-blue-vfr --workers=1 --repeat-each=20
```

An update replaces build-specific caches. Reinstall the optional PDF pack under Settings → Advanced settings after activation to restore offline PDF rendering. Saved workflow definitions and workspace data are stored separately.

In the app, confirm offline shell availability, install the PDF pack, and reload offline into JSON Formatter and PDF Page Preview. Check cache deletion and verify the shell stays available. The Playwright offline suite exercises interrupted installation, retry and consecutive updates. Run `node scripts/audit-layout.mjs` for the 10-viewport comparison. Run `node scripts/benchmark.mjs` for machine-readable timing and memory observations.

## Physical device checks

Run on a mid-range Android phone, an older laptop, and an iPhone or iPad with Safari. Record model, built-in memory, OS, browser version, power mode, viewport, network and sample count. Repeat in a fresh profile and after the assets are cached.

1. Check Home, palette, Workflow Builder and PDF Merge in both themes and in EN and VI. Use the physical software keyboard, focus traversal and touch controls in portrait and landscape.
2. Install the shell and PDF pack, reload with radios off, render a PDF page and reopen a saved workflow. Clear the pack, retry an interrupted installation and verify an update under the intended deployment prefix.
3. Run six test image resizes and the synthetic 5 MP resize. Record elapsed time, representative frame gaps and any worker or native memory readings with the measuring tool named. Cancel a job, try a smaller input, and verify the retry output bytes.
4. Export frames at 0.5, 1.4 and 1.8 seconds from the synthetic red/blue fixture. Check colors, tile ordering and the two-tile sheet. Record unavailable codecs and the app's response.
5. Run the workspace deletion checks with synthetic files. Confirm local processing by monitoring requests, and verify the chosen HTTPS host sends the documented response headers.

Device emulation covers narrow viewports and throttled CPU/network in Cloud Chromium. It does not measure phone memory, software keyboard behavior or the actual public host.

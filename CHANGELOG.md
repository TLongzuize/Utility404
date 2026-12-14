# Changelog

## 2.0.0 — EVOLUTION · local candidate v2.0.0-r2 · 2026-12-14

- Supersede local v2.0.0-r1 after two WebKit failures in the later GitHub run. Preserve all earlier tags.
- Decline overlapping extension changes immediately when another tab owns the lock. Require a new review and preserve the previous version. This affects the host manager only. Tool, engine, SDK, permission and package versions stay unchanged.
- Confirm the target media tool has mounted before selecting input after a hash transition. Keep the complete frame and sheet pixel checks, deadlines and parallel execution.
- Rebuilt from the source archive and compared 346 asset digests. See the [local r2 checks](docs/releases/V2_R2_VERIFIED.md) for package identities, OCR errors, performance samples and verification limits.

## 2.0.0 — EVOLUTION · local review v2.0.0-r1 · 2026-12-14

- Promote the existing EVOLUTION build. Preserve the 121 original IDs, nine additions, extension API, local storage and workflow v1. Keep v1.1.0-r1 as historical evidence.
- Keep 128 tool versions unchanged from the previous candidate. Image OCR and PDF OCR 1.0.1 retry an empty recognition on uneven lighting. Add multiscenario OCR measurements and distinct bilingual scan pages.
- Serialize extension changes on browsers with Web Locks, bind approvals to inspected versions and reject stale input. Respect workspace opt-out across tabs. Keep unreadable workflow lists intact on save.
- Clarify extension selection, small-screen batch actions, Vietnamese drafts, empty states and version indicators. Extract tool details and workflow presets.
- Verify application and resource versions in PWA and release packages. Exercise upgrades with disabled extensions. Strengthen offline output checks. Exclude the recovery branch from automatic Vercel Git deployment.
- [Verified distribution, hashes, OCR and measurements](docs/releases/V2_VERIFIED.md). Local candidate only. See [release checks](RELEASE_READINESS.md) for conditions and evidence.

## Recovery · 2026-12-14
Preserved interrupted EVOLUTION documentation changes, maintenance rehearsal and continuation instructions. No product release.

## 1.1.0 — EVOLUTION (local candidate v1.1.0-r1)
- [Verified local distribution, SHA-256 and two upgrade replays](docs/releases/EVOLUTION_VERIFIED.md). Publication remains pending.
- Review tool versions independently of the web app. Retain 102 existing versions, apply 12 compatible fixes and 7 minor improvements once, and initialize nine new IDs at 1.0.0. See [inventory](docs/releases/TOOL_VERSIONS.md).
- Fix Firefox rejecting exact new video frames when the compositor timestamp straddles the seek. Bump video-frame and video-thumbnails to 1.0.1. Keep video-metadata at 1.0.0.
- Test private ZIP initialization, developer rehearsal, standalone SDK packages, large PDF downloads, OCR orientation, and release metadata. Include explicit version review in CI.
- Preserved the R11 catalog and incorporated the R12 reliability changes.
- Added nine tools covering OCR, DOCX paragraphs, PDF page inspection, data, text and calculations.
- Added local text extensions, tool scaffolding, bilingual search improvements, draft duplication and workspace filtering. Executable third-party plugins remain unsupported.

## v1.0.0-r12 · Local reliability candidate

- Add an explicit PDF assembly mode that retains ordinary HTTP(S) links and drops bookmarks and structural tags. Forms, unsafe actions, unsupported annotations and protected files stay blocked.
- Embed a local font for supported Vietnamese form values. Preserve eligible JPEG streams and use orientation-aware conversion otherwise.
- Estimate PDF working sets by operation and account for retained outputs. Enable semicolon and tab CSV, portable ZIP names and optional Finder metadata filtering.
- Add HTTP header policies for Vercel and self-hosting. No public deployment.

## v1.0.0-r11

- Pin the build to Node.js 24.x and use the prebuilt ExifReader distribution with its optional npm postinstall disabled.
- Run Vercel installation and builds without the unsupported npm cache-dir environment setting. Keep the supported npm cache setting and warnings enabled.
- Preserve R10 browser assets, local data and the 121-tool catalog. The source ZIP includes the three website links.

## v1.0.0 — Freedom

- Ship 121 browser-local utilities across ten categories, six workflow presets, Workspace and optional offline engines.
- Include English and Vietnamese guides with screenshots. Release build `v1.0.0-r10` keeps R9 application code and both MIT notices.

## v1.0.0-r9 — PNG quality controls

- Hide JPEG/WebP quality for PNG in seven image tools and all six corresponding Workflow Builder steps. Switching back restores the selected quality.
- Omit quality when encoding PNG. Discard invalid hidden draft values when changing workflow formats while preserving strict import validation. The app, tools and workflow format retain their existing versions.

## 2026-12-13 — R8 verification and maintainer handoff

- Documented the original R8 packages, offline and upgrade checks, release conditions and short regression commands. See [R8 review](docs/archive/R8_REVIEW.md).
- Added a starting point for maintainers with a small context window. The handoff changes Markdown only. Existing tags and original archives remain intact.

## v1.0.0-r8 — Local stable candidate

- Keep online tools accessible when a browser blocks service worker access. Explain storage restrictions, failed registration and long waits in English and Vietnamese, with an in-place retry.
- Validate offline downloads and repair missing app files. Use a previously cached shell during temporary server errors, while respecting authentication failures.
- Align the advanced settings link with the mobile viewport and preserve keyboard focus.
- Add browser regressions for offline setup and recovery, plus a catalog check that reads output files for all 121 tools. App and tool versions remain 1.0.0.

## v1.0.0-r7 — Automatic offline preparation, private review

- Prepare the current tool’s core dependencies in the background. Keep large dynamic resources on demand and respect browser Data Saver where available.
- Remove installation prompts from tools and Privacy Center. Place optional downloads, cache clearing, installation and updates in Settings → Advanced settings. Keep prior links functional.
- Check for updates on reconnection and when returning to an older tab. Preserve explicit reload so ongoing work stays open. Confirm worker activation even if the browser omits a controller change event.
- Test offline PDF merging without a pack, download contents, keyboard access, cache clearing and update detection under a project subdirectory.

## v1.0.0-r6 — Studio icons, private review

- Give all 121 tools individual pixel artwork across shortcuts, catalog, search, favorites, recent tools, tool headings, workflows, workspace queue and history.
- Use the same visual language for ten categories, eight navigation entries and inline actions. Keep tool icons visible on small screens and preserve accessible button names.
- Replace Lucide with local original artwork. Generate the shared SVG from source and check symbol coverage, uniqueness, cross-view consistency and offline rendering.
- Keep the app and tool versions at 1.0.0. No changes to processing engines, routes or saved data formats.

## v1.0.0-r5 — Utility404 Studio design review

- Start the design branch at the R4 tag. Keep the public version, processing engines, route scheme, storage keys and Workflow JSON v1.
- Introduce an original day and night landscape, eight quick actions, responsive navigation and local search across English and Vietnamese tool names. Filtered links retain the search query.
- Give tool inputs and results a clear order. Show batch and workspace selection status, handle denied persistent storage, link to offline packs and simplify editing and reviewing workflow steps.
- Restore focus after confirmation, increase checkbox target size, support narrow layouts with enlarged text and serve SVG symbols correctly offline.
- Add real download, keyboard, storage and offline browser regressions, catalog translation coverage and reproducible layout, screenshot and performance checks. See [design review](docs/archive/DESIGN_REVIEW.md).

## v1.0.0-r4 — Release closeout candidate

- Confirm the first video presentation before seeking and require a newer compositor frame for each completed seek. This prevents a delayed WebKit callback from approving a different frame in variable-frame-rate MP4s.
- Restore the exact R2 1 fps WebM audit fixture. Check the PNG downloads, timestamp boundary, contact sheets and decoder cancellation.
- Complete Vietnamese controls and decode messages on the audited video path, use localized workflow preset names, and restore keyboard focus after clearing workspace files or saved workflows.
- Replay updates from the original packages with saved workflows and workspace files. See [project status](PROJECT_STATUS.md) for the release gates and evidence.

## v1.0.0-r3 — Reaudit candidate

- Synchronize saved workflow definitions across tabs and apply writes to the latest saved list. Open drafts remain in their own tab. The storage key and Workflow JSON v1 format are unchanged.
- Confirm paused frame extraction after accurate seeks for low and variable frame rates. Preserve bounded failures, cancellation and decoder cleanup.
- Protect multiline text fields and headers in JSON-to-CSV downloads while retaining CSV quoting and exact number tokens.
- Align release-readiness documentation with app version `1.0.0` and the numbered rebuild tag. See [project status](PROJECT_STATUS.md) for local verification and pending public checks.

## v1.0.0 — Version alignment

Utility404 and its 121 tools all take version `1.0.0` from the package metadata. The numbered Git tag `v1.0.0-r2` identifies this rebuild and its separately verified archives in `release/v1.0.0-r2/`. Lint, type checking, 105 unit and integration tests, the production build and 180 browser tests passed.

## v1.1.0 — Audit release

Completed the local engineering and verification scope for 26 of the 28 audit findings. The verified 121-tool build includes exact video and CSV output fixes, preflight workflow validation, localized audit paths, local data controls, ranked discovery and ordered batch review. Local packages include the exact Git source, web/PWA build, self-hosted server and two optional offline packs.

Clean install, lint, type checking, 105 unit and integration cases, 176 browser cases and the production build passed. The 140-layout sweep and dependency audit passed. The release host response check and public naming decision remain external. Publication and deployment await owner approval. See [the audit report](AUDIT_REMEDIATION.md).

## v1.1.0 candidate — Audit checkpoint C

Added task discovery before the hero, ranked search with grouped results, ordered batch review and sample inputs for documented workflow presets. Mixed image batches expose each failed input and offer downloads and transfers for the successful files.

Clean install, lint, strict TypeScript, 105 unit and integration cases, the production build and 176 browser cases passed. The independent Chromium sweep passed 140 checks across 10 viewports. The nominal Vite shell JavaScript size was 102.68 kB gzip. The local tag is `audit-c`. Checkpoint D covers package provenance, release verification and self-hosting.

## v1.0.1 — Audit stabilization

Completed the fifteen checkpoint B findings. The average calculator handles cancellation and range limits. Tool and workflow screens expose the next primary action, supported PDF limits, localized errors, estimated resource bounds and per-tool offline readiness. PDF watermarks support Vietnamese text. Privacy and workspace controls explain and confirm the scope of saved-data removal.

Clean install, lint, strict TypeScript, 105 unit and integration tests, the production build and 160 browser tests passed across four profiles. The shell JavaScript was 101.83 kB gzip. Native memory and physical mobile browser behavior remain outside the measured environments. The local checkpoint is tagged `v1.0.1`. See [all findings and evidence](AUDIT_REMEDIATION.md).

## Audit checkpoint A — P1 correctness

Fixed video frame and thumbnail seek ordering, exact JSON-to-CSV number spelling and workflow file-count validation. The Builder flags an incompatible step before Run and validates dynamic counts during execution. The browser tests inspect decoded PNG pixels, downloadable CSV bytes and real PDF, WAV and ZIP outputs.

Clean install, lint, strict TypeScript, 103 unit and integration tests, the production build and 124 browser tests passed across four profiles. An additional WebKit media repeat passed 21 cases. The local checkpoint is tagged `audit-a`. Checkpoint B covers stabilization, privacy, localization and offline recovery.

## v1.0.0 — Freedom

121 working tools. Completed the local release build, separate Web/PWA, self-hosted, source and offline-resource packages, a manual Pages deployment workflow, and runtime license notices.

Lint, strict TypeScript, 101 unit/integration tests, 100 browser tests and the production build passed. The cross-browser suite verified real outputs, layouts from 320 to 1440 pixels, keyboard and theme behavior, selected axe checks, local storage deletion, offline packs, and worker updates. Desktop startup measured 186 ms median. The constrained profile measured 505 ms. The shell JavaScript was 99.31 kB gzip in Vite’s build report.

OCR, Office conversion and video transcoding remain deferred. Media codecs are browser-dependent, and some detailed Vietnamese UI uses English fallback. The privacy and security checks passed. npm reported zero known vulnerabilities in the full audit, and the build copied notices for 42 runtime packages.

Git checkpoint `v1.0.0` on `main`. Future work can broaden codec, localization and physical-device coverage. See [release readiness](RELEASE_READINESS.md).

## v0.9.0 — Offline Revolution

121 working tools. Added an installable PWA, scoped offline shell, optional PDF and full-engine packs, cache and update controls, and English and Vietnamese catalog navigation.

Lint, strict TypeScript, 100 unit/integration tests, 96 browser tests and the production build passed. Browser tests verified cold offline reload, worker-based PDF rendering offline, selective cache deletion, a subdirectory deployment, worker updates and selected WCAG axe checks. The shell JavaScript was 104.10 kB gzip in Vite’s build report.

Browser installation controls vary by platform. Vietnamese uses English fallback for some advanced fields, descriptions and engine messages. The service worker caches only build assets and the shell. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.9.0` on `main`. Next milestone is Freedom, covering release verification, benchmarks and distribution.

## v0.8.0 — Automation

121 working tools. Added the visual workflow builder, versioned JSON import and export, six presets, saved workflows, compatibility checks, batch execution and cancellation.

Lint, strict TypeScript, 100 unit/integration tests, 80 browser tests and the production build passed. Verified actual PDF and CSV output, import roundtrips, rejected fields and formats, step reordering, and abort behavior. The shell JavaScript was 98.15 kB gzip in Vite’s build report.

Workflow steps are limited to an explicit compatible tool set. The current run stops when its tab closes or a step fails. Definitions are data validated against a registered tool allowlist. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.8.0` on `main`. Next milestone is Offline Revolution with PWA installation, offline packs, Vietnamese localization and accessibility checks.

## v0.7.0 — Connected Workspace

121 working tools. Added a shared temporary file workspace, batch transfer, sequential background jobs, optional IndexedDB saves, undo for temporary removals and reusable option presets.

Lint, strict TypeScript, 96 unit/integration tests, 72 browser tests and the production build passed. Verified image-to-PDF transfer, result bytes, queue completion, history clearing, and only consented files surviving reload across desktop and mobile browsers. The shell JavaScript was 98.01 kB gzip in Vite’s build report.

Saved files and transient work still depend on browser quota and available memory. Queue jobs run inside the current tab. Secrets and file contents are excluded from automatic persistence. WebKit stores copies as byte buffers. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.7.0` on `main`. Next milestone is Automation with validated declarative workflows.

## v0.6.0 — Developer Universe

121 working tools. Added 41 tools for structured data, formatting, regex, diffs, Markdown, QR codes, design and calculation. Large parsers and editors remain lazy.

Lint, strict TypeScript, 96 unit/integration tests, 64 browser tests and the production build passed. Verified JSON token preservation, CSV quoting, XML and YAML validation, UTF-8 QR roundtrips, calendar math and the restricted Markdown preview across the unit and browser suites. The shell JavaScript was 94.84 kB gzip in Vite’s build report.

The JWT inspector decodes unverified claims. XML DTDs and network-capable preview elements are unsupported. Native numeric calculations use JavaScript floating-point values. Markdown HTML is sanitized before display and regex processing has a cancellable worker and time budget. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.6.0` on `main`. Next milestone is Connected Workspace with file transfer, queues and optional file saving.

## v0.5.0 — File Vault

80 working tools. Added 20 file, archive and security utilities, a production Content Security Policy, and storage and deletion controls in the Privacy Center.

Lint, strict TypeScript, 53 unit/integration tests, 52 browser tests and the production build passed. Verified stored and deflated ZIP contents, path validation, exact file split and merge, checksum vectors, AES-GCM roundtrips, wrong passphrases and no network transmission of inputs. The shell JavaScript was 90.72 kB gzip in Vite’s build report.

Archive extraction supports unencrypted ZIP. Native Web Crypto operates on in-memory files and encrypted filenames remain visible. ZIP extraction checks both declared and observed expansion. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.5.0` on `main`. Next milestone is Developer Universe with structured data tools, code formatters, design utilities and calculators.

## v0.4.0 — Media Engine

60 working tools. Added 12 audio tools and three video tools, native codec detection, playable previews, measurable progress, and cleanup on cancellation.

Lint, strict TypeScript, 43 unit/integration tests, 48 browser tests and the production build passed. Tests verified PCM sample values, rates, lengths, duration, frame and contact sheet dimensions, malformed inputs, worker termination and retry. The shell JavaScript was 88.85 kB gzip in Vite’s build report.

Audio edits export PCM16 WAV. Video exports are static PNGs. Browser codecs and device memory determine which inputs work. Native decoders use local Blob URLs and the audio worker receives transferable buffers. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.4.0` on `main`. Next milestone is File Vault with archive verification, Web Crypto and the expanded Privacy Center.

## v0.3.0 — Document Lab

45 working tools. Added 15 PDF utilities for page operations, editing, image export, text extraction and simple forms. Added self-hosted PDF.js resources and a nested worker for PDF parsing.

Lint, strict TypeScript, 40 unit/integration tests, 32 browser tests and the production build passed. Verified text extraction, glyph rendering, real PNG dimensions, PDF structure, form values, geometry and rejection of unsupported documents across the unit and browser suites. The shell JavaScript was 87.35 kB gzip in Vite’s build report.

Encrypted PDFs, XFA, OCR and general Office conversion are deferred. Page assembly rejects complex features it cannot preserve. PDF previews render pixels without initializing PDF scripting. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.3.0` on `main`. Next milestone is Media Engine with native codec diagnostics and worker-based audio operations.

## v0.2.0 — Pixel Workshop

30 working tools. Added 15 raster utilities, sequential worker batches, previews, size comparison, output naming and ZIP export.

Lint, strict TypeScript, 35 unit/integration tests, 24 browser tests and the production build passed. Chromium, mobile Chromium, Firefox and WebKit verified all image tools, valid output signatures, resized dimensions, ZIP contents and recovery from malformed input. The shell JavaScript was 85.64 kB gzip in Vite’s build report.

Animated images and SVG are outside this release. WebP encoding depends on the browser. Re-encoding drops source metadata except when exact bytes are exported. Signature checks reject mismatched image content. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.2.0` on `main`. Next milestone is Document Lab with PDF rendering, page management and export.

## v0.1.0 — Foundation

- Added a responsive tool catalog, themes, global search, keyboard shortcuts, favorites and recent tools.
- Added typed manifests, shared tool screens, a local settings layer and cancellable module workers.
- Added 15 text and developer tools and a CI pipeline.
- Verified lint, strict TypeScript, 34 unit/integration cases, 8 browser cases and the production build. The production dependency audit reported zero vulnerabilities.

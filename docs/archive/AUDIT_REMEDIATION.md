# Utility404 audit remediation

The local audit branch starts at `b5b70611587bf22cf5bc666e12666ec56d24f141`, the commit named by the v1.0.0 audit. The brief supplied separately matches the copy in the archive. All checksums in the audit archive matched. The baseline passed lint, strict TypeScript, 101 unit and integration cases, the production build and 100 browser cases.

Before editing, the Chromium replay exported a stale red pixel for one of three 1.4 s attempts on the red/blue fixture. JSON to CSV returned `0.12345678901234568` and `0` for `0.1234567890123456789` and `1e-400`. Image to PDF → Merge PDF → Extract passed Builder preflight and then failed at Merge PDF because it received one PDF.

| Issue | Checkpoint | Status | Implementation and acceptance evidence |
|---|---|---|---|
| U404-001 | A | FIXED | Video seek and contact-sheet repaint in `src/tools/video.ts`. Playwright decodes downloaded PNGs and samples the requested frame and sheet tiles. The test also observes cancellation and Blob URL revocation. |
| U404-002 | A | FIXED | `src/tools/developer.ts` retains original JSON number tokens in scalar cells. Integration and Playwright compare CSV text and downloaded bytes, including spreadsheet escaping, Unicode, long decimals and nonzero negative exponents. |
| U404-003 | A | FIXED | `src/engine/workflow.ts` propagates file formats and count ranges and checks dynamic counts at execution. Builder highlights Merge PDF before Run. Integration and Playwright check v1 imports, corrected PDF geometry, queue behavior and the other audit chains. |
| U404-004 | B | FIXED | `src/tools/calculators.ts` sums binary64 inputs exactly before rounding the mean. The integration test returns 1/3 for all six cancellation orderings and checks extreme finite values, subnormals and invalid inputs. |
| U404-005 | B | FIXED | `Modal.tsx` focuses the query after showModal. The browser regression types immediately, moves among accessible options, opens a route, and uses Escape to restore the opener or main content. |
| U404-006 | B | FIXED | `WorkflowPage.tsx` puts validation, Choose files and Run ahead of the step editor. The 320×568 and 390×844 browser checks confirm that these controls are visible together before scrolling. |
| U404-007 | B | FIXED | Parameterized worker and workflow messages resolve in the active locale. Playwright checks clean and resumed VI, exact filenames and glyph codes in translated errors, and no horizontal clipping at 320 and 390 px. |
| U404-008 | B | FIXED | `Preferences.tsx` displays saved definition and text-field counts without exposing field contents. Browser checks use a synthetic watermark, reload, settings reset, cancel and exact workflow-key deletion. |
| U404-009 | B | FIXED | `ToolPage.tsx` shows input bytes, output bytes and signed change. Tests verify a smaller JPEG and a larger JPEG from a tiny WebP, exact JPEG bytes and adjustment focus. |
| U404-010 | B | FIXED | `pdf-manifests.ts` surfaces page-assembly limits near the picker. Browser tests reject the linked PDF with its filename in Merge, Reorder and Extract and verify a supported three-page merged PDF. |
| U404-011 | B | FIXED | `pdf-watermark-font.ts` lazily subsets the existing OFL Liberation Sans with fontkit. Browser tests extract Đà Nẵng from the produced PDF, verify the same-origin font request and check an actionable VI error for an unsupported glyph. |
| U404-012 | B | FIXED | `ToolPage.tsx` assigns the primary action to the current stage. Playwright checks Choose, Run, keyboard focus on Download, real output, worker cancellation, retry and malformed input. |
| U404-013 | C | FIXED | `Catalog.tsx` puts search and four working tasks ahead of the hero. The browser suite verifies the first view at 320, 390 and 1440 px. Before and after screenshots cover these widths. |
| U404-014 | C | FIXED | `registry.ts` ranks exact names, prefixes, keywords, formats, categories and descriptions. The palette groups commands and tools and opens the full relevant catalog. Browser tests cover ambiguous searches, keyboard selection, VI and dark contrast. |
| U404-015 | B | FIXED | `OfflineProvider.tsx` tracks verified shell and optional pack state. Playwright checks cold offline processing, PDF pack use, cache clearing, recovery after HTTP failure and two worker updates under a subdirectory. |
| U404-016 | B | FIXED | `memory.ts` derives an estimated budget and guards buffer-heavy jobs, ZIP expansion, audio and canvas geometry. Unit tests check just below and above an estimated 32 MiB boundary. Browser tests reject oversized PNG dimensions before decoding and successfully retry. Physical limits and native memory are not measured. |
| U404-017 | D | FIXED | `scripts/artifacts.mjs` rebuilds from the exact tagged Git source ZIP. `verify-artifacts.mjs` verifies the five archives, CRC, SHA-256, relative paths, runtime notices and packed site behavior. Exact file sizes, hashes and Git provenance accompany the archives. |
| U404-018 | B | FIXED | `WorkspacePage.tsx` confirms temporary and saved file scopes, distinguishes queue and undo retention, and confirms finished-job removal. Browser tests cancel, confirm, preserve then clear separate queue entries, and reload. |
| U404-019 | B | FIXED | Shared controls use at least 24 px targets in the audited settings and tool paths, with 44 px primary controls on narrow screens. Browser tests measure the checkbox and verify focus and mobile layout. |
| U404-020 | B | FIXED | `video.ts` reads supported ISO/EBML container markers separately from declared MIME. Browser tests use WebM with and without a MIME declaration. The browser does not expose a reliable codec ID. |
| U404-021 | B | FIXED | `pdf-manifests.ts` clarifies the Info dictionary and XMP near the editor. Browser tests parse the exported PDF and verify the new Info title and byte-identical XMP stream. |
| U404-022 | D | EXTERNALLY BLOCKED | `scripts/serve-static.mjs` and `SELF_HOSTING.md` provide a response-header path. Packed root and subdirectory tests verify the headers and Chromium refusal to frame the app. The actual HTTPS deployment still needs the approved host and its response check. |
| U404-023 | A | FIXED | `tests/e2e/media.spec.ts` exercises real pixels at start, end and repeated timestamps across browser profiles. |
| U404-024 | D | FIXED | `HANDOFF.md` maps every catalog area to manifests, processors and tests. It documents fast checks, supported inputs, sensitive operations, offline pack recovery, and exact release and verification commands. |
| U404-025 | D | EXTERNALLY BLOCKED | The audit evidence identifies the two exact GitHub names listed below and their public context. The project owner must resolve the public naming decision. Legal clearance remains unverified. |
| U404-026 | C | FIXED | `image.ts` and `ToolPage.tsx` review batch outputs in input order with individual errors, types, sizes and previews. The Playwright test reads the ZIP entries and PNG bytes, then transfers the successful images to Image to PDF. |
| U404-027 | C | FIXED | `WorkflowPage.tsx` presents each existing preset with its job, inputs, outputs and steps. Browser tests run sample PDF, ZIP and CSV outputs and verify import and v1 workflow regression coverage. |
| U404-028 | D | FIXED | `scripts/benchmark.mjs` records cold and warm launches, CPU/network controls, job and frame timings, page and available worker heap samples and Linux process-tree PSS. Two profiles with three samples each ran. The maintainer handoff includes a physical device checklist. |

## Checkpoint A verification

A clean npm install, lint, strict TypeScript, 103 unit and integration cases, the production build and all 124 Playwright cases passed. The browser run covered desktop Chromium, Pixel 7 emulation, Firefox and WebKit. The separate WebKit media repeat passed 21 cases. The audit fixture PNGs contain red at 0 and 0.5 seconds and blue at 1.4, 1.8 and the end boundary. Both contact-sheet tiles were sampled. Codec support is browser-dependent. The no-frame-callback path is bounded and an unconfirmed seek produces a recovery message.

## Checkpoint B verification

A clean npm install, lint, strict TypeScript, 105 unit and integration cases, the production build and all 160 Playwright cases passed. The browser suite covered the four existing profiles and verified synthetic outputs, narrowly scoped deletion, local processing and offline recovery. The built shell JavaScript was 101.83 kB gzip. The build included 43 installed package notices. The local tag is `v1.0.1`.

## Checkpoint C verification

Clean install, lint, strict TypeScript, 105 unit and integration cases, the production build and all 176 Playwright cases passed across the four profiles. The initial full run caught a 320 px search overflow and ambiguous test selectors after adding sample buttons. The rerun passed with the sizing fix and exact preset selectors. The layout sweep checked 140 combinations across 10 viewports. It retained matching audit screenshots and captured current US English and Vietnamese screens, including a mixed-success batch. The tested checkpoint is tagged `audit-c` pending distribution verification.

## Checkpoint D scope and external conditions

The local packaging rehearsal rebuilt from its Git source ZIP, verified all five archives and checked actual ZIP contents, runtime notices and SHA-256 digests. Chromium opened both packed sites, ran a worker, reloaded offline and refused a frame under the included server response headers. The final package proof belongs to the exact release tag and is recorded in the distributed `VERIFICATION.json` and `RELEASE.json`.

The audit's public exact-name search identified two unrelated GitHub repositories. The npm evidence returned no exact name.

- LeonardShep's Utility404 was created in October 2021. The audit snapshot listed no repository description and a last push in January 2022. [Public repository](https://github.com/LeonardShep/Utility404)
- shekharjosh's utility404 was created in January 2019. Its public description covers finding 404 page URLs and large image URLs, and the audit listed a last push in May 2019. [Public repository](https://github.com/shekharjosh/utility404)

The owner still needs to decide how to handle the name after a search covering the intended products and jurisdictions. The existing Utility404 branding continues in this local engineering checkpoint. Publication and deployment await authorization. Verification of the actual deployment's response policy depends on the approved host. Physical device and assistive-technology results are outside the headless and emulated evidence. See the [physical-device verification checklist](../../HANDOFF.md).


## Final regression gates

| Checkpoint | Unit and integration | Browser cases | Additional verification |
| --- | ---: | ---: | --- |
| A `audit-a` | 103 passed | 124 passed | 21 WebKit media repeat cases |
| B `v1.0.1` | 105 passed | 160 passed | PDF output, offline failure and update recovery |
| C `audit-c` | 105 passed | 176 passed | 140 layout checks, before and after screenshots |
| D `v1.1.0` | 105 passed | 176 passed | 140 layout checks, packed-site smoke, benchmark |

Clean installation, lint, type checking and the production build passed. The full npm audit reported zero known vulnerabilities. The build includes notices for 43 runtime packages. The browser suite used Chromium 159.0.8154.6, Pixel 7 emulation with the same Chromium engine, Firefox 159.0 and WebKit 27.2. All four profiles exercised VP9 WebM and H.264 Baseline MP4. Browser checks inspect real PNG, JPEG, WebP where encodable, CSV, PDF, WAV and ZIP outputs. Tests cover local requests, deletion, cancel and retry, and offline packs and updates.

## Measured performance

Three samples per profile in headless Chromium on Linux with two allocated CPUs and an 8 GiB container memory limit. The constrained profile uses a 390 px emulated viewport, 4× CPU throttling, 40 ms page-session network latency, 6 Mbps downstream, 2 Mbps upstream and a 128 MiB V8 old-space cap. Cold loads use a new browser context and warm loads reuse its HTTP cache. Service workers were disabled for these measurements.

| Profile | Cold heading | Warm heading | Six resizes | 5 MP resize | First and repeat PDF render |
| --- | ---: | ---: | ---: | ---: | ---: |
| local desktop | 124.6 ms | 60.5 ms | 244.2 ms | 242.3 ms | 346.5 / 232.9 ms |
| constrained mobile emulation | 1077.4 ms | 287.1 ms | 1175.3 ms | 327.1 ms | 1952.7 / 421.1 ms |

Six-resize medians show the longest sampled animation-frame gap, peak samples of the main and individual worker JS heaps, and browser process-tree proportional set size before and after the job.

| Profile | Frame gap | Main JS heap | Worker JS heap | Browser PSS before and after |
| --- | ---: | ---: | ---: | ---: |
| local desktop | 16.8 ms | 9.13 MiB | 0.45 MiB | 264.8 / 273.1 MiB |
| constrained mobile emulation | 200.0 ms | 9.18 MiB | 0.45 MiB | 240.0 / 248.5 MiB |

The production shell used 101,715 gzip bytes of entry JavaScript and 7,368 gzip bytes of CSS under Node's gzip measurement. PSS includes measured native and JavaScript allocations across the browser process tree, with shared pages weighted proportionally. The harness does not isolate decoder or GPU allocations. The V8 setting limits old-space and is separate from total browser memory. Raw samples and process counts accompany the release evidence.

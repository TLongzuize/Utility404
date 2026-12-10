# Utility404 audit remediation

The local audit branch starts at `b5b70611587bf22cf5bc666e12666ec56d24f141`, the commit named by the v1.0.0 audit. The brief supplied separately matches the copy in the archive. All checksums in the audit archive matched. The baseline passed lint, strict TypeScript, 101 unit and integration cases, the production build and 100 browser cases.

Before editing, the Chromium replay exported a stale red pixel for one of three 1.4 s attempts on the red/blue fixture. JSON to CSV returned `0.12345678901234568` and `0` for `0.1234567890123456789` and `1e-400`. Image to PDF → Merge PDF → Extract passed Builder preflight and then failed at Merge PDF because it received one PDF.

| Issue | Checkpoint | Status | Implementation and acceptance evidence |
|---|---|---|---|
| U404-001 | A | FIXED | Video seek and contact-sheet repaint in `src/tools/video.ts`. Playwright decodes downloaded PNGs and samples the requested frame and sheet tiles. The test also observes cancellation and Blob URL revocation. |
| U404-002 | A | FIXED | `src/tools/developer.ts` retains original JSON number tokens in scalar cells. Integration and Playwright compare CSV text and downloaded bytes, including spreadsheet escaping, Unicode, long decimals and nonzero negative exponents. |
| U404-003 | A | FIXED | `src/engine/workflow.ts` propagates file formats and count ranges and checks dynamic counts at execution. Builder highlights Merge PDF before Run. Integration and Playwright check v1 imports, corrected PDF geometry, queue behavior and the other audit chains. |
| U404-004 | B | OPEN | Stable mean across cancellation and extremes. |
| U404-005 | B | OPEN | Palette keyboard focus and return. |
| U404-006 | B | OPEN | Mobile workflow action visibility. |
| U404-007 | B | OPEN | Vietnamese audit paths and dynamic messages. |
| U404-008 | B | OPEN | Saved workflow disclosure and deletion. |
| U404-009 | B | OPEN | Compression size comparison and adjustment. |
| U404-010 | B | OPEN | PDF structure limits and file-specific errors. |
| U404-011 | B | OPEN | Vietnamese PDF watermark glyphs. |
| U404-012 | B | OPEN | Primary action per tool stage. |
| U404-013 | C | OPEN | First-screen task discovery. |
| U404-014 | C | OPEN | Search ranking and result details. |
| U404-015 | B | OPEN | Per-tool offline readiness and cache recovery. |
| U404-016 | B | OPEN | Heavy-operation resource safeguards. |
| U404-017 | D | OPEN | Package provenance and packed-build tests. |
| U404-018 | B | OPEN | Workspace clearing scopes and confirmation. |
| U404-019 | B | OPEN | Audited touch target size and spacing. |
| U404-020 | B | OPEN | Video container, MIME and codec accuracy. |
| U404-021 | B | OPEN | PDF Info dictionary and XMP preservation. |
| U404-022 | D | OPEN | Anti-embedding response policy. |
| U404-023 | A | FIXED | `tests/e2e/media.spec.ts` exercises real pixels at start, end and repeated timestamps across browser profiles. |
| U404-024 | D | OPEN | Maintainer catalog and quick verification lanes. |
| U404-025 | D | OPEN | Name collision evidence and owner decision. |
| U404-026 | C | OPEN | Batch per-item review and partial errors. |
| U404-027 | C | OPEN | Preset jobs, inputs, outputs and compatibility. |
| U404-028 | D | OPEN | Repeatable cold and warm benchmarks and device checklist. |

## Checkpoint A verification

A clean npm install, lint, strict TypeScript, 103 unit and integration cases, the production build and all 124 Playwright cases passed. The browser run covered desktop Chromium, Pixel 7 emulation, Firefox and WebKit. The separate WebKit media repeat passed 21 cases. The audit fixture PNGs contain red at 0 and 0.5 seconds and blue at 1.4, 1.8 and the end boundary. Both contact-sheet tiles were sampled. Codec support is browser-dependent. The no-frame-callback path is bounded and an unconfirmed seek produces a recovery message.

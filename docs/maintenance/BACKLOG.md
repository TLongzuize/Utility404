# Actionable backlog

| ID | Priority and state | Scope and files | Dependency | Done when | Check |
| --- | --- | --- | --- | --- | --- |
| REL-01 | P0 blocked | Delivery and rollback, SELF_HOSTING.md and vercel.json | Owner-approved staging URLs and access to logs | Verify headers, worker scope, assets, downloads, install and offline reload under actual prefix. No deployment without approval. | Compare live responses with scripts/serve-static.mjs and replay tests/e2e/offline.spec.ts locally. |
| REL-02 | P0 blocked | Device and accessibility, tests/e2e/media.spec.ts | iPhone Safari, Android Chrome, screen readers | Verify red PNG at 0.75 s, offline add-to-home, OCR and keyboard/reader announcements | Use tests/fixtures/red-blue-vfr.mp4 and the offline suite. Record OS and browser versions. |
| LOC-01 | P1 open | Incremental stable keys, src/app/locales.ts, vi.ts | EN/VI reviewer | Replace one group of legacy keys without changing interpolation or producing fallbacks | npm run tool:validate and tests/e2e/accessibility.spec.ts |
| UI-01 | P1 open | ToolPage and WorkflowPage | Existing browser flows | Extract one job lifecycle owner without changing retry, cancel, focus or drafts | npm run test:e2e -- tests/e2e/workflows.spec.ts tests/e2e/media.spec.ts |
| EXT-01 | P1 open | Cross-tab storage, src/extensions/store.ts | Transactional browser store or compatible lock | Two simultaneous writes have deterministic conflict handling and preserve prior approvals | npm test -- tests/integration/sdk.test.ts plus two-tab browser test |
| OCR-01 | P1 open | Scans and rotated pages, src/ocr, pdf-render | Licensed larger corpus | Report CER/WER by script and resolution, protect originals and compare rotation correction | node scripts/ocr-quality.mjs |
| PDF-01 | P2 deferred | Searchable PDF text coordinates, src/tools/pdf* | OCR word geometry and supported font metrics | Preserve dimensions, tags, rotations and annotations and verify extracted text and rendering | npm test -- tests/integration/reliability.test.ts and add new corpus |
| MEDIA-01 | P2 deferred | Optional muxing and codecs, src/tools/video.ts | License review and decoder fixtures | Remux valid A/V with timestamps verified independently on the browser matrix | npm run test:e2e -- tests/e2e/media.spec.ts |
| DOC-01 | P2 open | DOCX and PDF corpus, tests/fixtures | Authorized real exports | Compare visible body paragraphs and supported links with source and document limits | npm run test:tool -- docx-text |
| PERF-01 | P2 open | Search and result rendering, src/tools/registry.ts, src/app/Catalog.tsx | Real larger catalog and device traces | Compare real mounted lists, keyboard navigation and constrained device frame gaps | npm run benchmark:scale |

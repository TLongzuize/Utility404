# Architecture evolution

## Runtime paths

R11 defined grouped tools and coupled display versions to the shell. Retaining those processors protects existing file formats and settings. A small trusted module now provides manifest.json and processor.ts under src/builtins/id. The manifest glob checks folder identity. The processor glob resolves a lazy import in the shared worker. The host validates the manifest, options, required files and available APIs. A typed job can emit progress, user-readable errors, text, facts or files. Abort terminates the worker when cooperative cleanup cannot finish. Binary outputs still use established internal packs.

The registry combines groups and trusted modules in deterministic order, rejects duplicate IDs and keeps the pinned R11 category map. scripts/catalog.mjs compares all current entries with the reviewed stable baseline, bilingual listings and counts. Tests check the pixel sprite and descriptors. scripts/versions.mjs independently checks the semantic decision history and source digests. An internal ZIP job has its own version, outside the catalog.

The workflow runner handles trusted steps only. It validates options, transitions between file batches and text, and checks the major version. Direct extension integration is a separate user action after output, with fresh consent. Storage event listeners disconnect revoked packages. No external ID can register a privileged built-in.

v2.0.0 retains the workflow, tool, offline and extension schemas. The settings panel and PWA use the app version. Tool details and workflow presets have their own view components. Workspace rechecks opt-in after acquiring a write lock and propagates revocation between tabs. On browsers without Web Locks there is still a race between the last check and the write.

The SDK and browser share the definition validator. Extension Center checks the declared pipeline and SHA-256 before saving a single namespaced record, retaining one rollback version. A short-lived worker interprets known operations, never third-party JavaScript. The host enforces approval and checks the digest at both ends. See [threat model](../security/EXTENSION_SECURITY.md).

## Resources and migration

- The browser memory hint is only a budget signal. Without it, the 256 MiB fallback remains. A merge estimates 8 MiB plus four times total bytes and three times the largest input. Two 15 MiB sources estimate about 173 MiB. Reading, serializing, retaining outputs, parsing object counts and decoded raster geometry have separate checks. The operation stress test reopens actual downloaded bytes. No user bypass or assurance against all allocation failures.
- OCR uses a lazy non-SIMD Tesseract LSTM build with per-language gzip models. Integrity is verified before engine initialization. The worker holds one API per job, handles page or image batches sequentially and frees native allocations. A single-language recognition reserves 96 MiB and a bilingual one 132 MiB plus page and input estimates. A recognition returning no text can retry once with local background normalization on uneven pages. Accents, scanned quality and numbers require review.
- A deployment caches public resources under a build identifier. Old caches are removed after controlled activation. Settings, favorites, Workspace IndexedDB and workflow JSON retain their existing schemas. Engine resources must match the build. An install across origins requires manual transfer. See [compatibility](COMPATIBILITY.md).
- Workspace adds filtering and sorting over the same file objects. Step operations live in workflow-editor.ts, offline prefetch in useToolOffline.ts and handoff in extensions/Finish.tsx. These boundaries avoid a rewrite. ToolPage and WorkflowPage still contain significant interaction state. Move related lifecycle ownership together after focused coverage.
- Static manifests are eager. Search caches normalized tokens and ranks bilingual matches. Results are not virtualized. [Benchmarks](../releases/R11_VS_V1.1.0.md) separate real processing, synthetic catalogs and plain DOM timings. Prefer real mobile evidence before adding virtualization.

## Capability decisions

**Searchable PDF** is deferred. Current OCR returns strings and mean confidence. A correct invisible text layer also needs word positions mapped through crop boxes, rotation, page scaling and embedded glyph mapping. Validate search, extraction, accessible reading order, image preservation and annotation integrity on rotated and mixed pages before enabling export. Rasterizing the document would destroy existing structure.

**Media** uses the platform decoder for frames and Web Audio for supported audio. Availability depends on codec and browser. WebCodecs supplies elementary streams and requires a separate demuxer and muxer to preserve timestamps, rotation and audio sync. MediaRecorder can change timing and output format. A FFmpeg Wasm distribution adds a large optional payload, codec-dependent license obligations and extra memory. Multithreaded builds may require isolation headers unavailable on Pages. No conversion, trimming or demuxing engine is shipped on this evidence. Prototype one licensed remux path with isolated samples, compare durations and decode every output before registration.

**Office** supports bounded text extraction from one unencrypted DOCX body with local ZIP and XML libraries. It checks the main part, path, size, XML namespace and DTD policy. The synthetic paragraphs include Vietnamese and entity escaping. This does not reproduce layout, external relationships, headings outside the body, spreadsheet formula evaluation or a Word round trip. Add authorized examples before broadening claims.

**Extensions** are intentionally limited to closed text pipelines. Executable isolation, arbitrary file grants, marketplaces and per-extension persistent text stores are unsupported. Model packs are immutable build resources. They share engine bytes in the site inventory, have no independent executable install and must be reinstalled after incompatible updates. Per-language removal is supported. Restoring an older build requires its matching packs.

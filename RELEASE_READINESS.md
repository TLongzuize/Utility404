# Utility404 v1.1.0 — EVOLUTION

**Local review only. Public release is on hold.** The candidate uses v1.1.0-r1 because the existing v1.1.0 tag belongs to an older tree. Neither the recovery checkpoint nor any release tag was pushed. Owner approval is required before any public action. Remote staging, private Vercel logs, real Safari and Android installation and screen-reader testing are pending.

[Audit closure](AUDIT_REMEDIATION.md) · [Full 130-row inventory](docs/releases/TOOL_VERSIONS.md) · [Comparison and OCR error rates](docs/releases/R11_VS_V1.1.0.md) · [Recovery](HANDOFF.md) · [R12](docs/releases/R12_REVIEW.md) · [Older reviews](docs/archive/RELEASE_READINESS.md)

## Evidence scope

Node 24.22.3, npm 11.19.1. Headless Chromium 159.0.8154.6, Pixel 7 emulation, Firefox 159.0 and WebKit 27.2 on Linux. Local browser runs use supplemental libGLESv2 for WebKit. No actual iPhone Safari, Apple VoiceOver, TalkBack or hardware installation is inferred. Physical and assistive checks are BLOCKED. Public deployment and publishing are NOT RUN by design.

Before the video patch, 133 Vitest and 288 Playwright tests passed. The four previously failing navigation assertions were checked on all projects. A separate ten-run Firefox repetition reproduced a failure undetected by that matrix. The earlier 192-result interrupted log is not counted. See the current results below.

After the patch the staged build passed 134 Vitest tests, 292 Playwright tests (73 on each configuration, including the R11 upgrade), and four R12 upgrades. Zero failures and zero skips in those final suites. The Firefox low-FPS test passed 20 further repetitions with two workers. WebKit VFR downloads passed 20/20 additional runs. All 24 visible Firefox previews decoded correctly. Four reference extensions on four projects passed 16 offline install, approval, exact download, disable and removal tests. The independent catalog tested all 130 UI versions and verified 133 downloads with network disabled. Current evidence uses close/post, with earlier reproductions in close, base and r12. OCR quality was measured before the video-only fix. Final OCR and offline download checks ran again in the matrix. ZIP verification runs after committing the source. The verification record therefore belongs to the handoff after the product commit.

Final local package checks are included below. [Product commit, hashes and packaged migration replays](docs/releases/EVOLUTION_VERIFIED.md) record the post-build checks. Executable plugins are disabled. The two blocked gates refer to live deployments. Device and screen-reader work remains pending within the local review scope.

## Release gates

47 PASS, 1 NOT APPLICABLE, 2 BLOCKED

| # | Status | Gate | Evidence and scope |
| ---: | --- | --- | --- |
| 1 | PASS | Clean install | Node 24.22.3, npm 11.19.1, independently staged source without dependencies. |
| 2 | PASS | Formatting | Prettier over src, tests, scripts, sdk. |
| 3 | PASS | Lint | ESLint. |
| 4 | PASS | Type checking | Strict tsc --noEmit. |
| 5 | PASS | Unit tests | 134 Vitest cases total across unit and integration. |
| 6 | PASS | Integration | Same Vitest run, not counted twice. Includes SDK, clock, archive and contract tests. |
| 7 | PASS | Full matrix | Playwright with two workers, zero retries. See counts below. |
| 8 | PASS | Mobile configuration | Pixel 7 Chromium emulation. Real mobile hardware pending. |
| 9 | PASS | Preserve 121 tools | Pinned R11 ID/category map and post/catalog.json. |
| 10 | PASS | New output correctness | Nine independent sample values, structural JSON and exact text in the downloaded outputs. |
| 11 | PASS | File corpus | Synthetic PDF, JPEG orientation, audio, video, CSV, ZIP, DOCX and malformed cases. |
| 12 | PASS | PDF assembly | All five strict guards and portable copy paths. Test only supported URI links and geometry. |
| 13 | PASS | Unicode forms | Vietnamese values reopened with appearance and visible ink. Font coverage is bounded. |
| 14 | PASS | Memory behavior | 30 MiB merge without deviceMemory, 3 browsers, exact stream checks. Heuristics do not guarantee free memory. |
| 15 | PASS | JPEG to PDF | Stream comparison, EXIF orientation and fallback. |
| 16 | PASS | CSV | Delimiter choices, multiline headers and exact number tokens in tool and workflow. |
| 17 | PASS | ZIP | Traversal, collisions, size, CRC, reserved names and opt-in metadata filtering. |
| 18 | PASS | Catalog baseline | R11 subset, stable IDs and routes, EN/VI, icons, version lock, all 130 details and offline outputs. |
| 19 | PASS | TDK | Validation, dry run, overwrite refusal, focused and changed tests, reviewed new module. |
| 20 | PASS | Plugin SDK | Independent ZIP extraction, test and repack under Node 24. |
| 21 | PASS | Official examples | Four reference transformations checked with explicit expected text. |
| 22 | PASS | Extension lifecycle | Install, review, update, disable, rollback, uninstall, interrupted write, offline. |
| 23 | PASS | Extension permissions | Unknown capabilities refused, explicit text transfer, revocation across tabs. |
| 24 | NOT APPLICABLE | Executable plugin isolation | No executable extension loader is present. Arbitrary JS and Wasm installation disabled. |
| 25 | PASS | Malformed packages | Closed definition, duplicate keys, integrity, invalid localization, excessive size and disallowed operations. |
| 26 | PASS | Pack lifecycle | Supported PDF and language resources, individual removals, interruption and cache cleanup. No independent version rollback of resource packs. |
| 27 | PASS | Workflow | Saved v1, imported steps, duplication, batch transitions, multi-tab deletion and real outputs. |
| 28 | PASS | Workspace | Filtering, ordered selection, explicit persistence, recovery, deletion and downloaded bytes. |
| 29 | PASS | OCR quality study | 30 synthetic observations, 18 exact clean, bilingual and corrected readings. Small print and sideways results are limited. |
| 30 | PASS | Offline OCR | Real VI image, selected PDF page, output bytes, abort and engine packs. |
| 31 | PASS | Upgrade from R11 and R12 | Four projects per packed baseline. Includes settings, theme, language, favorites, recent, presets, saved workflow, file bytes, worker switch and PDF reinstall. |
| 32 | PASS | Local processing and privacy | Browser request observers during catalog, encryption, OCR, extension and upgrade cases. No outbound content observed on these paths. |
| 33 | PASS | Security and response review | npm audit, reviewed lifecycle policy, local headers, CSP and licenses. Live compatibility is separate below. |
| 34 | PASS | Accessibility review | 40 selected axe scans plus focus, keyboard, reduced motion, zoom and error paths. Manual assistive technology is pending. |
| 35 | PASS | Localization validation | EN/VI tool coverage, module and extension validation, key interpolation. Legacy copy adapters remain. |
| 36 | PASS | Responsive layout | 1,122 Chromium measurements over 280–2560 px, orientations, simulated safe areas, forced colors and enlarged text. |
| 37 | PASS | Production build | Independent staged build compared byte-for-byte to the tested site. |
| 38 | PASS | Performance comparison | Two preliminary trials and a final trial with 3 samples per profile. Increased payload recorded. |
| 39 | PASS | Catalog scaling | 121, 300, 500, 1,000 synthetic rows. DOM proxy and warm search. |
| 40 | PASS | Offline integrity | OCR digests, matching pack manifests, build asset inventories and license notices. |
| 41 | PASS | PWA update | Offline recovery, scoped activation, cache cleanup and real baseline replay. |
| 42 | BLOCKED | GitHub Pages live | No approved candidate deployment. Local project prefix and hash routes exercised. Pages cannot provide arbitrary response headers. |
| 43 | BLOCKED | Vercel live | No authorized candidate URL or private logs. Configuration and equivalent local headers checked. |
| 44 | PASS | Self-hosted | Packaged localhost and subdirectory smoke tests. No remote server access. |
| 45 | PASS | License review | MIT project code. Runtime inventory, upstream notices, font and OCR redistribution files verified. Not legal clearance. |
| 46 | PASS | Archive integrity | Seven site, source and pack ZIPs, one SDK ZIP and four text packages. See VERIFICATION.json. |
| 47 | PASS | SHA-256 | Two sets of checksums, checked again against actual files. |
| 48 | PASS | Documentation | Current internal links, bilingual counts, compatibility and version inventory. Historical pages have their original context. |
| 49 | PASS | Maintenance simulations | 26 commands in disposable tree with 9 intentional refusals. |
| 50 | PASS | Independent regression review | Private packaging job fixed. Firefox clock discrepancy reproduced, tested and patched. See audit and repeated runs. |

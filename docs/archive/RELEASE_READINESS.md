# Utility404 1.0.0 release readiness

## R12 internal review

See [R12 review](../../docs/releases/R12_REVIEW.md) for the local candidate. Public R11 history follows. No deployment has been requested for this candidate.

Utility404 `v1.0.0-r11` updates the Node.js and npm build settings for Vercel. The browser assets match R10. The application, tool catalog and ZIP filenames use version `1.0.0`. Numbered Git tags identify separately verified rebuilds. R4 remains the audit baseline. The private Studio reviews have separate local packages.

See [R8 review](../../docs/archive/R8_REVIEW.md) for the original ZIP digests, the fresh R7 upgrade replay and historical owner decisions. R9 includes the handoff and resolves the PNG quality control issue from that review. The existing R8 source archive, web assets and tag are unchanged.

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

The stable catalog includes local file processing, an optional persistent workspace, a sequential processing queue, six workflow presets, an installable shell, optional offline engines, and English and Vietnamese coverage for the audited workflows, workspace, privacy controls and offline paths. The workflows in [WORKFLOWS.md](../../WORKFLOWS.md) describe their supported inputs and compatibility rules.

## Support boundaries

- **Implemented within declared formats.** Core raster operations, PDF page assembly and editing, PCM audio edits, ZIP, file checksums and AES-GCM encryption, developer utilities, QR codes and calculators. The audit also verifies exact JSON-to-CSV numbers, workflow format and file-count validation, and ordered batch review.
- **Browser-dependent.** WebP encoding, non-WAV audio and native video decoding, Web Crypto secure contexts and installation controls. Video exports are PNG frames or sheets. The app reports an unknown codec when the browser provides no reliable codec identifier.
- **Partial coverage.** PDF assembly accepts documents without interactive or structured features it cannot preserve. PDF render and text extraction depend on document contents. The watermark uses a local Latin font with Vietnamese glyphs. Vietnamese covers the audited paths, with English fallback for advanced fields and messages outside those paths.
- **Deferred or unsupported.** OCR, Office conversion, PDF password operations, general SVG and GIF transformation, video transcoding, encrypted ZIP, RAR and 7z.
- **Experimental.** The stable catalog has 121 tools and no experimental entries.

## Security and privacy

Browser tests inspect actual file bytes, protected PDF structures, encrypted round trips, canceled work, scoped deletion, restricted previews and same-origin processing. The memory guard estimates live buffers and canvas planes from the job and the browser's device-memory hint. It reserves up to one eighth of the reported memory, with a 1 GiB ceiling. When the browser provides no hint, the working estimate is 256 MiB. These numbers do not measure currently free memory. See [privacy](../../PRIVACY.md) and [security](../../SECURITY.md).

The packaged Node server sends an anti-embedding response policy. The packaged browser smoke checks verify that the policy blocks an iframe while Utility404 opens directly. Verification at a public HTTPS URL depends on the selected deployment host. See [self-hosting](../../SELF_HOSTING.md).

## Audit verification

R8 adds checks for blocked or stalled offline setup, a missing cached asset, an HTML response in place of an asset, recoverable server errors and the R7 upgrade. The catalog check runs a representative case for each of the 121 tools through the production interface and reads the downloaded files. See [the handoff](../../HANDOFF.md) for commands and [project status](../../PROJECT_STATUS.md) for coverage limits. Local results cannot establish that every possible input, target device or hosting configuration works.

See [project status](../../PROJECT_STATUS.md) for the R4 closeout and subsequent Studio test results. The [original audit report](../../AUDIT_REMEDIATION.md) records earlier checkpoints and timing evidence. The physical-device and assistive-technology checklist is in [the maintainer handoff](../../HANDOFF.md).

## Distribution and public launch

The source, web/PWA, self-hosted, PDF offline and all-engine offline ZIPs are tied to the `v1.0.0-r11` tag. `RELEASE.json` lists the Git commit, lockfile checksum, production inventory and package digests. `SHA256SUMS` can be checked with `sha256sum -c SHA256SUMS` from the release directory. `VERIFICATION.json` records archive and packed-site results.

The owner approved the Utility404 name, GitHub push, Pages deployment and publication on 13 December 2026. Verify deployment and release status on GitHub. The original audit records two exact GitHub name collisions and the available public context. Mobile emulation and local anti-embedding checks cover the candidate packages. Physical devices and the selected HTTPS host require their own checks. See [the audit report](../../AUDIT_REMEDIATION.md).

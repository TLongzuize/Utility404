# Utility404 v1.1.0 release readiness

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

The stable catalog includes local file processing, an optional persistent workspace, a sequential processing queue, six workflow presets, an installable shell, optional offline engines, and English and Vietnamese coverage for the audited workflows, workspace, privacy controls and offline paths. The workflows in [WORKFLOWS.md](WORKFLOWS.md) describe their supported inputs and compatibility rules.

## Support boundaries

- **Implemented within declared formats.** Core raster operations, PDF page assembly and editing, PCM audio edits, ZIP, file checksums and AES-GCM encryption, developer utilities, QR codes and calculators. The audit also verifies exact JSON-to-CSV numbers, workflow format and file-count validation, and ordered batch review.
- **Browser-dependent.** WebP encoding, non-WAV audio and native video decoding, Web Crypto secure contexts and installation controls. Video exports are PNG frames or sheets. The app reports an unknown codec when the browser provides no reliable codec identifier.
- **Partial coverage.** PDF assembly accepts documents without interactive or structured features it cannot preserve. PDF render and text extraction depend on document contents. The watermark uses a local Latin font with Vietnamese glyphs. Vietnamese covers the audited paths, with English fallback for advanced fields and messages outside those paths.
- **Deferred or unsupported.** OCR, Office conversion, PDF password operations, general SVG and GIF transformation, video transcoding, encrypted ZIP, RAR and 7z.
- **Experimental.** The stable catalog has 121 tools and no experimental entries.

## Security and privacy

Browser tests inspect actual file bytes, protected PDF structures, encrypted round trips, canceled work, scoped deletion, restricted previews and same-origin processing. The memory guard estimates live buffers and canvas planes from the job and the browser's device-memory hint. It reserves up to one eighth of the reported memory, with a 1 GiB ceiling. When the browser provides no hint, the working estimate is 256 MiB. These numbers do not measure currently free memory. See [privacy](PRIVACY.md) and [security](SECURITY.md).

The packaged Node server sends an anti-embedding response policy. The packaged browser smoke checks verify that the policy blocks an iframe while Utility404 opens directly. Verification at a public HTTPS URL depends on the selected deployment host. See [self-hosting](SELF_HOSTING.md).

## Audit verification

See the [issue-by-issue report](AUDIT_REMEDIATION.md) for the checked formats, browser runs, checkpoint gates and latest timing evidence. The physical-device and assistive-technology checklist is in [the maintainer handoff](HANDOFF.md).

## Distribution and public launch

The source, web/PWA, self-hosted, PDF offline and all-engine offline ZIPs are tied to the local `v1.1.0` tag. `RELEASE.json` lists the Git commit, lockfile checksum, production inventory and package digests. `VERIFICATION.json` records archive and packed-site results. The public launch requires a project-owner decision on the name, authorization to publish and checks on the chosen HTTPS host. The audit records two exact GitHub name collisions and the available public context. See [the audit report](AUDIT_REMEDIATION.md).

# Project status

## v0.5.0 — File Vault

80 working tools. Added 20 file, archive and security utilities, a production Content Security Policy, and storage and deletion controls in the Privacy Center.

Lint, strict TypeScript, 53 unit/integration tests, 52 browser tests and the production build passed. Verified stored and deflated ZIP contents, path validation, exact file split and merge, checksum vectors, AES-GCM roundtrips, wrong passphrases and no network transmission of inputs. The shell JavaScript was 90.72 kB gzip in Vite’s build report.

Archive extraction supports unencrypted ZIP. Native Web Crypto operates on in-memory files and encrypted filenames remain visible. ZIP extraction checks both declared and observed expansion. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.5.0` on `main`. Next milestone is Developer Universe with structured data tools, code formatters, design utilities and calculators.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

# Project status

## v0.6.0 — Developer Universe

121 working tools. Added 41 tools for structured data, formatting, regex, diffs, Markdown, QR codes, design and calculation. Large parsers and editors remain lazy.

Lint, strict TypeScript, 96 unit/integration tests, 64 browser tests and the production build passed. Verified JSON token preservation, CSV quoting, XML and YAML validation, UTF-8 QR roundtrips, calendar math and the restricted Markdown preview across the unit and browser suites. The shell JavaScript was 94.84 kB gzip in Vite’s build report.

The JWT inspector decodes unverified claims. XML DTDs and network-capable preview elements are unsupported. Native numeric calculations use JavaScript floating-point values. Markdown HTML is sanitized before display and regex processing has a cancellable worker and time budget. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.6.0` on `main`. Next milestone is Connected Workspace with file transfer, queues and optional file saving.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

# Project status

## v0.7.0 — Connected Workspace

121 working tools. Added a shared temporary file workspace, batch transfer, sequential background jobs, optional IndexedDB saves, undo for temporary removals and reusable option presets.

Lint, strict TypeScript, 96 unit/integration tests, 72 browser tests and the production build passed. Verified image-to-PDF transfer, result bytes, queue completion, history clearing, and only consented files surviving reload across desktop and mobile browsers. The shell JavaScript was 98.01 kB gzip in Vite’s build report.

Saved files and transient work still depend on browser quota and available memory. Queue jobs run inside the current tab. Secrets and file contents are excluded from automatic persistence. WebKit stores copies as byte buffers. npm reported zero production dependency vulnerabilities.

Git checkpoint `v0.7.0` on `main`. Next milestone is Automation with validated declarative workflows.

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

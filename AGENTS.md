# Utility404 agent notes

Preserve local-only processing, supported existing behavior, and original input files. Add only working catalog entries. Keep expensive processing off the UI thread whenever the browser API permits. Use the typed manifest and processor interfaces, retain output validation, and keep dependencies licensed and self-hosted.

Follow the milestones in [ROADMAP.md](ROADMAP.md). Before a completed checkpoint, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Verify actual output, device layouts, error paths and privacy behavior. Record environment limitations and update [CHANGELOG.md](CHANGELOG.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [HANDOFF.md](HANDOFF.md). Use meaningful local Git commits and tags. Wait for explicit publication authorization.

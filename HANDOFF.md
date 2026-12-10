# Handoff

The current audit branch is `audit-remediation`, with verified checkpoint `audit-a`. The original `v1.0.0` tag remains on `main`.

## Audit checkpoint A — P1 correctness

Fixed video frame and thumbnail seek ordering, exact JSON-to-CSV number spelling and workflow file-count validation. The Builder flags an incompatible step before Run and validates dynamic counts during execution. The browser tests inspect decoded PNG pixels, downloadable CSV bytes and real PDF, WAV and ZIP outputs.

Clean install, lint, strict TypeScript, 103 unit and integration tests, the production build and 124 browser tests passed across four profiles. An additional WebKit media repeat passed 21 cases. The local checkpoint is tagged `audit-a`. Checkpoint B covers stabilization, privacy, localization and offline recovery. Run `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD` to check the working revision.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and `npm audit --omit=dev`. Install Playwright browsers and system dependencies on a clean host. In this Cloud runtime, WebKit uses supplemental libraries in the user-owned browser cache. Run `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e` there. Start the static app with `npm run preview`.

Completed the local release build, separate Web/PWA, self-hosted, source and offline-resource packages, a manual Pages deployment workflow, and runtime license notices. Lint, strict TypeScript, 101 unit/integration tests, 100 browser tests and the production build passed. The cross-browser suite verified real outputs, layouts from 320 to 1440 pixels, keyboard and theme behavior, selected axe checks, local storage deletion, offline packs, and worker updates. Desktop startup measured 186 ms median. The constrained profile measured 505 ms.

OCR, Office conversion and video transcoding remain deferred. Media codecs are browser-dependent, and some detailed Vietnamese UI uses English fallback. The privacy and security checks passed. npm reported zero known vulnerabilities in the full audit, and the build copied notices for 42 runtime packages.

Future work can broaden codec, localization and physical-device coverage. See [release readiness](RELEASE_READINESS.md). See [the architecture](ARCHITECTURE.md), [privacy model](PRIVACY.md), and [roadmap](ROADMAP.md).

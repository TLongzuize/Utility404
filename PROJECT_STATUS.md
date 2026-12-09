# Project status

## v0.1.0 — Foundation

The `v0.1.0` checkpoint on `main` contains 15 working tools, the responsive app shell, search, themes, settings, local preferences, and on-demand worker processing. The source and production assets are available locally.

Lint, TypeScript, 34 unit and integration cases, production build, and 8 browser cases passed across desktop Chromium, mobile Chromium emulation, Firefox and WebKit. WebKit ran with the missing host libraries supplied in user-owned storage. The first production shell measured 83.85 kB gzip JavaScript and 5.94 kB gzip CSS in Vite's build report. No offline installation or native-device benchmark has run yet.

Verified browser cases include keyboard search, JSON output bytes and filename, malformed input and retry, theme persistence, history deletion, narrow layout, and same-origin GET-only processing. The production dependency audit reported zero vulnerabilities.

Next checkpoint is [v0.2.0 — Pixel Workshop](ROADMAP.md).

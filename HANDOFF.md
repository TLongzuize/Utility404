# Handoff

The workspace is on `main`. Verify the working revision using `git status --short --branch`, `git log -1 --oneline` and `git tag --points-at HEAD`.

Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Install Playwright browsers if needed. In the current Cloud runtime, WebKit loads libraries from its user-owned browser cache and runs with `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e`. Use the normal Playwright dependency installer on a clean supported host. Preview with `npm run preview`.

The verified starting point is the v0.1.0 tag on main. Add the v0.2.0 image engine and tests. Use actual browser decoding and encoding checks, preserve originals, and verify downstream output before exposing a format.

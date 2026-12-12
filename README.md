# Utility404

**Everything you need. Nothing to pay.**

Utility404 by FORGE404 STUDIOS is a free, open-source browser workspace for everyday utility tasks. Tool inputs stay on the device. The app requires no account or processing service.

## Studio review

The [design and compatibility review](DESIGN_REVIEW.md) compares this branch with R4. The 121 tools and app still display 1.0.0. The Studio review uses the local rebuild tag `v1.0.0-r5`. Public release and deployment await owner approval.

## Run locally

Use Node.js 22.12+ or 24 and npm. Install from the lockfile with `npm ci`.

```sh
npm run dev
npm run build
npm run preview
```

Serve `dist/` over HTTPS or localhost. The build uses relative asset paths and hash routes, so a static host can serve it at a subdirectory without rewriting routes. Opening `index.html` from the filesystem does not provide a supported origin for workers.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
npm audit --omit=dev
```

The [tool registry](src/tools/registry.ts) determines which tools are available. See [project status](PROJECT_STATUS.md), the [roadmap](ROADMAP.md), [architecture](ARCHITECTURE.md), [privacy](PRIVACY.md), and [security reporting](SECURITY.md). Original code is available under the [MIT License](LICENSE). Third-party assets retain their [respective licenses](THIRD_PARTY_NOTICES.md).

## Offline use and installation

Open the production build over HTTPS or localhost. The app caches its shell and foundation tools. The Privacy Center installs optional PDF or all-tool resources and clears cached engines. Use the browser’s app-install menu or the installation control where available. On iOS, use **Share → Add to Home Screen**. Apply updates with the Privacy Center’s reload control.

The settings page offers English and Vietnamese for navigation, the catalog and common controls. Some detailed tool descriptions, processor messages and format options remain in English.

## Distribution

Build the static bundle with `npm ci` and `npm run build`. The complete bundle is in `dist/`. At a clean, tagged release, run `npm run release:packages` with Git, ZIP, UnZip and Playwright Chromium available. It installs and builds from the exact source archive, verifies the five ZIPs and runs offline smoke checks against the packed sites. It writes the ZIPs, `SHA256SUMS`, `RELEASE.json` and `VERIFICATION.json` to `release/<tag>/`. For a rebuild of an existing version, use a numbered tag and pass it explicitly, for example `npm run release:packages -- v1.0.0-r5`. The archive names use the package version and the provenance names the exact rebuild tag and commit.

See [Self-hosting](SELF_HOSTING.md), [Workflow definitions](WORKFLOWS.md), and the [v1.0.0 release assessment](RELEASE_READINESS.md).

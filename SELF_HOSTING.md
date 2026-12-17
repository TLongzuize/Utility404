# Self-host Utility404

Extract the self-hosted ZIP. Its `site/` directory contains the production app, service worker, icons, PDF resources and license notices. Use Node.js 22.12 or newer to start the included local server.

```sh
node serve.mjs --root site --port 8173
```

Open `http://127.0.0.1:8173/` on the same computer. To test a project subdirectory, add `--prefix utility404` and open `http://127.0.0.1:8173/utility404/`. The server binds to loopback by default. Its responses set `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.

For an HTTPS host, use the same `site/` directory as the web root and configure equivalent response headers. The following Caddy configuration serves a dedicated HTTPS origin. Replace the host and filesystem path with your own values.

```caddyfile
utility.example.org {
    root * /srv/utility404/site
    header {
        Content-Security-Policy "frame-ancestors 'none'"
        X-Frame-Options "DENY"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "no-referrer"
        Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    }
    @revalidate path / /index.html /sw.js
    header @revalidate Cache-Control "no-cache"
    file_server
}
```

Utility404 uses relative asset paths and hash routes. Keep the service worker, PDF resources, fonts and licenses with the app. Serve JavaScript modules and WebAssembly with their standard MIME types. Keep `index.html` and `sw.js` revalidating and use immutable caching only for assets whose filenames include build hashes.

The HTML meta policy constrains scripts, workers and resource fetches. The browser enforces `frame-ancestors` only from an HTTP response header. GitHub Pages offers no custom response-header configuration. The production build works there when the repository owner authorizes the manual Pages workflow. Use a host that supports response headers when anti-embedding is required.

Verify the actual HTTPS response at the chosen deployment path before launch. A successful loopback test covers the included Node server. It cannot establish the headers that a separate host or proxy sends.

```sh
curl --head https://utility.example.org/
```

The offline resource ZIPs are tied to a build. Compare `PACK.json` to `site/RELEASE.json` before placing its `site/` files alongside the matching build. The complete Web/PWA and self-hosted ZIPs already include these assets. No extra resource ZIP is needed for GitHub Pages or localhost. For browser use while disconnected from the host, optionally save those assets in Settings → Advanced settings. Prepare temporary files for export before accepting a worker update and reloading the app.

## Check the deployed files

In a matching source checkout, run the following only on an approved test URL. Use the final app directory with its trailing slash. The script requests the entry page and every file in the local build using GET. It sends no cookies, skips redirects and stops at the first mismatch. It checks the five response headers above against the exact server configuration, compares decoded bytes by length and SHA-256, checks module and engine MIME types and requires revalidation of HTML and the service worker.

```sh
node scripts/verify-host.mjs https://utility.example.org/utility404/ dist
```

Review differences manually if a proxy supplies equivalent or stricter policies. GitHub Pages may lack required headers. Record that limitation separately. Also test installation, worker scope, offline processing and rollback in a browser on the approved host.

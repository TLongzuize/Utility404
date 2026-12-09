# Self-host Utility404

The self-hosted ZIP contains a `site/` directory with the production app, service worker, icons, PDF resources and license notices. Serve that directory over HTTPS. A web server on localhost also supports the secure browser APIs needed for development and local use.

```sh
cd site
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit `http://127.0.0.1:8000/` in a browser running on the same machine. To use another static server, configure its document root to the contents of `site/`. The app supports a subdirectory and uses hash routes. Keep the entire directory together, including the service worker and PDF resources. Set standard MIME types for JavaScript modules, `.wasm`, `.webmanifest` and fonts.

For GitHub Pages, enable GitHub Actions as the site source and run the repository's manual Pages deployment workflow when publication is authorized. The workflow builds the same static assets. Uploading a Pages artifact does not require a processing backend.

Host on a dedicated origin if you share access with other applications. Add a response-header `Content-Security-Policy: frame-ancestors 'none'` on hosts where this is supported. The included meta policy covers scripts, workers and resource fetches. GitHub Pages does not support custom response headers.

Serve `index.html` and `sw.js` with revalidation. Hashed JavaScript and CSS can be cached as immutable resources. Publish each build as a complete directory. The Privacy Center checks for updates and lets users activate them with a reload. Download or save temporary output first.

Offline resources in separate ZIPs are build-specific. To stage those resources on another host, merge the archive's `site/` contents into the matching build directory and verify `PACK.json`. To install resources for browser use, choose the corresponding pack in Utility404’s Privacy Center while connected to that host.

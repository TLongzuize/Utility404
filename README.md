<p align="center"><img src="public/assets/app-192.png" width="80" alt=""></p>
<h1 align="center">Utility404</h1>
<p align="center"><strong>Everything you need. Nothing to pay.</strong></p>
<p align="center">130 tools · 10 categories · Browser-local processing · MIT</p>
<p align="center"><strong>English</strong> · <a href="README.vi.md">Tiếng Việt</a>　|　<a href="#quick-start">Quick start</a> · <a href="#tool-catalog">Tools</a> · <a href="#packages">Packages</a></p>

<p align="center">
  <strong>Open Utility404</strong><br>
  <a href="https://utility404.vercel.app/">utility404.vercel.app</a> ·
  <a href="https://tienich404.vercel.app/">tienich404.vercel.app</a> ·
  <a href="https://tlongzuize.github.io/Utility404/">GitHub Pages</a>
</p>

![Utility404 home in light mode with search and popular tools](docs/images/utility404-en.png)

**Utility404** is a free, open-source toolbox by **FORGE404 STUDIOS™**. Turn a folder of receipt photos into one PDF, check a download against a checksum or clean up a CSV. Your browser does the work on your device. No account, ads, subscriptions or paid APIs.

> **v1.1.0-r1** · **EVOLUTION · Local release candidate**. The public links above still point to R11. [Release checks](RELEASE_READINESS.md) · [Developer guides](docs/README.md) · [Individual tool versions](docs/releases/TOOL_VERSIONS.md)

### What's new

- Read printed images and scanned PDFs in English or Vietnamese. Review accents and numbers before using recognized text.
- Open **Extension Center**, inspect the steps and permissions, then install a text pipeline. Disable it, roll back an update or uninstall locally. Check the source of community packages.
- Filter and sort workspace files, duplicate steps and search in either language. Only an explicit one-time action shares a workflow result with an extension.

## Quick start

Use **Node.js 24** for either option. Open the URL served by the app. Opening `index.html` directly from disk can prevent workers from starting.

### Run the packaged app

Extract the **self-hosted** ZIP and run this command beside `serve.mjs`. All app resources are included.

```sh
node serve.mjs --root site --port 8173
```

Open [127.0.0.1:8173](http://127.0.0.1:8173/) on the same computer. Keep the terminal open while using the app.

### Run from source

In the directory containing `package.json`, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For an offline or installation test, stop the development server and use the production build.

```sh
npm run build
npm run preview
```

### Try a workflow with sample data

1. Open **Workflow Builder** and select **Resize images and make a PDF**.
2. Choose **Use sample inputs**, then **Run workflow**.
3. Download `images.pdf` and open it. The sample produces a one-page document.

Use **Workspace** to send results to another compatible tool. For repeated jobs, start from one of seven presets, change the steps and [save or export the workflow](WORKFLOWS.md).

## Tool catalog

Press <kbd>Ctrl</kbd> + <kbd>K</kbd> or <kbd>⌘</kbd> + <kbd>K</kbd> to search. Pin favorites for quick access. Choose English or Vietnamese and a light or dark theme in Settings. Some advanced messages remain in English.

<details>
<summary><strong>PDF Tools</strong> · 17</summary>

- Merge PDF
- Split PDF
- Extract PDF Pages
- Remove PDF Pages
- Reorder PDF Pages
- Rotate PDF Pages
- PDF Page Preview
- PDF to Image
- Image to PDF
- PDF to Text
- Add PDF Page Numbers
- Add PDF Watermark
- PDF Metadata Viewer
- PDF Metadata Editor
- Fill PDF Form
- PDF Page Inspector
- Scanned PDF to Text

</details>

<details>
<summary><strong>Image Tools</strong> · 16</summary>

- Image Converter
- Image Compressor
- Image Resizer
- Image Cropper
- Rotate & Flip Image
- Image Metadata Viewer
- Remove Image Metadata
- Image Watermark
- Image Filters
- Color Extractor
- Image Comparison
- Image Collage
- Image to Base64
- Base64 to Image
- Favicon Generator
- Image to Text

</details>

<details>
<summary><strong>Audio Tools</strong> · 12</summary>

- Audio to WAV
- Audio Cutter
- Audio Merger
- Reduce WAV Size
- Audio Volume
- Audio Fade
- Audio Speed
- Peak Normalization
- Audio Waveform
- Audio Properties
- Trim Audio Silence
- Mono / Stereo Converter

</details>

<details>
<summary><strong>Video Tools</strong> · 3</summary>

- Video Properties
- Extract Video Frame
- Video Thumbnail Sheet

</details>

<details>
<summary><strong>File &amp; Archive</strong> · 14</summary>

- Create ZIP
- ZIP Contents
- Extract ZIP
- File Comparison
- Batch File Renamer
- File Size Analyzer
- Duplicate File Detector
- File Signature Inspector
- File Metadata Viewer
- File to Base64
- Base64 to File
- Split File
- Merge File Parts
- DOCX to Text

</details>

<details>
<summary><strong>Developer Tools</strong> · 24</summary>

- JSON Formatter
- JSON Validator
- JSON Minifier
- Base64 Encoder / Decoder
- URL Encoder / Decoder
- Unix Timestamp Converter
- UUID Generator
- JSON Tree Viewer
- JSON to CSV
- CSV to JSON
- YAML Formatter & Converter
- XML Formatter & Validator
- HTML Formatter
- CSS Formatter
- JavaScript Formatter
- SQL Formatter
- Regex Tester
- Text & Code Diff
- HTML Entity Encoder / Decoder
- JWT Inspector
- Number Base Converter
- Markdown Workspace
- JSON Pointer Index
- URL Slug Maker

</details>

<details>
<summary><strong>Text Tools</strong> · 13</summary>

- Word Counter
- Case Converter
- Remove Duplicate Lines
- Sort Lines
- Find and Replace
- Whitespace Cleaner
- Line Numbering
- Unicode Inspector
- Text Reversal
- Text Normalization
- Lorem Ipsum
- UTF-8 Hex Encoder / Decoder
- Word Frequency

</details>

<details>
<summary><strong>Security &amp; Privacy</strong> · 9</summary>

- Password Generator
- Passphrase Generator
- File Checksum
- File Integrity Checker
- HMAC Generator
- Encrypt File
- Decrypt File
- Text Hash
- Secure Random Bytes

</details>

<details>
<summary><strong>Web &amp; Design</strong> · 10</summary>

- QR Code Generator
- QR Code Reader
- Color Converter
- Color Palette Generator
- CSS Gradient Generator
- CSS Shadow Generator
- Contrast Checker
- Aspect Ratio Calculator
- URL Parser
- Query String Editor

</details>

<details>
<summary><strong>Calculators</strong> · 12</summary>

- Scientific Calculator
- Percentage Calculator
- Unit Converter
- Data Storage Converter
- Temperature Converter
- Time Zone Converter
- Date Difference
- Age Calculator
- Ratio Simplifier
- Average Calculator
- Descriptive Statistics
- Loan Payment

</details>

**Format limits** · Image output depends on browser encoders. Quality applies to JPEG and WebP. Audio edits export WAV. Video tools inspect properties and export PNG frames or thumbnail sheets. PDF text extraction needs a text layer. For scanned pages use Scanned PDF to Text. Some protected or structured PDFs cannot be edited safely.

## Privacy and storage

| Data | What happens to it |
| --- | --- |
| Inputs and results | Processing stays in the browser. Utility404 leaves originals intact. Download results before closing or reloading the tab. |
| Workspace | Temporary by default. Enable local persistence and explicitly save selected files to IndexedDB to keep them. |
| Preferences and workflows | Saved locally. Check workflow settings for private text, watermarks or filenames before sharing a definition. |
| Network | The browser fetches app assets and engines from the host. The host can log requests and IP addresses. Utility404 has no built-in analytics or file uploads. |

Use **Privacy Center** to inspect storage and clear saved data. Downloads remain on your device. Large jobs depend on available memory, storage and codec support. Try smaller batches if your device runs low on memory. [Read the privacy guide](PRIVACY.md).

## Offline use and updates

**Do I need an offline pack?** No, if you are online or your local server is running. Packs help when you plan to disconnect.

1. Open the production build over HTTPS or localhost. Wait for **Ready offline**. This covers the app shell and basic tools.
2. In **Settings → Advanced settings**, install an OCR language for images and add the PDF pack for scans. Alternatively, choose **Install PDF pack** or **Install all engines** as needed. Test your intended workflow offline before leaving.
3. To install the app, use your browser’s install menu. On iOS, choose **Share → Add to Home Screen**.

If setup stalls, check site storage permissions, free space and connectivity, then choose **Retry offline setup**. Save work before **Reload to update**. Browsers can evict cached files, so recheck packs after updates.

## Packages

| Archive | Choose it for |
| --- | --- |
| `utility404-source-v1.1.0.zip` | Development, tests and documentation |
| `utility404-web-pwa-v1.1.0.zip` | Static hosting, including GitHub Pages |
| `utility404-self-hosted-v1.1.0.zip` | Running locally with the included Node.js server |
| `utility404-offline-pdf-v1.1.0.zip` | PDF processing resources |
| `utility404-offline-ocr-eng-v1.1.0.zip` | English OCR |
| `utility404-offline-ocr-vie-v1.1.0.zip` | Vietnamese OCR |
| `utility404-offline-all-v1.1.0.zip` | All optional processing resources |

Archive names use the app version. Check `RELEASE.json` for the exact tag and commit, and `VERIFICATION.json` for package checks. With all seven ZIPs and a trusted `SHA256SUMS` in one directory, run the following on Linux.

```sh
sha256sum -c SHA256SUMS
```

### Static hosting

Serve the **contents** of `dist/` or the extracted Web/PWA package over HTTPS. Relative assets and hash routes support project paths such as `/Utility404/` without route rewrites. Keep `sw.js` beside `index.html`. See [self-hosting](SELF_HOSTING.md) for headers, caching and subdirectory testing.

## Development

The React and TypeScript interface uses Vite. The [registry](src/tools/registry.ts) lists tool manifests. Workers run expensive operations where browser APIs allow. See [architecture](ARCHITECTURE.md) and the [design review](docs/archive/DESIGN_REVIEW.md).

After `npm ci`, run the following checks from the project root.

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run plugin:test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
npm run catalog:verify
npm audit --omit=dev
```

For an upgrade test, follow [HANDOFF.md](HANDOFF.md) with a previous Web/PWA build. To reproduce the release packages, use a separate clean checkout of `v1.1.0-r1` with Git, Zip, UnZip and Playwright Chromium installed. Run `npm run release:packages -- v1.1.0-r1`. Output goes to `release/v1.1.0-r1/`. Keep original archives separate.

## Community and license

- **Contribute** · [Project status](PROJECT_STATUS.md) · [Contribution guide](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md)
- **Follow development** · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md)
- **Report a vulnerability privately** · [Security policy](SECURITY.md)

Original code © 2026 FORGE404 STUDIOS™. Licensed under the [MIT License](LICENSE). Third-party libraries and assets retain their [own licenses](THIRD_PARTY_NOTICES.md).

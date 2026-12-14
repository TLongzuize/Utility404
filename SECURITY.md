# Security policy

Report vulnerabilities privately through the repository's **Security → Report a vulnerability** feature where available. For an unpublished or self-hosted checkout, contact the maintainer who provided it using a private channel. Include the affected revision, browser, impact and a synthetic reproducer. Keep secrets and personal files out of reports. The latest maintained milestone receives fixes.

## Threat model

The static application processes untrusted data from local inputs. The origin and deployed build are trust boundaries. An administrator who changes the bundle, another app on the same origin, or a privileged browser extension can affect that boundary. Host Utility404 on a dedicated HTTPS origin when possible.

Workers isolate CPU-bound processing from the interface and are terminated after each job or cancellation. The interface renders results as text. It does not evaluate user-provided programs. The runner checks estimated working memory before known buffer-heavy operations. File decoders and canvas builders also check geometry when it is available. Estimates depend on the browser and format. They cannot measure available native memory or prevent every browser allocation failure. Filenames are sanitized before creating downloads.

The PDF preview uses PDF.js to render pixels in a worker. Utility404 does not initialize the PDF scripting runtime or expose interactive PDF content in the page. The PDF editor can preserve content present in the source. Treat exported PDFs as untrusted when opening them in other programs. Strict page assembly rejects forms, signatures, annotations, bookmarks and recognized structured features. An explicit portable copy can keep ordinary HTTP(S) links while dropping bookmarks and tags. Unsupported features stay blocked.

ZIP extraction validates entry paths and types, checks declared sizes and expansion ratios, then streams and verifies actual output length and CRC. High declared expansion can be explicitly allowed after inspection. Only unencrypted ZIP archives are supported. File downloads flatten paths and deduplicate names. The production build sends a meta Content Security Policy for same-origin code and workers, with local media allowed via Blob URLs. The packaged local server sends an anti-embedding response policy. Enable equivalent response headers on the chosen production host and verify them at the deployed URL. See [self-hosting](SELF_HOSTING.md).

The Utility404 encrypted file envelope begins with the eight ASCII bytes `U404AES1`, followed by 16 random salt bytes, a 12-byte random nonce, and ciphertext with a 16-byte GCM tag. The complete header is authenticated as additional data. Web Crypto derives a fresh AES-256-GCM key per file using PBKDF2-HMAC-SHA-256 and 600,000 iterations. Data is exported only after the authentication check succeeds. Use a high-entropy passphrase and retain it securely. Filenames and sizes remain visible.

The release audit exercised malformed inputs, exact binary round trips, archive path validation, authenticated encryption, workflow schema rejection, restricted Markdown, local-only requests, and cache and worker updates. File previews require an image signature for supported raster formats. Host-side security headers, third-party browser extensions and operating-system malware remain separate trust boundaries.

Review the [extension threat model](docs/security/EXTENSION_SECURITY.md) before changing the restricted interpreter. An integrity digest does not prove authorship. The service worker and OCR loader must only use version-matched same-origin assets. The main application requires a secure origin or localhost for full functionality. The response policy on Vercel still needs live verification.

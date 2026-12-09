# Security policy

Report vulnerabilities privately through the repository's **Security → Report a vulnerability** feature where available. For an unpublished or self-hosted checkout, contact the maintainer who provided it using a private channel. Include the affected revision, browser, impact and a synthetic reproducer. Keep secrets and personal files out of reports. The latest maintained milestone receives fixes.

## Threat model

The static application processes untrusted data from local inputs. The origin and deployed build are trust boundaries. An administrator who changes the bundle, another app on the same origin, or a privileged browser extension can affect that boundary. Host Utility404 on a dedicated HTTPS origin when possible.

Workers isolate CPU-bound processing from the interface and are terminated after each job or cancellation. The interface renders results as text. It does not evaluate user-provided programs. Device memory limits still apply. Excessive allocations can cause a browser to terminate a worker or tab. Filenames are sanitized before creating downloads.

The PDF preview uses PDF.js to render pixels in a worker. Utility404 does not initialize the PDF scripting runtime or expose interactive PDF content in the page. The PDF editor can preserve content present in the source. Treat exported PDFs as untrusted when opening them in other programs. Page assembly rejects documents with forms, signatures, annotations, bookmarks, and recognized structured features.

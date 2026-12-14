# Architecture

Vite builds a static React and TypeScript shell. Hash routing supports portable subdirectory deployments. The shell owns navigation, focus, theme, and browser preferences. Tool metadata is defined independently in `src/tools` and assembled by the registry. A manifest declares options, supported formats, browser needs, validation, accessibility, offline behavior, and limits.

The lazy tool screen renders manifest controls and passes a typed job to `runTool`. Module workers load a processor pack on demand and return structured text, facts and files. Processors accept data and options without React, so a future host such as ForgeOS can reuse them. The worker reports completed units if the operation provides a measurable total. Canceling terminates the worker.

Browser settings contain a theme preference, favorites and recent tool identifiers. Form input and output stay in memory. Object URLs for downloads are revoked after the browser has had time to access them.

Tests cover registry integration, processors, browser behavior and downloaded output. The CI workflow builds and tests a clean checkout.

The image pack shares a raster signature validator and worker canvas adapter. It processes separate batch items sequentially. The tool screen previews browser-safe raster formats via revocable object URLs, shows byte totals and passes multi-file results to a separate, lazy ZIP writer. Selecting a file snapshots the browser's live FileList before clearing the input.

The PDF pack uses pdf-lib for page assembly and editing. PDF.js parsing runs in a nested, same-origin module worker. Rendering uses a worker canvas and local PDF resources. The editor rejects unsupported structures before page assembly. Page lists are validated against the parsed document before dereferencing a page.

The media pack decodes PCM WAVE and applies audio operations in a worker. Other supported recordings use the browser's native audio decoder and transfer decoded channel buffers to the worker. Video operations use the browser element decoder, await real frame seeks, and explicitly release the element and object URL. Audio and video controls accept playback metadata as reported by the browser.

The file pack splits binary operations, archive I/O and Web Crypto into separate lazy modules. File comparison uses bounded slices. Encryption uses a versioned authenticated envelope. ZIP extraction validates filenames and estimates expansion before decoding one entry at a time.

Developer processors load specific formatters and converters as needed. The JSON tree retains scalar tokens and duplicate keys, and renders branches only when expanded. The Markdown screen renders an allowlisted DOMPurify result and blocks external assets. Code formatters operate on plain text without evaluating user code.

The local workspace provides a shared, observable in-memory file list, a sequential queue, and recent job outcomes. A transfer passes real File references between tool routes. Queue inputs are discarded after success and may be retained after a failure for retry until finished jobs are cleared. The queue stores result files temporarily. Explicit local saving uses an IndexedDB transaction and can restore files across reloads. Presets save only numeric, checkbox and predefined option selections.

The workflow runner feeds validated results into the next registered step through the shared processing API. Workflows use a fixed JSON schema, a curated allowlist, option validation and format checks. Their definitions can be saved locally or exported independently of files and text inputs. See [WORKFLOWS.md](WORKFLOWS.md).

The production build generates a scoped service worker and lists exact cacheable assets. It pre-caches the shell and foundation tools. Opening a tool briefly triggers preparation of its engine from the build-time static import graph. Data Saver skips this speculative step when the browser exposes the preference. Dynamic imports still cache on demand. The worker accepts an engine key from a fixed map and never takes a resource URL from the caller. Cache deletion increments a generation counter to prevent in-flight preparation from repopulating cleared entries. Only tools with known self-contained dependencies report offline readiness from the static graph. Others require a confirmed complete pack for that indicator.

Settings → Advanced settings holds the optional PDF and all-engine packs, cache controls and update activation. Registration checks for updates on startup. Reconnection triggers an update check, as does returning to a visible tab at least an hour after the last automatic check. Active tabs retain control of reload timing. The worker never caches user file contents or tool outputs.

## EVOLUTION

The [architecture changes](docs/architecture/ARCHITECTURE_EVOLUTION.md) explain module discovery, local recognition, restricted text extensions, offline packs and maintenance tests. See [compatibility](docs/architecture/COMPATIBILITY.md) and the [version inventory](docs/releases/TOOL_VERSIONS.md). The [developer index](docs/README.md) links current protocols and preserves older reviews.

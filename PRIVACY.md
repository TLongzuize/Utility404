# Privacy

Utility404 processes files and text in the local browser. It has no accounts, analytics or upload endpoint. The host serves the application, fonts, images, and lazily loaded code. The host may collect ordinary access logs such as IP addresses and asset paths. The app does not put tool inputs in URLs.

The browser stores appearance, favorited tool identifiers and recent tool identifiers. Settings lets you turn off recent tools. The Privacy Center exports preferences and clears recent identifiers. Tool inputs and results last while the tool is open. Downloads are managed by the browser and operating system.

The workspace holds files and job outcomes in the current tab by default. File saving requires enabling the feature and selecting specific files to save. Utility404 stores those selected copies in IndexedDB on this origin. Delete saved copies from the Privacy Center or disable saving from the workspace to clear that store. Temporary files remain available in the current tab until removed, reloaded or closed.

Processing history includes tool names, times and outcomes. It stays in the current tab and can be cleared. The queue holds inputs for waiting, running and retryable jobs in this tab. Removing workspace files leaves those queue inputs in the tab. Clearing finished jobs releases their retry inputs. Reloading or closing the tab releases the queue.

Tool option presets store numeric, checkbox and select settings. Workflow definitions are saved only by an explicit action. Their options can contain free-form text, such as a watermark or filename. The Privacy Center exposes counts and a review link and can delete those definitions independently of settings and saved files. Workflow inputs and results stay in the open workflow unless you export a result or save it to the workspace.

The production service worker caches public same-origin application resources. It only handles known build assets and the scoped app-shell URL. Opening a tool can request its engine code from this host. Reconnection or returning to an older tab can trigger a service worker update check. These requests carry no tool inputs. Optional offline packs use the same host. Clear tool caches through Settings → Advanced settings or follow the storage link from Privacy Center. Browser storage estimates include these origin caches and may include other data on that origin.

## OCR and extensions

Recognition runs in a worker using the site's static WebAssembly and language files. The host can see asset requests, including a language choice. Recognition inputs, results and filenames stay on the device. Select the matching language pack before going offline. Remove cached resources in Settings. Keep originals and check sensitive numbers against the scan.

Extension Center stores approved definitions, enabled state and one rollback copy per ID on this origin. The interpreter reads only text submitted there or shared once from a workflow. It does not grant file or network capabilities. Uninstall each extension in Extension Center to remove its versions. Clearing a resource pack does not remove installed definitions or existing downloads.

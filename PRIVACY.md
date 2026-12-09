# Privacy

Utility404 processes files and text in the local browser. It has no accounts, analytics or upload endpoint. The host serves the application, fonts, images, and lazily loaded code. The host may collect ordinary access logs such as IP addresses and asset paths. The app does not put tool inputs in URLs.

The browser stores appearance, favorited tool identifiers and recent tool identifiers. Settings lets you turn off recent tools. The Privacy Center exports preferences and clears recent identifiers. Tool inputs and results last while the tool is open. Downloads are managed by the browser and operating system.

The workspace holds files and job outcomes in the current tab by default. File saving requires enabling the feature and selecting specific files to save. Utility404 stores those selected copies in IndexedDB on this origin. Delete saved copies from the Privacy Center or disable saving from the workspace to clear that store. Temporary files remain available in the current tab until removed, reloaded or closed.

Processing history includes tool names, times and outcomes. It stays in the current tab and can be cleared. Presets store numeric, checkbox and select settings. Passwords, free-form text inputs, and tool results are excluded from automatic persistence.

The production service worker caches public same-origin application resources. It only handles known build assets and the scoped app-shell URL. Optional offline packs are downloaded from the same host. Clear tool caches from the Privacy Center. Browser storage estimates include these origin caches and may include other data on that origin.

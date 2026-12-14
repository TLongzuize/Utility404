# .u404plugin format 1

A UTF-8 JSON object with exactly two properties, definition and sha256. Serialize with the SDK. The host requires compact JSON equivalent to JSON.stringify of the parsed object in the same property order with optional outer whitespace. Duplicate fields are rejected by reserialization. Maximum encoded input is 65,536 bytes. SHA-256 covers the UTF-8 bytes of JSON.stringify(definition) and uses lowercase hexadecimal. Reordering definition fields requires rebuilding. The checksum cannot identify the author.

The definition has schema and api equal to 1, kind text-pipeline, id of two to five lowercase dot-separated segments up to 80 characters, version with three decimal components, author, license, localized name and description (both en and vi), permissions exactly ["input.text","output.text"], and steps containing 1–16 operations. See sdk/examples/forge404.clean-list.json for a complete input. Labels must be nonempty and at most 320 UTF-16 units. Angle brackets and Unicode control and format characters are rejected.

No ZIP, URL, executable, custom icon, expression language, dependency resolution, attachment, file path or remote resource is supported. Only text entered in the extension or explicitly passed once from a workflow result is accepted. Each install replaces one storage value with the new enabled version and the previous definition. A failed write leaves the original value. The identifier is isolated from built-in routes. Uninstall removes the value. Unreadable records can be deleted without loading them. There is no per-extension persistent text history.

TDK drafts are source code. PDF and OCR offline packs are assets matched to a particular app build. Workflow JSON v1 defines registered operations. None can be installed as a plugin.

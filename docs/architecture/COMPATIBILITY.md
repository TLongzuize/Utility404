# Contract compatibility

| Surface | Candidate | Policy |
| --- | --- | --- |
| Web application | 2.0.0 | Local build tag v2.0.0-r2. Earlier v1.1.0-r1 and v1.1.0 are immutable. ZIP names use the app version. Verify the release tag and commit separately. |
| Built-ins | [individual inventory](../releases/TOOL_VERSIONS.md) | R11 and R12 both reported 1.0.0. IDs, categories and hash routes retained. No inferred version from package.json. |
| Tool API | 1 | Typed jobs and results are internal. Older implementations use the grouped adapters. No arbitrary code import. |
| Workflow JSON | 1 | Named step IDs and string options. Only supported IDs, option shapes, transitions and major 1. Add a tested migration before accepting any new major. No extension step from JSON. |
| SDK | 1.0.0 | Node 24, its own SemVer and separate archive. Host API and text package schema each require integer 1. Unknown fields fail closed. |
| Extensions | individual SemVer | Updates must be newer, validated and approved. Local rollback restores a disabled copy. Untrusted definitions cannot change host API versions. |
| Engines | catalog/contracts.json | Host engine wrappers have independent versions. Tesseract core 6.1.2 and trained data are pinned by path, size and digest. Package-lock records library versions. |
| Packs | build-specific | Use only with matching build and entrypoint hash. Schema 1. Build identity includes the app version and schema. Cache update may require reinstall. Do not mix two builds. |
| Data | existing keys | Local preferences, saved workflows, queue scope and explicit workspace persistence retained. Extension state uses its own key per ID. |

Check `npm run versions:check` and `npm run tool:validate` before release. A new tool API, schema, storage key or permission needs explicit backward-compatibility tests. Run an upgrade using an earlier packed app, a saved definition and an explicitly saved file. Origin changes, private browsing eviction or a manual browser reset may make data unavailable. Copy exported workflows and original files before changing hosts.

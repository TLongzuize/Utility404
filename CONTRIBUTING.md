# Contributing

Use the setup and verification commands in [README.md](README.md). Update the relevant manifest and processor with each tool change, and add deterministic cases for malformed inputs or a regression. Generate file fixtures in tests or document their public-domain or open license.

Keep processor functions independent of React. Register only working tools. Check keyboard operation, error messages, mobile sizing and generated file contents before opening a pull request. Document format and browser limits in the manifest and update the release records for the milestone. See [ARCHITECTURE.md](ARCHITECTURE.md).

Read [the developer guide](docs/README.md). Follow the [per-tool version review](docs/development/TOOL_DEVELOPMENT.md) and include the reason for every affected tool, including shared-engine changes. Run `npm run format:check`, `npm run versions:check`, the relevant regression and the full release suite. Keep user documents, tokens and private traces out of public issues. See [private reporting](SECURITY.md).

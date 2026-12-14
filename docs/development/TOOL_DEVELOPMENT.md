# Trusted tool development

Start with Node 24 and `npm ci`. Use the [extension SDK](PLUGIN_DEVELOPMENT.md) for untrusted declarative packages. Only reviewed repository code may implement a processor.

## Three files for a normal tool

1. Look up collisions with `npm run tool:list`. Try `npm run tool:create -- --id fixture-width --category text --kind text --dry-run`. Repeat without the last flag. The CLI refuses unknown categories, duplicate tool IDs and overwrites. Drafts stay outside the registry under drafts/.
2. Edit manifest.json and processor.ts. Replace the skeleton test with a real assertion in tests/integration/fixture-width.test.ts. Use [word frequency](../../src/builtins/word-frequency) or [loan payment](../../src/builtins/loan-payment) as a reference. Write EN/VI names, descriptions, limits and translated field labels, a distinct pixel glyph and a useful sample. Declare formats, file count expectations, api 1, version 1.0.0. Validate actual bytes and options at runtime. Check error cases and the downloaded output.
3. Move the completed pair into src/builtins/fixture-width/. Folder and ID must agree. The manifest glob is eager, processors are loaded lazily inside the module worker. No central switch edit. Run `npm run format`, `npm run catalog:update` and inspect the changed snapshot, bilingual guides and generated sprite. Add a deterministic offline case to scripts/verify-catalog.mjs if generic sample checks cannot verify the output. Never install an unfinished draft.
4. Declare the version decision as below, run `npm run test:tool -- fixture-width`, `npm run tool:validate`, build and run `npm run catalog:verify`. Test the new route, keyboard, errors, cancellation, privacy and offline mode on the browser matrix. The demonstration in scripts/check-maintenance.mjs exercises the integration in a disposable tree.

The CLI supports text, calculator, file and batch. Calculators declare typed fields. Document readers use files, checkMemory, narrow signatures, abort signals and sequential work. See src/builtins/docx-text and image-ocr. Only Text and JSON module outputs are currently supported. For explicit workflow support set workflow to text or file-text. Verify the input transitions, actual output and a rejected import in src/engine/workflow.ts. Workflow v1 refuses an unadapted major. Custom views, binary outputs and engines need a reviewed integration following the [playbook](../maintenance/MAINTAINER_PLAYBOOK.md).

## SemVer review is part of every change

For a legacy ID edit catalog/legacy-versions.json. For a module edit version in its manifest. Respect unchanged versions, compatible fixes (patch), additional compatible behavior (minor) and incompatible contracts (major with migration). Start new stable IDs at 1.0.0. Evaluate every dependent tool when a shared processor, decoder, validation rule, dependency or resource estimate changes. R12 never changed the displayed 1.0.0. Its behavior has already been accounted for once by the first entry in catalog/reviews.json.

Examples for separate edits, after the corresponding source changes:

```sh
npm run versions:review -- --change fixture-width:new --reason "Count Unicode code points by line. The shared engine is unchanged."
npm run versions:review -- --change fixture-width:patch --reason "Correct surrogate pair counting without changing options or other readers."
npm run versions:review -- --unchanged --reason "Only the explanatory labels changed. Inputs, results and validation are identical."
npm run versions:check
```

Repeat --change for all affected IDs in one invocation. An unchanged justification covers the remaining tools. The script checks version transitions against ordered declarations, R11 IDs and categories, contracts, official definitions and source digests. It writes the reviewed lock and [inventory](../releases/TOOL_VERSIONS.md) only on explicit review. Check generated diffs. Code review must still assess semantic impact and untracked resources. Never accept arbitrary baseline rewrites to silence a failure. If updating an extension, increase its own version for changes to its packaged definition and assess the SDK and host separately. See [compatibility](../architecture/COMPATIBILITY.md).

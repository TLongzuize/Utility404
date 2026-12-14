# Maintenance rehearsal · 14 December 2026

Node 24.22.3. Run `npm run maintenance:test`. scripts/check-maintenance.mjs creates a temporary source subset without Git history, reuses the installed dependencies, exercises the production commands and discards only its own working directory. No demonstration IDs ship.

The 26 commands produced 17 expected successes and 9 expected refusals. A negative command must exit unsuccessfully. The positive counterpart exercises the same path with a corrected input. This is a scripted maintenance trial, not an evaluation of a particular model.

| Trial | What the session changed | Observed check |
| --- | --- | --- |
| Add a built-in | Dry-run, scaffold, two module files and one integration test | Duplicate ID, overwrite, unknown category and stale catalog rejected. Registry and sprite generation succeeded. |
| Fix an existing tool | Deliberate UTF-16 length error in the rehearsal | Test failed with the old count. Iteration over code points returned 1,3 for an emoji and Đức. |
| Translate | Add both names in the manifest | Vietnamese lookup resolved Độ dài dòng through the existing adapter. |
| Workflow | One workflow property in the same manifest | A real workflow v1 execution reached the new processor and returned the expected text. |
| Version review | New tool, comment-only change, official package edit | Unreviewed changes blocked. Explicit new and unchanged decisions passed. Identical-version extension change rejected, 1.0.1 accepted. |
| Create and package an extension | Definition and expected-output fixture | Duplicate creation refused. Validate, test, pack and read back through the SDK succeeded. |

## Source context

These are selected UTF-8 byte totals, not token counts or equal-sized tasks. The command log and file list are in logs/maintenance.log and logs/context.json in Utility404-v2.0.0-r2-evidence.zip. The sandbox has more supporting files than the suggested reading set because the compiler and registry need them.

- R11 comparison by inspection, 8 surfaces, 58,198 bytes. Grouped manifests, foundation processor, Vietnamese names, foundation test, release test, catalog verifier and two READMEs. A change to the count required manual edits to assertions and both guides. The older architecture also needed icon review. No historical human timing was available.
- EVOLUTION example, 7 reading files, 18,844 bytes. AGENTS, TOOL_DEVELOPMENT, engine/types, builtins/contracts, the word-frequency manifest and processor, and modules.test. Three primary hand-edited files for the rehearsal. Two explicit integration actions update the catalog and review versions. No manual central switch or bilingual list changes. Review the generated files before commit.
- Extension, 6 reading files, 13,948 bytes. AGENTS, PLUGIN_DEVELOPMENT, PACKAGE_FORMAT, sdk/index.ts and two examples. Two authored files and no host code edits.

A real tool still needs independent downloadable output checks, often in scripts/verify-catalog.mjs. Nonstandard file, engine and UI work requires more files and separate review. The Unicode trial shares a file with the translation and workflow assertions. It is not six independent developer studies. The remaining large pages, legacy message keys, shared metadata and full browser cost are maintenance risks.

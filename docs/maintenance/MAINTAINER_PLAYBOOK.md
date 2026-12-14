# Solo maintainer playbook

Start with AGENTS.md and the first status paragraph. Select one [backlog row](BACKLOG.md). Check the branch and diff, then read the file and test in the corresponding row below. Install Node 24 dependencies with `npm ci` if needed. Keep behavior changes separate from formatting. Record before and after evidence with a synthetic example. Never copy private files into issues.

| Task | Minimum reading and edit area | Acceptance and focused command |
| --- | --- | --- |
| Text tool | TOOL_DEVELOPMENT, src/builtins/word-frequency | Rehearse new ID and Unicode result with `npm run maintenance:test`. |
| Calculator | TOOL_DEVELOPMENT, loan-payment, engine/validation.ts | Check zero rate, non-finite values and independent formula. `npm run test:tool -- loan-payment`. |
| File reader | TOOL_DEVELOPMENT, docx-text, tests/fixtures | Verify real bytes, wrong format, XML errors and memory guard. `npm run test:tool -- docx-text`. |
| Declarative extension | PLUGIN_DEVELOPMENT, sdk/examples/forge404.clean-list.json | Use `npm run plugin:create -- --id example.lines`, hand-write a .test.json example, validate and test as in the guide. |
| Executable proposal | EXTENSION_SECURITY and sdk/index.ts | Unsupported. Reject code and privilege fields with `npm test -- tests/integration/sdk.test.ts`. No loader until isolation and offline controls can be verified. |
| Extension package | PACKAGE_FORMAT, scripts/plugin.mjs | Run `npm run plugin:pack`, then `npm run plugin:validate`. Check the actual file via the SDK guide. `npm run release:sdk` tests the unpacked kit. |
| Engine | ARCHITECTURE_EVOLUTION, src/engine/types.ts, packs.ts, memory.ts, src/ocr, scripts/build-offline.mjs | Register typed lazy loading, compatible version, budget, cancellation, licensed same-origin assets, integrity and offline checks. `npm run tool:validate` and `npm run test:e2e -- tests/e2e/ocr.spec.ts` after build for the OCR example. |
| Translation | src/app/locales.ts, matching module, tests/integration/sdk.test.ts | Use a stable ID, both languages and identical interpolation keys. `npm run tool:validate` and `npm test -- tests/integration/sdk.test.ts`. |
| Workflow adapter | WORKFLOWS, src/engine/workflow.ts, modules.test.ts | Declare compatible v1 options. Verify transitions and ordered batches with `npm test -- tests/integration/workflows.test.ts tests/integration/modules.test.ts`. |
| Improve a tool | TOOL_DEVELOPMENT, responsible manifest and engine | Define independent expected output, preserve the existing ID. `npm run test:tool -- word-frequency` is the text example. |
| Fix a bug | AUDIT_REMEDIATION, smallest failing test | Record a failing reproduction before editing. `npm test -- tests/integration/reliability.test.ts` for R12 cases. Check related consumers. |
| Dependency update | THIRD_PARTY_NOTICES, package-lock, lifecycle policy, build-licenses | Review exact license, runtime scripts, size and assets. Use `npm ci`, `npm install-scripts ls`, `npm audit` and verify a clean build. No global allow. |
| Deployment failure | SELF_HOSTING, vercel.json, service-worker.js | Verify the intended prefix and response headers locally. `npm run test:e2e -- tests/e2e/offline.spec.ts` after build. Check only authorized remote URLs. |
| Candidate | HANDOFF, RELEASE_READINESS, scripts/artifacts.mjs | Use an unused local tag and a clean separate checkout. Reopen every output. Verify source ID, SHA sums, smoke tests, SDK and migration. Never publish automatically. |

## Decisions before closing any task

Inspect every consumer of shared changes, including workflow and batch processing. Follow the [version rules](../development/TOOL_DEVELOPMENT.md) and inspect the lock diff. Every affected ID needs a reason. Use `npm run versions:check`. SDK, engine, package and app versions are distinct. Generated data never authorizes its own inclusion.

Record the ID, changed paths, commit, commands and exact passes, failures and skips. Include sample outputs, unmet conditions, evidence paths and one next command. Update status and handoff before context runs out. A focused test never replaces release gates.

## Short prompts

- Read AGENTS and the first status section, take one unblocked backlog item, reproduce it with synthetic input, change only its module and tests, review version impact and report evidence.
- Check my diff against the affected tool manifests and workflow v1, verify downloaded output and report the smallest reproducible discrepancy without publishing.
- Open HANDOFF, verify the local candidate and checksums, report only new findings and leave all remote actions pending.

## Recover a review build

Compare `git status -sb` and `git log -1 --oneline` with PROJECT_STATUS. For a failed change, save a local branch or patch first. Reproduce in a separate clean worktree at the product tag, e.g. `git worktree add --detach ../u404-check v2.0.0-r2`. Never reset a shared checkout. Restore missing history with the [bundle procedure](../../HANDOFF.md). A successful repository API read does not prove Git push access. On HTTP 403, check the owner, selected repository, app installation and connector authorization. Do not paste tokens. Recheck deployment triggers, remote history and permissions before any approved push.

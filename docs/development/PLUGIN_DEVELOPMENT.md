# Utility404 Plugin SDK 1.0.0

Use Node 24 in the source project or extract the SDK and change to its directory. The SDK commands only require Node. No account, package installation or key is required. See sdk/index.ts for type definitions and sdk/examples for the four shipped definitions. API and package details are in docs/development. Review the permission boundary in docs/security/EXTENSION_SECURITY.md.

## Build the examples

```sh
npm run plugin:validate
npm run plugin:test
npm run plugin:build
npm run plugin:pack
npm run plugin:validate -- release/extensions/forge404.clean-list-1.0.0.u404plugin
```

Build and pack both produce compact packages in release/extensions. They permit an identical rerun and reject a different package with the same destination. An alternative destination can be passed with `--out path`.

## Make one

1. Run `npm run plugin:create -- --id example.lines`. Use a unique lowercase namespace you control. The CLI refuses to replace an existing draft.
2. Edit drafts/example.lines.json. Replace the sample author and bilingual labels. Review the ordered steps. For the generated trim and nonempty pipeline, create drafts/example.lines.json.test.json with `{"input":" a\\n\\nb ","expected":"a\\nb"}`. Write your own expected values when the steps change.
3. Run the following checks in order.

```sh
npm run plugin:validate -- drafts/example.lines.json
npm run plugin:test -- drafts/example.lines.json
npm run plugin:pack -- drafts/example.lines.json
npm run plugin:validate -- release/extensions/example.lines-1.0.0.u404plugin
```

4. Open Extension Center on localhost or HTTPS. Load the package, review its digest, origin and operations, then approve. Run the same example. Verify disabling removes access. To update, increase the numeric version, rebuild, inspect and approve. Restoring the previous copy disables it until enabled again. Removing deletes both versions.
5. Test offline by installing the production shell first. On a second tab, disable the extension during a workflow handoff. Confirm that the result stays in the workflow and the extension control disappears.

Use the original MIT notices for the SDK. Give each new definition an appropriate license and keep its source available. There is no automated publishing step.

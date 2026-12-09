# Utility404 workflows

The workflow builder runs compatible tool steps from top to bottom on local input. Choose a preset or add steps, order them with the move buttons, and adjust each tool’s options. File steps receive the previous step’s actual File outputs. A single-file step runs once per input file when a batch reaches it. Multi-file steps receive the batch together. A failed or canceled step stops the workflow before its final output is published.

The version 1 JSON format contains a type, version, name and ordered steps.

```json
{
  "type": "utility404-workflow",
  "version": 1,
  "name": "Format JSON and export CSV",
  "steps": [
    { "tool": "json-formatter", "options": { "indent": "2" } },
    { "tool": "json-to-csv", "options": { "spreadsheet": "true" } }
  ]
}
```

Omitted options use the manifest defaults. Values are strings so they retain the same semantics as interactive settings. Files and input text are supplied at run time. Saved and exported definitions contain step settings, including any text you enter into a setting such as watermark text. Manage saved definitions in the builder.

To add a supported step, register its manifest, document compatible input and output formats, and add it to the allowlist in `src/engine/workflow.ts`. A workflow step must return the expected files or text. Test format transitions, actual batch output, errors and cancellation before exposing it. Import validation accepts only registered IDs and typed options. The format offers no script or command execution.

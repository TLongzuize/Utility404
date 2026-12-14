# Utility404 workflows

The workflow builder runs compatible tool steps from top to bottom on local input. Choose a preset with the input and output you need, or add steps and order them with the move buttons. Presets describe the expected files or text, output format and ordered tools. Several include synthetic sample inputs you can run immediately. File steps receive the previous step’s actual File outputs. A single-file step runs once per input file when a batch reaches it. Multi-file steps receive the batch together. The Builder identifies incompatible formats and known file-count mismatches before Run. It verifies dynamic counts after each output is available. A failed or canceled step stops the workflow without exporting a partial final result.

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

## EVOLUTION

Search the step list or duplicate a draft or a step before experimenting. Try **Read scans and count words**. The file-to-text contract changes the next input to text. OCR requires its language resources. A second example is Rotate & Flip Image with 90° counterclockwise and PNG, then Image to Text for a clockwise scan. A separate, explicitly approved action may send only the finished text to one enabled extension. JSON cannot store that approval. Disabling or removing the extension leaves the original result intact.

Only built-in major 1 steps are accepted by this adapter. Tool versions are [independent](docs/releases/TOOL_VERSIONS.md). Saved definitions synchronize via storage events while active drafts remain separate. Export workflow JSON to move it between origins. Intermediate files are temporary. On failure correct the step and rerun from the input.

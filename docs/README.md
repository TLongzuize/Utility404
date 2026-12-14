# Utility404 contributor map

Start with [status](../PROJECT_STATUS.md) and [the next task](maintenance/BACKLOG.md). Use one row, then run the focused test before reading further.

| Goal | Read | Main code |
| --- | --- | --- |
| Build a trusted tool | [Tool kit](development/TOOL_DEVELOPMENT.md) | src/builtins, src/engine/types.ts |
| Install a text pipeline | [Plugin kit](development/PLUGIN_DEVELOPMENT.md), [API](development/PLUGIN_API.md), [package format](development/PACKAGE_FORMAT.md) | sdk, src/extensions |
| Assess permissions | [Threat model](security/EXTENSION_SECURITY.md) | sdk/index.ts, store.ts, run.ts |
| Change data or cache contracts | [Compatibility](architecture/COMPATIBILITY.md), [evolution](architecture/ARCHITECTURE_EVOLUTION.md) | src/engine, scripts/service-worker.js |
| Fix an issue | [Recipes](maintenance/MAINTAINER_PLAYBOOK.md), [session costs](maintenance/MAINTAINER_EFFICIENCY.md) | start from a test |
| Evaluate release | [r2 evidence](releases/V2_R2_VERIFIED.md), [r1 historical checks](releases/V2_VERIFIED.md), [Gates](../RELEASE_READINESS.md), [audit](../AUDIT_REMEDIATION.md), [v1.1.0 comparison](releases/R11_VS_V1.1.0.md), [release draft](releases/EVOLUTION.md) | scripts/artifacts.mjs |
| Check history | [v1.1.0-r1](releases/EVOLUTION_VERIFIED.md), [R12](releases/R12_REVIEW.md), [past status](archive/PROJECT_STATUS.md), [prior audit](archive/AUDIT_REMEDIATION.md), [prior handoff](archive/HANDOFF.md) | historical IDs use different meanings |

See the [full per-tool version inventory](releases/TOOL_VERSIONS.md) for individual changes.

The three public links in the READMEs point to the previously published service. The review build is local.

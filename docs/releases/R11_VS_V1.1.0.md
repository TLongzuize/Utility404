# R11 compared with EVOLUTION

| Capability | v1.0.0-r11 | v1.1.0-r1 |
| --- | --- | --- |
| Built-ins | 121 original IDs, all 1.0.0 | 130. Retain 102, patch 12, minor 7, add 9 at 1.0.0 |
| Official extensions | 0 | 4 local text pipelines, separate from the catalog |
| Offline | PDF and all engines | PDF, OCR English, OCR Vietnamese, all engines and local extensions |
| DOCX and scans | No module | Body text and local recognition with optional models |
| Assembly | Reject linked or tagged documents | Strict default, portable copies with consent and restrictions |
| Large merge without deviceMemory | Refused on three desktop engines | All three delivered 31,458,417 bytes. Both input image stream digests and page order matched |
| CSV and ZIP | Narrow delimiter and filename rules | Delimiter detection and choice, filename portability, collision reporting and optional Mac metadata filtering |
| Tests previously retained vs new | 109 Vitest, 248 Playwright, 121 offline cases | 134 Vitest, 292 Playwright including upgrade from R11, 130 offline cases and 133 downloads |
| Maintenance | Grouped registrations and manual counts | Module discovery, validation, reviewed versions, SDK and a 26-command rehearsal |

[Tool by tool](TOOL_VERSIONS.md) · [Measured developer context](../maintenance/MAINTAINER_EFFICIENCY.md) · [Audit](../../AUDIT_REMEDIATION.md)

## Processing and startup

The comparison uses the packed R11 Web/PWA and the candidate production build. Chromium 159.0.8154.6 headless on Linux, Node 24.22.3, two CPU quota, 8 GiB cgroup. Cold is a new context without a service worker. Warm is the same context with a populated HTTP cache. Constrained emulation applies 4× CPU throttling, 40 ms latency and 750,000 download bytes/s. No physical phone measurement.

The entry script grew from 317,941 to 335,551 bytes, gzip 99,708 to 105,229 bytes. CSS gzip grew from 10,006 to 10,203 bytes. Cold transferred bytes increased from 498,461 to 523,245. Engine WASM and models are separate. The increased payload is a cost of this candidate. Median measurements in ms use three samples per profile per run. The bench and compare rows are preliminary runs before the video fix. A timing diagnostic overlapped part of the second trial. The final post/bench rows were run back-to-back after the last browser suite, using the fixed production build. Use that last pair for decisions.

| Run and build | Profile | Cold heading | Warm heading | Six resizes | 5 MP resize | PDF first | PDF repeat | PDF first frame gap | PDF main JS peak MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bench r11 | local desktop | 125.9 | 67 | 141.5 | 227.8 | 234.7 | 229.8 | 16.7 | 8.05 |
| bench r11 | constrained mobile emulation | 1031.3 | 251.2 | 448.1 | 312.8 | 1936.8 | 410.2 | 16.8 | 8.29 |
| bench evo | local desktop | 174.7 | 77.4 | 255.1 | 245.3 | 357.4 | 337.2 | 16.8 | 9.45 |
| bench evo | constrained mobile emulation | 1165.9 | 523.2 | 458.8 | 338.8 | 2134.6 | 431.9 | 150 | 8.06 |
| compare r11 | local desktop | 134.6 | 76.4 | 144.2 | 237.1 | 342 | 335.1 | 16.7 | 8.02 |
| compare r11 | constrained mobile emulation | 1138.7 | 338.9 | 442.1 | 382 | 1978.8 | 421.7 | 33.4 | 8.18 |
| compare evo | local desktop | 223.7 | 98.5 | 285.4 | 236.8 | 347.8 | 338.7 | 16.8 | 9.41 |
| compare evo | constrained mobile emulation | 1211.7 | 293.4 | 523.9 | 343.3 | 2009.4 | 425.8 | 66.6 | 8.13 |
| post/bench r11 | local desktop | 160.4 | 79.1 | 271.1 | 233 | 337.4 | 345.9 | 16.8 | 8.13 |
| post/bench r11 | constrained mobile emulation | 1392.3 | 282.1 | 664.5 | 328.6 | 1972.5 | 440 | 150 | 8.27 |
| post/bench evo | local desktop | 167.5 | 81.5 | 250.4 | 240.2 | 335.1 | 345.2 | 16.7 | 9.42 |
| post/bench evo | constrained mobile emulation | 1259.4 | 277.2 | 519.4 | 335.3 | 1963.4 | 427.1 | 83.3 | 9.63 |

Three observations are insufficient to claim a reliable speedup. Compare the runs and per-attempt values before choosing a target. Browser process PSS and worker samples are available in the JSON evidence. Sampling can miss short-lived workers, and main heap excludes native buffers.

## Catalog scaling

Development-only clones of real metadata, isolated from the production catalog. Map initialization includes required-field and duplicate checks. The benchmark exercises the actual search and filter code, then measures layout and focus with plain links. Numbers are ms, medians except first query. Zero is below measurement granularity. Manifest bytes are serialized synthetic input, not a built bundle.

| Profile | Rows | Init | First search | Search | Filter | Link layout | Focus | Manifest bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| desktop | 121 | 0 | 6.6 | 0.2 | 0 | 2.5 | 0.1 | 108705 |
| desktop | 300 | 0 | 3.3 | 0.4 | 0 | 6.1 | 0.1 | 272334 |
| desktop | 500 | 0 | 3.6 | 0.3 | 0 | 10.2 | 0.1 | 447283 |
| desktop | 1000 | 0.1 | 8.7 | 0.8 | 0 | 18.1 | 0.1 | 895144 |
| mobile-emulation | 121 | 0 | 12.7 | 0.8 | 0 | 3.6 | 0.1 | 108705 |
| mobile-emulation | 300 | 0 | 9.4 | 1.3 | 0 | 10.1 | 0.1 | 272334 |
| mobile-emulation | 500 | 0 | 22.8 | 1.5 | 0 | 18.5 | 0.1 | 447283 |
| mobile-emulation | 1000 | 0.1 | 29.1 | 2.8 | 0 | 28.4 | 0.1 | 895144 |

Warm query cost at 1,000 entries was 0.8 ms on desktop and 2.8 ms under throttling. Rendering 1,000 links took 28.4 ms under throttling in the final run and 90.5 ms in an earlier run. Use real card traces and keyboard tests before implementing virtualization. Heap readings were too coarse to isolate catalog storage. No inference about 1,000 working processors or real touch responsiveness.

## OCR quality

Two synthetic single-line fixtures, three engines and five treatments give 30 observations. CER and WER use normalized Levenshtein distance with the reference length as denominator. Insertions can produce rates above 100%. The words are whitespace-separated. These are fixture results only.

| Print | Clean, selected language | Clean, bilingual | Reduced to 1/6 | Sideways 90° | Workflow rotates back before OCR |
| --- | --- | --- | --- | --- | --- |
| English CER / WER | 0 / 0 | 0 / 0 | 2.3–27.9% / 11.1–77.8% | 176.7% / 355.6% | 0 / 0 |
| Vietnamese CER / WER | 0 / 0 | 0 / 0 | 5.9–11.8% / 25% | 205.9% / 312.5% | 0 / 0 |

The first extended harness changed routes during setup and timed out once waiting for a workflow file input on WebKit. A separate rapid-navigation probe reached the expected screen 14/14 times. Cause unconfirmed. The quality harness now loads the intended initial route and exercises actual workflow JSON import with correction, followed by OCR. Raw recognized text in close/ocr.json is synthetic. Poor sideways recognition is a measured limitation. The app does not auto-deskew or offer searchable PDF output.

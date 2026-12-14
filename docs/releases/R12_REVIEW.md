# Reliability candidate v1.0.0-r12

R11 baseline d3fb0b1. No publication. The new Vitest corpus reproduced nine failing cases on the baseline, including all five assembly tools. After remediation 10/10 cases passed. The new Playwright corpus passed 12/12 on Chromium desktop, Pixel 7 emulation, Firefox and WebKit. It checks visible ink and reopening a Vietnamese form, EXIF inspection, metadata removal, orientation, pixel colors, geometry and unchanged JPEG bytes. See tests/fixtures/README.md for provenance. Browser-level trials use Playwright engines on Linux, not physical Safari.

## Limits and consent

- Default assembly remains strict. The opt-in path supports ordinary HTTP(S) link annotations and copies pages without the old structure tree and outlines. It rejects complex catalogs, internal destinations, scripts in place of URI actions, other annotations and forms. Keep the original. This is not a PDF sanitizer. Real Office exports and assistive technology are unverified.
- Fill PDF Form embeds the same local Liberation Sans used for watermarks. No flatten operation. Unsupported glyphs are rejected.
- Image to PDF uses a direct JPEG stream for simple baseline images without custom metadata, including a pinned Chromium sRGB segment. Other images retain the raster path. Decoding validates even eligible JPEGs.
- The fallback stays 256 MiB. A 30 MiB PDF with an uncompressed synthetic stream was rejected on all three desktop engines with deviceMemory hidden. All three read metadata after the patch. Separate estimates cover sequential assembly, reading, rewriting, page rendering and retained outputs. Object counts are checked after parsing. Compressed inputs and native allocations can exceed estimates.
- CSV detection uses only the header. Select a delimiter explicitly for ambiguous columns. ZIP filtering requires opt-in and checks names plus magic bytes after size, path, type and CRC checks. Output is flat. A name report indicates changes or skipped entries.
- Check Vercel and self-hosting headers at the final destination. No public R12 host was used. Browser tests do not establish safety for arbitrary untrusted documents.

## 2026-12-13 local verification
Node 24.22.3. Clean npm ci, lint, typecheck, test (119 passed), build, npm audit (0) and replay of the complete Playwright matrix from R11 (264 passed, 0 failed, 0 skipped). The first matrix run was interrupted by the compute environment. Independent offline Chromium catalog passed 121/121 with 124 downloads after scoping the numeric input selector to exclude the new opt-in checkbox. Command logs accompany the review in release/evo/r12. No production deployment.

## 2026-12-14 independent replay

Local tag v1.0.0-r12 points to 5931e0c5dce074def47f079a88ce27e273e99c09 on the independent reliability branch. The five original ZIPs matched SHA256SUMS. Re-ran the R12 verifier in its own checkout. It verified five packages and two installed sites, including response headers and offline operation. No rebuild or tag movement. Using scripts/stress-pdf.mjs from EVOLUTION, both ordered image streams and page widths in a 31,458,417-byte merge were verified in Chromium, Firefox and WebKit without a memory hint. The identical inputs had been refused on R11. These results supplement the earlier metadata test.

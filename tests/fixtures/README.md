The tiny test videos and audio are synthetic and may be redistributed under MIT. They use the FFmpeg `testsrc2=duration=1:size=64x48:rate=8` video and `sine=frequency=440:duration=0.5` audio sources. The binaries are test fixtures only.

`audit-red-blue.webm` is the synthetic audit fixture (VP9, 10 fps, 64 × 48 pixels, two seconds). The first second is red and the second is blue. The audit identifies its fixtures as synthetic. `audit-red-blue.mp4` is a local H.264 Baseline transcode of the same fixture. Only the media files are used in tests.

`red-blue-1fps.webm` is the original synthetic R2 reaudit fixture (VP9, 64 × 48, two seconds). R4 restores the exact bytes from the audit bundle, SHA-256 `c8a0b8089ded0fc6b33b2e09e9c49f9f37cef1046422c21fd70b7a79241b01e9`. The red frame starts at 0 and the blue frame starts at 1 s. `red-blue-vfr.mp4` is a synthetic H.264 Baseline transcode of four frames from `audit-red-blue.webm`, with timestamps at 0, 0.2, 1 and 1.9 s and explicit sample durations in the MP4 track.

`audit-red-alpha.png`, `audit-green.webp` and `audit-tone.wav` are synthetic assets from the audit bundle. The workflow tests check ZIP entries, format signatures, PCM geometry and audio peak.

The audit PDF fixtures use synthetic content. `audit-pages.pdf` and
`audit-other.pdf` exercise ordinary page assembly. `audit-linked.pdf`
contains a link annotation to trigger the structure guard. `audit-with-xmp.pdf`
contains a distinct XMP stream for preservation checks. Keep the original
cross-reference bytes intact.

`audit-5mp.png` is the synthetic raster from the supplied audit. The benchmark
records its dimensions and input size directly from the PNG.

## EVOLUTION synthetic corpus

The project produced chromium-tagged.pdf using Chromium 159 print-to-PDF with tagged and outline enabled on a two-page heading, example.org link and paragraph. oriented.jpg is a 90 × 45 red-left, blue-right Pillow image with EXIF orientation 6 and the synthetic artist U404 Synthetic. Both are contributed under the project MIT license. The reliability and corpus suites generate their own forms, CSV, ZIP and mixed-geometry documents. No private documents are used.
plain.jpg is the same synthetic raster saved without EXIF by Pillow.

EVOLUTION uses synthetic MIT fixtures. ocr-eng.png and ocr-vie.png are single lines of general English prose and a fictional Vietnamese example rendered with Liberation Sans. They contain no user data. paragraph.docx is a minimal manually generated OOXML ZIP with two paragraphs and an escaped ampersand. It tests extraction, not Office compatibility. Expected text is in tests/integration/modules.test.ts and tests/e2e/ocr.spec.ts. PDF scans are generated from these pixels. Large PDF stress samples are generated in memory.

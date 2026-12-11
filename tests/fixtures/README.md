The tiny test videos and audio are synthetic and may be redistributed under MIT. They use the FFmpeg `testsrc2=duration=1:size=64x48:rate=8` video and `sine=frequency=440:duration=0.5` audio sources. The binaries are test fixtures only.

`audit-red-blue.webm` is the synthetic audit fixture (VP9, 10 fps, 64 × 48 pixels, two seconds). The first second is red and the second is blue. The audit identifies its fixtures as synthetic. `audit-red-blue.mp4` is a local H.264 Baseline transcode of the same fixture. Only the media files are used in tests.

`red-blue-1fps.webm` is a locally generated R2 regression fixture (VP9, 64 × 48, two seconds). Two FFmpeg color frames at 0 and 1 s provide red and blue. `red-blue-vfr.mp4` is a synthetic H.264 Baseline transcode of four frames from `audit-red-blue.webm`, with timestamps at 0, 0.2, 1 and 1.9 s and explicit sample durations in the MP4 track.

`audit-red-alpha.png`, `audit-green.webp` and `audit-tone.wav` are synthetic assets from the audit bundle. The workflow tests check ZIP entries, format signatures, PCM geometry and audio peak.

The audit PDF fixtures use synthetic content. `audit-pages.pdf` and
`audit-other.pdf` exercise ordinary page assembly. `audit-linked.pdf`
contains a link annotation to trigger the structure guard. `audit-with-xmp.pdf`
contains a distinct XMP stream for preservation checks. Keep the original
cross-reference bytes intact.

`audit-5mp.png` is the synthetic raster from the supplied audit. The benchmark
records its dimensions and input size directly from the PNG.

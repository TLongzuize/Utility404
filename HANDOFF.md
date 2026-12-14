# Maintainer handoff

## Phục hồi ngày 14/12/2026
Đây là checkpoint lưu tiến độ. Bản trước khi gián đoạn là 3a63451, nhánh evolution/platform. Dùng Node 24. Các tệp đính kèm riêng, node_modules và release không thuộc mã nguồn.
1. Kiểm `sha256sum -c SHA256SUMS` cạnh history.bundle. Dùng `git clone -b evolution/platform history.bundle utility404` vào thư mục mới, rồi `cd utility404`, `git fsck --full` và đối chiếu `git rev-parse HEAD` với COMMIT. Nếu chỉ có source.zip, giải nén, vào Utility404 và xem commit bằng `unzip -z ../source.zip`.
2. Giữ v1.0.0-r11 d3fb0b1 và v1.0.0-r12 5931e0c. Tag v1.1.0 cũ thuộc lịch sử khác. Không ghi đè. Không dùng tag cũ để đóng gói. Không tự đẩy nhánh mới, tag, deploy hoặc phát hành.
3. Kiểm lại `npm ci`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, `npm run catalog:verify`. Cài trình duyệt qua `npx playwright install --with-deps chromium firefox webkit` nếu thiếu. Đặt UTILITY404_UPGRADE_FROM trỏ tới thư mục Web/PWA đã giải nén của R11 rồi R12. Chạy `npm run test:e2e -- -g 'Packed PWA upgrade'` cho từng bản. Log cũ dở dang không xác nhận ma trận đạt.
4. Đối chiếu phiên bản công cụ trong src/tools/manifests.ts và src/builtins/contracts.ts với R11 và R12. Bỏ liên kết tự động phiên bản ứng dụng. Kiểm lại `node scripts/check-maintenance.mjs`, SDK và gói độc lập. Hoàn thiện tài liệu trước khi đóng gói. Nhánh GitHub chỉ được phép nhận checkpoint phục hồi này.

## EVOLUTION · Đang phát triển
Xem PROJECT_STATUS.md trước. Dùng Node 24, npm ci, npm run build, npm run test:e2e. Chạy npm run tool:validate và npm run plugin:test khi sửa hợp đồng. Bản ghi R11 trở về trước nằm bên dưới. Không dùng tag v1.1.0 có từ lịch sử cũ để đóng gói nhánh này.

## R12 reliability

Dùng Node 24. `npm test -- tests/integration/reliability.test.ts`, `npm run build`, `npm run test:e2e -- tests/e2e/corpus.spec.ts`. Hướng dẫn Cloud cho WebKit bên dưới. Kiểm nâng cấp với UTILITY404_UPGRADE_FROM trỏ tới Web/PWA R11 đã giải nén. Đóng gói từ bản sao sạch bằng `npm run release:packages -- v1.0.0-r12`. Giữ R11 nguyên trạng.

## v1.0.0-r11

Dùng Node.js 24.x. ExifReader dùng bản dựng sẵn, không cần postinstall tùy biến. Khi cập nhật thư viện, kiểm tra lại bằng `npm install-scripts ls`. Trong vercel.json, hai lệnh chỉ gỡ biến NPM_CONFIG_CACHE_DIR và npm_config_cache_dir cho tiến trình npm. Giữ NPM_CONFIG_CACHE nếu cần đặt thư mục cache. Nếu còn cảnh báo trước lệnh cài đặt, kiểm tra biến môi trường trong dự án Vercel và nhật ký của nền tảng.

R10 và R11 có cùng service worker. Đối chiếu `sw.js` và tài nguyên tĩnh với Web/PWA R10. Dùng Web/PWA R8 cho ca nâng cấp có thay đổi service worker.

Dùng tag `v1.0.0-r11` để tái tạo gói phát hành bằng `npm run release:packages -- v1.0.0-r11` trong bản sao sạch. Đầu ra ở `release/v1.0.0-r11/`. Mã ứng dụng giữ nguyên từ R9. Đối chiếu commit trong RELEASE.json. Tag `v1.0.0` thuộc lần dựng cũ. Các hướng dẫn R9 bên dưới dùng để kiểm lại lịch sử.


Đọc mục “Bắt đầu từ đây” trong [PROJECT_STATUS.md](PROJECT_STATUS.md). Dừng sau phần phù hợp với việc đang làm. Các mục lịch sử bên dưới chỉ cần khi truy lỗi phiên bản cũ.

## 1. Nhận diện sản phẩm

- Bản đang kiểm trên nhánh `fix/r9-png-quality` là `v1.0.0-r9`. Dùng `git rev-parse 'v1.0.0-r9^{commit}'` để xác định commit. Tag R8 vẫn trỏ tới `12148cccf4c9afbd85af65947a32fde7993e938c`. Tag `v1.0.0` là bản cũ.
- ZIP nguồn R9 đã có tài liệu bàn giao. Chạy `unzip -z utility404-source-v1.0.0.zip` rồi so commit với `RELEASE.json`, kiểm tag và SHA-256 theo `SHA256SUMS` đi kèm R9. Tên tệp và phiên bản hiển thị giống nhau qua các bản. Nếu thiếu dữ liệu đối chiếu, ghi PENDING về nguồn gốc.
- Vào thư mục có `package.json`. Nếu chỉ nhận ZIP nguồn hoặc clone Git, cần lấy riêng các gói trong `release/`.

## 2. Chạy nhanh và tìm tệp

Dùng Node 24 và npm theo lockfile. Chạy `npm ci` một lần hoặc khi lockfile đổi. Chạy `npm run dev -- --host 127.0.0.1` và mở địa chỉ được in ra. Thử `#/tool/json-formatter` với `{"ok":true}`. Để kiểm PWA, dùng `npm run build` rồi `npm run preview -- --host 127.0.0.1` qua localhost. Dừng preview trước khi chạy Playwright để giải phóng cổng 4173.

| Cần tìm | Bắt đầu ở |
| --- | --- |
| Điều hướng, cài đặt, giao diện công cụ và tiếng Việt | `src/app/`, `src/components/`, `src/styles/`, `public/assets/` |
| Danh mục và logic xử lý | `src/tools/registry.ts`, manifest và processor cùng nhóm trong `src/tools/`, kiểu trong `src/engine/types.ts` |
| Worker, kiểm đầu vào, file, workflow | `src/engine/runner.ts`, `validation.ts`, `workspace-db.ts`, `workflow-storage.ts` |
| PWA và phân phối | `src/app/OfflineProvider.tsx`, `scripts/build-offline.mjs`, `scripts/service-worker.js`, `scripts/artifacts.mjs`, `.github/workflows/` |
| Test và đầu vào mẫu | `tests/unit/`, `tests/integration/`, `tests/e2e/`, `tests/fixtures/` |

Chỉ sửa logic thì bắt đầu bằng một tệp, ví dụ `npm test -- tests/integration/registry.test.ts`. Kiểm cả số lượng bằng `npm test -- tests/integration/release.test.ts`. Để chạy E2E, cài trình duyệt cần dùng bằng `npx playwright install chromium` hoặc thay bằng `firefox`, `webkit`. Chạy `npm run build` sau khi mã thay đổi. Playwright tự phục vụ `dist/`.

## 3. Bốn ca dễ tái lỗi

| Ca và tệp | Lệnh ngắn | Phải kiểm |
| --- | --- | --- |
| WebKit, `src/tools/video.ts` | `npm run test:e2e -- --project=webkit -g red-blue-vfr` | Đọc PNG tải xuống từ `tests/fixtures/red-blue-vfr.mp4`. 0,75 và 0,999 giây đỏ, 1 giây xanh. Kiểm cả hai bảng ảnh. Khi nghi lỗi ngẫu nhiên thêm `--repeat-each=20 --workers=1`. |
| CSV, `src/tools/developer.ts` | `npm run test:e2e -- --project=chromium -g R2-03` | Đối chiếu byte tải từ công cụ và workflow, gồm `1e-400`, `9007199254740993`, `-12.3400`, số thập phân dài, dấu nháy và dòng mới. |
| Đa tab, `src/engine/workflow-storage.ts` | `npm run test:e2e -- --project=chromium -g R2-02` | Tab B xóa, tab A giữ nháp rồi lưu mới. Sau reload mục cũ vẫn mất. Hai tab lưu liên tiếp giữ đủ hai mục. |
| Nâng cấp, `tests/e2e/offline.spec.ts` | Lệnh bên dưới | Chạy đủ 4 cấu hình. Workflow cũ chạy offline, tệp tải khớp byte, cache cũ mất, cài lại gói PDF rồi ngắt mạng vẫn render được. |

Cần hai ZIP Web/PWA gốc và SHA256SUMS tương ứng đặt đúng thư mục. Dùng cùng một terminal, Bash và hai thư mục mới.

```sh
old=release/v1.0.0-r8
new=release/v1.0.0-r9
tmp=$(mktemp -d)
for dir in "$old" "$new"; do
  (cd "$dir" && grep 'utility404-web-pwa-' SHA256SUMS | sha256sum -c -) || exit 1
done
unzip -q "$old/utility404-web-pwa-v1.0.0.zip" -d "$tmp/r8"
unzip -q "$new/utility404-web-pwa-v1.0.0.zip" -d "$tmp/r9"
export UTILITY404_UPGRADE_FROM="$tmp/r8" UTILITY404_UPGRADE_TO="$tmp/r9"
npm run test:e2e -- tests/e2e/offline.spec.ts -g 'Packed PWA upgrade'
```

Thiếu ZIP gốc thì ghi PENDING cho ca nâng cấp thật. Thiếu biến FROM thì Playwright không đăng ký ca này. Khi kiểm một bản sửa mới với `dist/`, chạy `unset UTILITY404_UPGRADE_TO` và đặt FROM về bản trước. Khi xong chạy `unset UTILITY404_UPGRADE_FROM UTILITY404_UPGRADE_TO`.

## 4. Đóng gói và quyền phát hành

Kiểm bộ có sẵn trên một bản sao. Verifier cần Chromium và ghi `VERIFICATION.json` ở thư mục đích. Có thể làm khi không có Git.

```sh
verify=$(mktemp -d)
cp release/v1.0.0-r9/{*.zip,SHA256SUMS,RELEASE.json} "$verify/"
(cd "$verify" && sha256sum -c SHA256SUMS) && node scripts/verify-artifacts.mjs "$verify"
```

Đóng gói từ checkout Git sạch có đầy đủ lịch sử, Node, npm, zip, unzip và Chromium. Lệnh cho R9 là `npm run release:packages -- v1.0.0-r9`. Chạy ở thư mục riêng để giữ nguyên gói gốc. Bản mới cần qua đủ gate ở mục Verification và dùng tag mới. Chờ chủ dự án chốt tên và duyệt trước khi công khai.

## 5. Kiểm nhanh lỗi PNG của R9

Sau khi build, chạy `npm run test:e2e -- --project=chromium -g 'PNG hides'`. Kiểm quy trình lưu và nhập bằng `npm test -- tests/integration/workflows.test.ts`. Manifest ảnh khai báo `hiddenWhen` dùng chung trong `FieldControl`. Giữ chất lượng hợp lệ khi đổi lại JPEG hoặc WebP. `editStepOption` chỉ loại giá trị nháp không hợp lệ khi ẩn. Không nới kiểm tra tệp JSON nhập. `src/tools/image.ts` bỏ qua chất lượng khi mã hóa PNG.

## Historical R8 stable candidate

R8 builds on R7 at `996cb40ee35cfdb44f6c2d9283503d74ca870121`. The browser may expose a service worker getter that throws. Preserve the guarded access in `src/app/OfflineProvider.tsx`, the retry path and the registration deadline. Keep service worker cache names scoped to the build and project path. Consume each shell response as it arrives to avoid exhausting HTTP/1.1 connections. Test interruption, retry and stale messages in `tests/e2e/offline.spec.ts`.

For R8 → R9, extract the R8 Web/PWA ZIP and set `UTILITY404_UPGRADE_FROM` to its directory before the full browser run so that the upgrade test runs. After the production build, use the following additional checks from the repository root.

```sh
for profile in chromium mobile firefox webkit
do
  node scripts/verify-catalog.mjs "release/catalog-$profile.json" dist "$profile" || exit 1
done
node scripts/verify-catalog.mjs release/catalog-offline.json dist chromium --offline
node scripts/audit-layout.mjs release/layout
node scripts/review-layout.mjs release/layout-plus
```

The catalog run uses synthetic files and built-in samples, monitors browser HTTP requests and checks downloads. The offline run installs all engines and reloads after disconnecting the browser context. Keep the generated evidence under `release/stable-review/` separate from the source archive. The next release step is verification on physical devices and an approved HTTPS project path. Wait for explicit owner approval before publishing or deploying.

## Historical R7 offline review

Base commit `40a9b20cc3bb3d82348b85b7131a1cc523238c4a` is the R6 review. Inspect `scripts/build-offline.mjs` and `scripts/service-worker.js` when changing entry chunks. Check the selection of self-contained tools in `src/app/ToolPage.tsx` before adding dynamic imports. Keep the previous `#/privacy?section=offline` link working alongside `#/settings?section=offline`.

Only for R6-to-R7 replay, use an extracted R6 Web/PWA ZIP for `UTILITY404_UPGRADE_FROM`. Run the full lane below with this variable set. Use `npm run test:e2e -- tests/e2e/offline.spec.ts tests/e2e/studio.spec.ts` for focused checks. Review evidence lives under `release/offline-review/`. Verify the public path and mobile browser storage retention on physical devices after obtaining approval.

## Studio icons

The R6 review extends R5 (`6616dac87c96a1f96c92034dd6958d3646b67901`). Keep one tool symbol per manifest ID. Use `ToolIcon` for tools and `Sprite` for navigation and categories. Small action icons inherit the control color in `src/app/icons.tsx`. Keep visible labels or accessible names on the parent controls. To regenerate the asset and verify that it matches a clean checkout, run

```sh
node scripts/studio-icons.mjs
git diff --exit-code -- public/assets/sprites.svg
npm test -- tests/integration/release.test.ts
npm run build
npm run test:e2e -- tests/e2e/studio.spec.ts
```

Edit the category artwork in `scripts/studio-categories.svg` and the tool and navigation marks in the generator. R6 review evidence lives in `release/icon-review/`. After packaging, use the two-directory replay below.

## Studio handoff

Review [design decisions and measured results](docs/archive/DESIGN_REVIEW.md) before changing the visual system. The shell, discovery and interaction styles are under `src/styles`. The two landscape PNGs and original SVG sprites live in `public/assets`. The optional art generator in `scripts/studio-landscape.mjs` requires ImageMagick. It is outside the build. Tool names are in `src/app/vi-names.ts` for bilingual lookup. The larger translation tables load on demand. Do not change retained workflow keys, saved file stores or the allowlist in the service worker to fix a visual issue.

The original R5 review evidence lives outside Git under `release/studio-review/`. Regenerate after a production build with the following commands, substituting the path to an extracted R4 Web/PWA package.

```sh
node scripts/review-capture.mjs release/studio-review/before /path/to/r4
node scripts/review-capture.mjs release/studio-review/after
node scripts/audit-layout.mjs release/studio-review/layout
node scripts/review-layout.mjs
node scripts/review-performance.mjs /path/to/r4
```

Next, verify with real devices and assistive technology, then repeat the packed upgrade on an approved HTTPS origin. Obtain explicit owner approval before publishing or deploying. See the latest results in [project status](PROJECT_STATUS.md).

## Verification

Run a focused lane while editing. Run the full lane at a checkpoint.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
npm audit
```

The Playwright suite serves the production build. For a quick browser replay after building, use `npm run test:e2e -- --project=chromium tests/e2e/stabilization.spec.ts` or substitute a relevant suite below. Vitest accepts a specific path after `npm test --`. The Cloud test environment has supplementary WebKit libraries in the Playwright cache and runs with `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`. A clean host should install the Playwright system dependencies and allow normal validation.

| Area | Manifests and processors | Representative verification |
| --- | --- | --- |
| Text and foundation developer tools | `tools/manifests.ts` and `tools/foundation.ts` under `src/` | `tests/unit/foundation.test.ts`, `tests/e2e/foundation.spec.ts` |
| Structured data, code, calculators and design | `src/tools/extra-manifests.ts`, `extras.ts`, `developer.ts`, `calculators.ts`, `design.ts` | `tests/integration/extras.test.ts`, `tests/e2e/extras.spec.ts` |
| JPEG, PNG and static WebP | `src/tools/image-manifests.ts`, `image.ts`, `src/engine/raster.ts` | `tests/e2e/image.spec.ts`, `discovery.spec.ts`, `stabilization.spec.ts` |
| PDF, searchable text and page render | `src/tools/pdf-manifests.ts`, `pdf.ts`, `pdf-render.ts` | `tests/integration/pdf.test.ts`, `tests/e2e/pdf.spec.ts`, `stabilization.spec.ts`, `offline.spec.ts` |
| PCM WAV and native decoding | `src/tools/media-manifests.ts`, `audio.ts`, `src/engine/native-audio.ts` | `tests/integration/audio.test.ts`, `tests/e2e/media.spec.ts` |
| Video properties, PNG frames and contact sheets | `src/tools/media-manifests.ts`, `video.ts` | `tests/e2e/media.spec.ts` with timestamp-aware WebM and available H.264 MP4 |
| Files, ZIP and privacy tools | `src/tools/file-manifests.ts`, `files.ts`, `archives.ts`, `file-security.ts`, `src/engine/crypto.ts` | `tests/integration/files.test.ts`, `archive.test.ts`, `tests/e2e/vault.spec.ts` |
| Workspace, workflow JSON v1 and manifests | `src/engine/workspace.ts`, `workspace-db.ts`, `workflow.ts`, `src/tools/registry.ts` | `tests/integration/registry.test.ts`, `workflows.test.ts`, `tests/e2e/workflows.spec.ts`, `workspace.spec.ts` |
| Shell, offline resources and package provenance | `scripts/build-offline.mjs`, `service-worker.js`, `artifacts.mjs`, `verify-artifacts.mjs` | `tests/integration/release.test.ts`, `tests/e2e/offline.spec.ts`, packed root and prefix smoke checks |

Check manifest formats, browser support and limits before adding a catalog entry. Browser codecs determine which compressed recordings and videos decode. Video export produces PNGs. WebP encoding varies by browser. Page assembly rejects PDFs with interactive or structured content and encrypted inputs. The watermark subsetter receives the bundled font only. ZIP extraction accepts unencrypted entries and uses path, expansion and CRC guards. AES-GCM operates on authenticated, local buffers. Review [security](SECURITY.md) and [privacy](PRIVACY.md) when a change touches these paths.

## Release and offline checks

See section 4 for packaging and section 3 for the two-directory upgrade. See [self-hosting](SELF_HOSTING.md) for the local server and deployment response headers.

An update replaces build-specific caches. Reinstall the optional PDF pack under Settings → Advanced settings after activation to restore offline PDF rendering. Saved workflow definitions and workspace data are stored separately.

In the app, confirm offline shell availability, install the PDF pack, and reload offline into JSON Formatter and PDF Page Preview. Check cache deletion and verify the shell stays available. The Playwright offline suite exercises interrupted installation, retry and consecutive updates. Run `node scripts/audit-layout.mjs` for the 10-viewport comparison. Run `node scripts/benchmark.mjs` for machine-readable timing and memory observations.

## Physical device checks

Run on a mid-range Android phone, an older laptop, and an iPhone or iPad with Safari. Record model, built-in memory, OS, browser version, power mode, viewport, network and sample count. Repeat in a fresh profile and after the assets are cached.

1. Check Home, palette, Workflow Builder and PDF Merge in both themes and in EN and VI. Use the physical software keyboard, focus traversal and touch controls in portrait and landscape.
2. Install the shell and PDF pack, reload with radios off, render a PDF page and reopen a saved workflow. Clear the pack, retry an interrupted installation and verify an update under the intended deployment prefix.
3. Run six test image resizes and the synthetic 5 MP resize. Record elapsed time, representative frame gaps and any worker or native memory readings with the measuring tool named. Cancel a job, try a smaller input, and verify the retry output bytes.
4. Export frames at 0.5, 1.4 and 1.8 seconds from the synthetic red/blue fixture. Check colors, tile ordering and the two-tile sheet. Record unavailable codecs and the app's response.
5. Run the workspace deletion checks with synthetic files. Confirm local processing by monitoring requests, and verify the chosen HTTPS host sends the documented response headers.

Device emulation covers narrow viewports and throttled CPU/network in Cloud Chromium. It does not measure phone memory, software keyboard behavior or the actual public host.

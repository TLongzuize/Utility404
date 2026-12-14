# Project status

## Bắt đầu từ đây

**14/12/2026 · Recovery**. evolution/platform, cha 3a63451a30efab98ad8c5cd627047d9862a99863. Giữ các thay đổi trong docs, README, CHANGELOG, RELEASE_READINESS và scripts/check-maintenance.mjs. git fsck, git ls-remote và sha256sum -c đạt cho 10/10 ZIP R11 và R12. Không có tiến trình kiểm thử còn chạy. Log cũ release/evo/rc/browser.log dừng ở 192 ca đạt, thiếu kết luận. Phiên phục hồi chưa chạy lại E2E. Xem HANDOFF.md. Bước kế tiếp là kiểm phiên bản riêng cho từng công cụ và toàn bộ ma trận. Không phát hành.

**13/12/2026 · evolution/platform · Đang kiểm EVOLUTION**. Giữ R11 d3fb0b1 và ứng viên R12 5931e0c. Thêm src/builtins, src/extensions, src/ocr, sdk, catalog, giao diện và CI. npm ci, format:check, lint, typecheck, build và audit đạt. npm test 129/129. Chromium thử bốn ca mới 4/4 và danh mục ngoại tuyến 130/130, 133 tệp. Sửa bước nạp JSON của Playwright. Kiểm ma trận, layout, nâng cấp, giấy phép và đóng gói còn mở. Bằng chứng cục bộ tại release/evo/final. Chưa phát hành.

**13/12/2026 · R12 cục bộ** · Nhánh evolution/reliability từ d3fb0b1. Xem R12_REVIEW.md. Không đẩy mã hoặc phát hành. Thư mục release/evo/base chứa số liệu gốc, release/evo/r12 chứa kiểm tra ứng viên. Tiếp theo xác minh gói và chuyển sang EVOLUTION.

**13/12/2026 · Hậu kiểm v1.0.0-r11** · Commit d3fb0b1 đã phát hành. Verify main và Pages thành công. Verify tag lần đầu 247 đạt, 1 lỗi Firefox khi xác nhận khung hình WebM 1 FPS ở 0,500 s. `npm run test:e2e -- --project=firefox -g 'R2-01 red-blue-1fps' --repeat-each=10 --workers=1` đạt 10/10, chạy lại Verify tag đạt 248/248, 0 bỏ qua. Chưa kết luận nguyên nhân, đã ghi trong Release. `curl`, `cmp`, `sha256sum -c SHA256SUMS` xác minh 8 tệp công khai và 5 ZIP. Cả 3 tên miền tải PDF ngoại tuyến thành công. Vercel báo success, PENDING log Vercel riêng để kiểm cảnh báo. Bằng chứng tại release/r11-check/ (failed.log, firefox.log, tag.log, latest.json, public/). Ghi chú cục bộ sau khi phát hành, giữ nguyên tag.

**13/12/2026 · v1.0.0-r11** · Nhánh release/r11, tag và tên phát hành `v1.0.0-r11`. Cập nhật package.json, package-lock.json, vercel.json, README hai ngôn ngữ, HANDOFF, CHANGELOG, RELEASE_READINESS và PROJECT_STATUS. Node 24.x, không chạy script build tùy biến ExifReader. Lệnh cài và build Vercel loại bỏ riêng hai biến cache-dir không được npm hỗ trợ. Giữ phiên bản ứng dụng và 121 công cụ là 1.0.0.

- Chạy `npm ci` và `npm run build` theo vercel.json với hai biến cache-dir mô phỏng, không còn npm warn. `npm install-scripts ls`, `npm run lint`, `npm run typecheck` đạt. `npm audit --audit-level=high` 0 lỗ hổng. `npm test` 109/109. `npm run test:e2e -- --workers=3` 252/252 trên bốn cấu hình, có nâng cấp từ R8. `node scripts/verify-catalog.mjs release/r11-check/catalog.json dist chromium --offline` 121/121, tải 124 tệp. Không lỗi hay bỏ qua trong các bộ test này. Tài nguyên trình duyệt và sw.js trùng R10 nên không có thay đổi service worker từ R10.
- Nhật ký cục bộ ở `release/r11-check/`. Gói và bằng chứng phát hành ở `release/v1.0.0-r11/`. Tiếp theo kiểm trạng thái triển khai và nhật ký build Vercel thực tế khi có quyền xem. Cần thiết bị thật và trình đọc màn hình cho kiểm thử thực địa.

**13/12/2026 · Liên kết website** · Đã đẩy README.md và README.vi.md lên main tại cf783d5, giữ tag phát hành. `node release/readme-links/test.mjs` đạt 5/5, 0 lỗi, 0 bỏ qua (2 bản ở 320 px và 3 địa chỉ trả HTTP 200 với 121 công cụ). Bằng chứng `release/readme-links/result.log`. `git diff --check` đạt, `gh api` và `cmp` xác nhận cả hai README trên main khớp. Không có blocker cho tài liệu, chưa chạy lại bộ test ứng dụng cục bộ. Tiếp theo kiểm trên thiết bị thật.

**13/12/2026 · Đã phát hành** · [Freedom](https://github.com/TLongzuize/Utility404/releases/tag/v1.0.0-r10) là bản stable mới nhất tại thời điểm kiểm, main và tag cùng commit `be86031e7f5b44bec15a86cb3d06cfce56279b8d`. [Verify](https://github.com/TLongzuize/Utility404/actions/runs/49058897760) đạt 248/248 E2E, [Pages](https://github.com/TLongzuize/Utility404/actions/runs/49058898557) thành công. `node release/freedom/pages.mjs --public` đạt kiểm tra tải PDF ngoại tuyến. `curl`, `cmp`, `sha256sum -c SHA256SUMS` xác nhận 8/8 tệp tải từ GitHub khớp, 5/5 ZIP đúng SHA-256, 0 lỗi, 0 bỏ qua. Bằng chứng ngoài repo tại `release/freedom/public/`, `live.log` và `remote-verify.log` trong `release/freedom/`. Pages không trả header chống nhúng của máy chủ đi kèm. Tiếp theo kiểm thiết bị thật và trình đọc màn hình. Ghi chú hậu kiểm cục bộ, giữ nguyên tag và gói đã phát hành.

**13/12/2026 · Utility404 v1.0.0 — Freedom** · Chủ dự án đã chốt tên và duyệt push, Pages và GitHub Release. Nhánh `release/freedom` hợp nhất main de8c5c7 và mã R9 9ea731a. Tag phát hành `v1.0.0-r10` nhận diện commit qua RELEASE.json. Giữ cả hai thông báo MIT. Cập nhật hai README, ảnh chụp, HANDOFF, CHANGELOG, RELEASE_READINESS và PROJECT_STATUS. Không đổi mã ứng dụng.

- `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` đạt. `npm test` 109/109. `npm audit --audit-level=high` 0 lỗ hổng tại thời điểm kiểm.
- `npm run test:e2e` với UTILITY404_UPGRADE_FROM trỏ đến Web/PWA R8 đạt 189 ca Chromium, Pixel 7 giả lập và Firefox. WebKit bị chặn 63 lượt ở bước kiểm thư viện libGLESv2, lặp lại khi chỉ thêm LD_LIBRARY_PATH. Sau khi xác nhận WebKit chạy được với thư viện bổ sung, chạy lại `npm run test:e2e -- --project=webkit` theo hướng dẫn Cloud trong HANDOFF, đạt 63/63. Kết quả cuối 252 đạt, 0 lỗi, 0 bỏ qua.
- `node scripts/verify-catalog.mjs release/freedom/catalog.json dist chromium --offline` đạt 121/121, đọc 124 tệp. `node scripts/review-layout.mjs release/freedom/layout` đạt 900 bố cục và 32 lần quét axe. Thử tải PDF ngoại tuyến tại /Utility404/ trên localhost đạt. Nhật ký cục bộ ở `release/freedom/`. Bằng chứng đóng gói đi cùng ZIP trong `release/v1.0.0-r10/`.
- Kiểm trạng thái thực tế tại [Actions](https://github.com/TLongzuize/Utility404/actions), [Pages](https://tlongzuize.github.io/Utility404/) và [GitHub Releases](https://github.com/TLongzuize/Utility404/releases). PENDING thiết bị thật và trình đọc màn hình.

## Lịch sử trước phê duyệt

**13/12/2026 · README song ngữ** · Soạn README.md, README.vi.md và hai ảnh docs/images/ từ R9. `npm test -- tests/integration/release.test.ts tests/integration/registry.test.ts` đạt 4/4. `node release/readme-review/check.mjs` đạt 4/4 trên Chromium ở 360 và 1366 px, cả hai ngôn ngữ, 121 công cụ. Tổng 8 đạt, 0 lỗi, 0 bỏ qua. `curl` và `unzip -t` kiểm đủ 5 tệp ZIP tài liệu. Bằng chứng cục bộ trong `release/readme-review/` (tests.log, check.log, download.zip). Bản nháp tài liệu, chưa chạy lại toàn bộ kiểm thử phát hành. PENDING chốt tên và duyệt tích hợp tài liệu, giữ nguyên gói R9.

**13/12/2026 · Kiểm tra GitHub** · Chỉ cập nhật PROJECT_STATUS.md. `git ls-remote` và GitHub API xác nhận TLongzuize/Utility404 public, main de8c5c7 chỉ có LICENSE, Pages chưa bật. Bằng chứng `release/r9-check/github-readonly.json`. Không chạy test ứng dụng (0 đạt, 0 lỗi, 0 bỏ qua). PENDING chủ dự án chốt tên và duyệt đẩy R9. Giữ commit gốc, đối chiếu LICENSE trước khi tích hợp.

**Ứng viên cục bộ R9. Chưa được publish hoặc deploy.** Nhánh `fix/r9-png-quality` kế thừa commit bàn giao R8 `6770962373634d9f6df30497bf72b913d27421a3`. Xác định commit sản phẩm bằng `git rev-parse 'v1.0.0-r9^{commit}'` hoặc `RELEASE.json`. App và 121 công cụ hiển thị `1.0.0`. Tag `v1.0.0` là bản cũ. Xem [HANDOFF.md](HANDOFF.md) để nhận diện ZIP, chạy app và chọn test.

Đã xử lý mục 5 của R8 về chất lượng ảnh khi xuất PNG. Chọn việc đầu tiên có đủ đầu vào. Các lệnh dưới đây chạy từ gốc repo sau bước chuẩn bị trong HANDOFF. Test cục bộ chỉ hỗ trợ kiểm tra, không đóng thay mục thực địa.

| Ưu tiên | Đầu vào và tệp | Kết quả cần ghi | Kiểm nhanh |
| --- | --- | --- | --- |
| 1 | Chủ dự án chốt tên và cho phép kiểm đúng URL HTTPS, xem `RELEASE_READINESS.md`, `.github/workflows/pages.yml` | Xác nhận tên, phạm vi, quyền truy cập và URL gồm tiền tố dự án. Giữ phát hành ở trạng thái chờ duyệt | `git rev-parse 'v1.0.0-r9^{commit}'` hoặc xem mục nhận diện ZIP |
| 2 | URL đã duyệt và hai phiên bản trên cùng đường dẫn, `SELF_HOSTING.md`, `scripts/service-worker.js` | Asset, scope, cập nhật cache, tải tệp, PWA và offline đạt theo [phiếu kiểm](docs/archive/R8_REVIEW.md) | `curl -fsSI "${BASE%/}/sw.js"` sau khi đặt BASE |
| 3 | iPhone và Android thật, `tests/fixtures/red-blue-vfr.mp4`, `tests/e2e/offline.spec.ts` | PNG ở 0,75 giây đỏ trên Safari. Android cài, mở lại và xử lý ngoại tuyến được | `npm run test:e2e -- --project=webkit -g red-blue-vfr` |
| 4 | Trình đọc màn hình thật, `tests/e2e/accessibility.spec.ts`, `src/components/` | Ghi thiết bị, trình đọc, thứ tự focus, nhãn, lỗi và kết quả được đọc | `npm run test:e2e -- --project=chromium -g 'selected axe'` |

**Phiên R9 · 13/12/2026** · Sửa manifest ảnh, FieldControl, ToolPage và WorkflowPage để ẩn chất lượng khi xuất PNG. Bộ mã hóa bỏ qua chất lượng PNG. Workflow giữ lại giá trị hợp lệ, loại giá trị nháp sai khi ẩn và vẫn kiểm tra chặt JSON nhập. Đã tái hiện trên R8 ở cả hai màn hình. Hai ca mới trong image.spec.ts và workflows.spec.ts đạt trên cả bốn cấu hình. Kiểm thêm sáu loại bước nhập từ workflow v1 trên giao diện tiếng Việt 320 px và đọc tệp JPEG, PNG, WebP xuất offline.

`npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` đạt. `npm test` đạt 109/109. `npm run test:e2e -- --workers=3 --reporter=line,json` với FROM là Web/PWA R8 giải nén đạt 252/252, 63 trên mỗi Chromium, Pixel 7 giả lập, Firefox và WebKit. Không lỗi, không bỏ qua hay chạy lại. `node scripts/verify-catalog.mjs release/r9-check/catalog.json dist chromium --offline` đạt 121/121 mẫu, 124 tệp. Còn PENDING các mục 1–4 và quyền công khai. Việc tiếp theo là xác nhận tên và URL được phép kiểm.

**Bằng chứng R9** · Test nằm trong repo. Kết quả phiên này nằm ở `release/r9-check/`. Các ZIP và SHA-256 nằm ngoài Git trong `release/v1.0.0-r9/`. Dùng cặp R8 → R9 để thử cập nhật. Xem [phiếu R8](docs/archive/R8_REVIEW.md) cho các yêu cầu thực địa còn mở.

## Lịch sử bàn giao R8 · 12148cccf4c9afbd85af65947a32fde7993e938c

**Bằng chứng** trong repo gồm [R8_REVIEW.md](docs/archive/R8_REVIEW.md), test và fixture. ZIP bàn giao có hướng dẫn này. ZIP nguồn gốc R8 giữ tài liệu tại thời điểm đóng gói. Bên ngoài Git có năm ZIP, `SHA256SUMS`, `RELEASE.json`, `VERIFICATION.json` trong `release/v1.0.0-r8/` và log phiên duyệt trong `release/closeout-r8/evidence/`. Chỉ chủ dự án được chốt tên và duyệt công khai.

**Phiên 13/12/2026** · Chỉ cập nhật AGENTS, PROJECT_STATUS, HANDOFF, R8_REVIEW, RELEASE_READINESS và CHANGELOG. Trên nguồn R8 gốc, `npm ci`, lint, typecheck, build và verifier đạt. `npm test` đạt 108/108, `npm run test:e2e` đạt 244/244 gồm bốn nâng cấp từ R7, Chromium offline đạt 121/121 mẫu. Không lỗi hoặc bỏ qua. Xem [lệnh và log](docs/archive/R8_REVIEW.md). Đã chạy thử từ thư mục không có Git. Bước tiếp theo là mục 1, còn thiếu xác nhận tên, URL và quyền kiểm. Mục 5 chỉ là backlog, chưa được yêu cầu sửa.

## v1.0.0-r8 — Stable candidate, local verification

Branch `redesign/utility404-studio` builds on `v1.0.0-r7` at `996cb40ee35cfdb44f6c2d9283503d74ca870121`. Resolve the exact candidate with `git rev-parse 'v1.0.0-r8^{commit}'` or the package provenance file. The application and all 121 tools retain version 1.0.0. No new dependencies, remote services or storage migrations were introduced.

- On the R7 production ZIP, blocked access to the service worker property produced a blank screen. Rejected and stalled registrations still displayed a preparation message after 16 seconds. R8 keeps the online interface available, explains failures and offers a retry after 12 seconds for a delayed registration. It handles late responses, missing shell assets, temporary server errors and HTML in place of expected assets. A server authentication challenge remains visible.
- Two early Chromium installation checks exposed exhausted HTTP/1.1 connections. Batches of six now consume each response immediately. The 12 focused checks passed after correction. A separate mobile accessibility check exposed a checkbox clipped by the fixed header when opening Advanced settings. Anchoring the summary and reserving room for pending controls resolved the English and Vietnamese cases. Recovery was verified without a document reload.
- Clean installation, lint, TypeScript, 108 Vitest cases across ten files and the production build passed. npm reported no known vulnerabilities. The build in a separate clean directory matched the working tree build. The final Playwright run passed 244 tests with no skips, failures or retries. Each of Chromium, Pixel 7 emulation, Firefox and WebKit ran 61 cases including saved-workflow deletion across tabs, exact CSV values, low-FPS and variable-rate frame pixels, recovery, and an upgrade from the R7 package. A further 20 WebKit repetitions of the variable-rate fixture checked six downloaded frames and two contact sheets per run. All 20 frames at 0.75 seconds were red.
- The catalog check read 124 downloads from 121 representative tool inputs per profile. It ran offline on Chromium after installing all engines and online on the other three profiles. Browser monitoring observed no HTTP requests outside the local application path or methods other than GET in these runs. Sample coverage does not establish correctness for every format or device. A separate simulated Data Saver run checked online and offline PDF merging, cache clearing, and the exact CSV number 9007199254740993.
- All 160 baseline and 900 extended layout checks passed. The 32 standard axe scans, three expanded settings scans and four offline error-state scans reported no automated violations. Eight scans flagged contrast checks as inconclusive due to artwork or a symbolic key label. Comparing computed text colors with the background pixels behind 16 rendered samples gave minimum ratios of 4.98 for large text and 5.32 for smaller text. Manual assistive technology checks remain PENDING.
- In three headless Chromium trials per profile, median time to the home heading was 159.2 ms cold and 80.5 ms warm locally. With 4× CPU throttling, a 750,000 byte/s download limit and 40 ms latency it was 1,367.5 and 295.2 ms. The entry script measured 99,678 bytes gzipped. These are laboratory observations with service workers disabled.
- Evidence is under `release/stable-review/`. Five ZIPs, checksums and provenance use `release/v1.0.0-r8/`. Verification on an owner-approved HTTPS project path, physical Android and iOS devices, name clearance and release approval remain PENDING. No public upload or deployment has been authorized.

## v1.0.0-r7 — Automatic offline preparation, private review

The branch `redesign/utility404-studio` extends R6 at `40a9b20cc3bb3d82348b85b7131a1cc523238c4a`. Resolve this checkpoint with `git rev-parse 'v1.0.0-r7^{commit}'`. Utility404 and its 121 tools display 1.0.0. Settings → Advanced settings centralizes the optional downloads, cache controls, installation and updates. Privacy Center keeps a status summary and link.

The production worker caches the app shell and prepares the main code for an opened tool, subject to browser capabilities, storage and data saver preferences. Dynamic resources can still need a connection. Wait for the offline indicator or save a complete pack in advance. Opening the app online or through a running local server requires no separate downloads. Updates are checked on startup, on reconnection and after returning to a tab an hour after the last automatic check. Reload is explicit.

- Lint, TypeScript, 108 Vitest cases across ten files and the production build passed. All 232 Playwright cases passed with zero failures, retries or skips. Chromium, Pixel 7 emulation, Firefox and WebKit each ran 58, including the R6 upgrade with a saved file and workflow.
- The first focused run exposed a selector matching only part of the settings summary. The first full run was stopped after it caught a missing Vietnamese privacy heading. The corrected tests cover keyboard disclosure, both privacy and settings at 320 and 390 px, and the calculator engine for Aspect Ratio. The eight focused checks passed. A later WebKit run timed out waiting for navigation after an accepted update (231 passed, 1 failed). WebKit diagnostics showed the redundant banner changing scroll position by 40 px between mouse down and mouse up. The click hit the parent instead of the button. Settings now shows its own update notice without the duplicate banner. The client observes the target worker directly, retries the activation request while it is waiting and reports a bounded error. The new regression suppresses controllerchange on the first of two upgrades. Eight additional WebKit runs completed both consecutive upgrades (16 successful reloads). All four activation checks and the final full run passed.
- The 160 baseline and 900 extended layout checks passed. Automated axe checks returned no violations in the 32 standard scans or the three expanded-settings checks. Physical devices and manual assistive technology checks remain PENDING.
- Chromium with simulated Data Saver skipped speculative PDF loading, merged two files online, repeated the merge offline and cleared the cached processor. Saving all engines cached 241 resources and exported CSV offline with the exact numeric token 9007199254740993. In a separate run after saving all engines, stopping the temporary local HTTP server still allowed all 121 tool pages to open and JSON Formatter to produce a verified download. This route check does not exercise every tool’s output.
- Local evidence lives in `release/offline-review/`. Package verification and checksums belong to `release/v1.0.0-r7/`. The production HTTPS path, real devices, name clearance and owner approval for publication and deployment remain PENDING. GitHub Pages deployment is manual.

## v1.0.0-r6 — Studio icons, private review

This review on `redesign/utility404-studio` extends R5 at `6616dac87c96a1f96c92034dd6958d3646b67901`. Resolve the exact commit with `git rev-parse 'v1.0.0-r6^{commit}'`. All 121 tools and the app display 1.0.0. The local SVG holds 121 tool, ten category and eight navigation symbols. The tool ID selects the same artwork in every view. Original inline pixel controls replace Lucide. No tool logic, user data, workflow or offline storage formats changed.

- Clean install, lint, typecheck, 108 Vitest cases in ten files and production build passed. npm audit reported zero known vulnerabilities. npm warned about ExifReader's conditional postinstall script. The build and image suite ran with the current install policy.
- 228 browser cases passed. Chromium, emulated Pixel 7, Firefox and WebKit each passed 57, with no failures or skips. Coverage includes all catalog symbols after an offline reload, local downloads, malformed inputs, two-tab workflows, precise CSV, video frames and upgrade from the R5 Web/PWA ZIP to the production build.
- Chromium layout checks passed for 160 baseline and 900 extended cases. All 242 detail-page checks (121 tools at 320 px in Vietnamese dark mode and 1366 px in English light mode) passed. Each theme produced 121 distinct rendered tool images. The 32 automated axe scans reported no violations. Manual review remains necessary.
- For the initial JS, CSS and SVG sprite together, gzip size increased by 1,384 bytes compared with R5. A desktop and a mobile session each requested the shared icon asset once, with no external requests.

See [handoff](HANDOFF.md) for commands. The local evidence directory is `release/icon-review/`. See `release/v1.0.0-r6/` for the five candidate packages, checksums and provenance. Use the post-tag upgrade report in `release/icon-review/qa/upgrade.json` to verify the ZIP-to-ZIP replay independently of the production-build suite.

PENDING — physical devices, native assistive technology, final HTTPS origin, name clearance and owner approval for publication and deployment. The earlier records below describe previous revisions.

## v1.0.0-r5 — Utility404 Studio, private design review

The local branch `redesign/utility404-studio` starts at the unchanged R4 tag `f95aaf3d8d23500e597659d8dccafcbe784bbdab`. Resolve this review with `git rev-parse 'v1.0.0-r5^{commit}'`. The app and all 121 tools display 1.0.0. [Design review](docs/archive/DESIGN_REVIEW.md) records the four alternatives, selected design, iteration history, performance, compatibility and limitations. [Handoff](HANDOFF.md) gives the reproduction commands.

Clean install, lint, TypeScript, production build, 107 tests across 10 Vitest files and 220 browser tests passed. Each of Chromium, emulated Pixel 7, Firefox and WebKit passed 55 cases with zero failures and skips. R4 ZIP to Studio dist upgrade passed on all four. The separate WebKit MP4 VFR check passed 20 consecutive runs. Both layout suites passed (160 and 900 cases), plus 242 catalog route checks and 32 axe scans with no automatic violations. npm audit returned zero known vulnerabilities. Evidence, including the post-tag ZIP upgrade replay, is stored separately under `release/studio-review/`. The packaging script generates the five archives and provenance in `release/v1.0.0-r5/`.

Public release and deployment are pending owner approval. Naming, physical devices, native assistive technology, and the intended HTTPS host remain pending. The earlier release records below are historical.

## v1.0.0-r4 — Release closeout candidate

R4 starts from `002868b5ec5a65faae766f82c633c7c4605c4b71` on `audit-remediation`. The application, tool metadata and package filenames remain at version `1.0.0` with 121 stable tools. The R3 tag and packages are retained.

| Item | Evidence |
| --- | --- |
| R3-01 | The audit's 0.75 s PNG contains a blue center pixel even though the red MP4 sample covers 0.20–1.00 s. The unchanged R3 failed 4 of 6 serial WebKit runs, including at 0.75 s. Local instrumentation correlated a late first-presentation callback with the wrong draw. R4 records the initial presentation and requires a newer frame count for each completed seek. On R4, 20 serial WebKit runs passed. Every 0.75 s PNG center was RGBA `[253, 0, 0, 255]`. |
| R2-01 | R4 restores the byte-identical original 1 fps WebM from the R2 and R3 audit bundle. Its SHA-256 is `c8a0b8089ded0fc6b33b2e09e9c49f9f37cef1046422c21fd70b7a79241b01e9`. The same tests verify frame boundaries, older audit videos, repeated seeks and contact sheets. |
| R2-02 and R2-03 | The browser suite checks cross-tab deletion and saves, exact standalone and workflow CSV downloads, and multiline text protection. |
| UI and accessibility | Vietnamese video labels and errors, localized workflow presets, the Home theme tooltip, and focus after confirmed deletion are covered by a mobile keyboard regression. The layout sweep includes 20 Vietnamese dark-mode checks across four viewport sizes. |
| R2-04 and packaging | The five archived R2 and R3 packages match their SHA-256 manifests and pass the archive verifier. Both source ZIPs also match their Git tag archives byte for byte. Upgrade tests use the original Web/PWA ZIPs. Candidate provenance and checks are generated in `release/v1.0.0-r4/`. |

Clean install, lint, strict TypeScript, 106 unit and integration tests, and the production build passed. Full E2E passed 200 tests, 50 each on Chromium, Pixel 7 emulation, Firefox and WebKit, with no failures or skips. The 40 focused checks, 20 sequential WebKit VFR runs, and 160 layout checks passed. R2-to-R3 packed upgrades and the R3-to-R4 production build preflight each passed on all four profiles with saved workflows and workspace files. npm reported zero known dependency advisories. The release directory records the packed upgrade and archive checks.

Public release remains pending owner approval and a naming decision. The selected HTTPS origin, physical iOS and Android devices, and screen readers also require verification. Historical records below describe the evidence available at each checkpoint.

## v1.0.0-r3 — Reaudit candidate

This rebuild starts from `v1.0.0-r2` at `2bfe895a60ff65d5dde57985e07110efee6200d4`. Utility404's displayed and package version stays `1.0.0`, with 121 stable tools. Git identifies the candidate as `v1.0.0-r3` on `audit-remediation`.

| Finding | Local verification |
| --- | --- |
| R2-02 | Two browser tabs verify Privacy Center deletion, a preserved open draft, and two distinct saves with delayed cross-tab notification. The saved list and persisted JSON are checked after reload. |
| R2-01 | PNG pixels are checked at 0.10, 0.75, 1.10 and 1.75 seconds, around the 1 s boundary, and in repeated and two-tile sheet seeks. The suite covers a locally generated 1 fps WebM, a variable-frame-rate MP4, the original red/blue audit videos and cancellation. |
| R2-03 | CSV downloads from the standalone tool and Workflow Builder preserve numeric lexemes and quote protected multiline headers and cells. The integration suite also checks the protection toggle. |
| R2-04 | The local release directory contains the source, web/PWA, self-hosted, PDF and all-engine offline packages. The release records contain the commit and SHA-256 digests. The real-package browser replay checks that an R2 saved workflow survives activation and runs offline, then verifies PDF processing offline after reinstalling the build-specific pack. |

Clean install, lint, strict TypeScript, 106 unit and integration tests, and the production build passed. All 196 browser tests passed, with 49 each on Chromium, Pixel 7 emulation, Firefox and WebKit. The upgrade preflight passed in those four profiles. The Chromium layout sweep passed 140 checks at 10 viewports, and npm reported zero known dependency advisories. The local release directory includes test and package verification records.

The R2 reaudit ZIP was unavailable in this workspace. The findings above use the issue descriptions supplied in the implementation request and the local regression fixtures. Publication, the owner naming decision, actual HTTPS response verification, and physical-device and assistive-technology checks remain pending.

## v1.0.0 — Version alignment

Utility404 and its 121 tools all take version `1.0.0` from the package metadata. The numbered Git tag `v1.0.0-r2` identifies this rebuild and its separately verified archives in `release/v1.0.0-r2/`. Lint, type checking, 105 unit and integration tests, the production build and 180 browser tests passed.

## v1.1.0 — Audit release

Completed the local engineering and verification scope for 26 of the 28 audit findings. The verified 121-tool build includes exact video and CSV output fixes, preflight workflow validation, localized audit paths, local data controls, ranked discovery and ordered batch review. Local packages include the exact Git source, web/PWA build, self-hosted server and two optional offline packs.

Clean install, lint, type checking, 105 unit and integration cases, 176 browser cases and the production build passed. The 140-layout sweep and dependency audit passed. The release host response check and public naming decision remain external. Publication and deployment await owner approval. See [the audit report](AUDIT_REMEDIATION.md).

## v1.1.0 candidate — Audit checkpoint C

Added task discovery before the hero, ranked search with grouped results, ordered batch review and sample inputs for documented workflow presets. Mixed image batches expose each failed input and offer downloads and transfers for the successful files.

Clean install, lint, strict TypeScript, 105 unit and integration cases, the production build and 176 browser cases passed. The independent Chromium sweep passed 140 checks across 10 viewports. The nominal Vite shell JavaScript size was 102.68 kB gzip. The local tag is `audit-c`. Checkpoint D covers package provenance, release verification and self-hosting.

## v1.0.1 — Audit stabilization

Completed the fifteen checkpoint B findings. The average calculator handles cancellation and range limits. Tool and workflow screens expose the next primary action, supported PDF limits, localized errors, estimated resource bounds and per-tool offline readiness. PDF watermarks support Vietnamese text. Privacy and workspace controls explain and confirm the scope of saved-data removal.

Clean install, lint, strict TypeScript, 105 unit and integration tests, the production build and 160 browser tests passed across four profiles. The shell JavaScript was 101.83 kB gzip. Native memory and physical mobile browser behavior remain outside the measured environments. The local checkpoint is tagged `v1.0.1`. See [all findings and evidence](AUDIT_REMEDIATION.md).

## Audit checkpoint A — P1 correctness

Fixed video frame and thumbnail seek ordering, exact JSON-to-CSV number spelling and workflow file-count validation. The Builder flags an incompatible step before Run and validates dynamic counts during execution. The browser tests inspect decoded PNG pixels, downloadable CSV bytes and real PDF, WAV and ZIP outputs.

Clean install, lint, strict TypeScript, 103 unit and integration tests, the production build and 124 browser tests passed across four profiles. An additional WebKit media repeat passed 21 cases. The local checkpoint is tagged `audit-a`. Checkpoint B covers stabilization, privacy, localization and offline recovery.

## v1.0.0 — Freedom

121 working tools. Completed the local release build, separate Web/PWA, self-hosted, source and offline-resource packages, a manual Pages deployment workflow, and runtime license notices.

Lint, strict TypeScript, 101 unit/integration tests, 100 browser tests and the production build passed. The cross-browser suite verified real outputs, layouts from 320 to 1440 pixels, keyboard and theme behavior, selected axe checks, local storage deletion, offline packs, and worker updates. Desktop startup measured 186 ms median. The constrained profile measured 505 ms. The shell JavaScript was 99.31 kB gzip in Vite’s build report.

OCR, Office conversion and video transcoding remain deferred. Media codecs are browser-dependent, and some detailed Vietnamese UI uses English fallback. The privacy and security checks passed. npm reported zero known vulnerabilities in the full audit, and the build copied notices for 42 runtime packages.

Git checkpoint `v1.0.0` on `main`. Future work can broaden codec, localization and physical-device coverage. See [release readiness](RELEASE_READINESS.md).

See [the changelog](CHANGELOG.md) for earlier release gates, the [roadmap](ROADMAP.md) for planned milestones, and [HANDOFF.md](HANDOFF.md) for verification commands.

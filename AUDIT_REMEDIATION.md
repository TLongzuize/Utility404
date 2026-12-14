# EVOLUTION · Independent review closure

## Sau kiểm tra CI của v2.0.0-r1

Lượt 49262870833 tại 2efb158 đạt. Lượt 49265028189 tại bb9fff0 chỉ đổi Markdown nhưng có hai ca WebKit thất bại, còn lại 298 đạt. Các mục dưới đây tách biệt với U404-006 và hai lỗi Chromium không có trace trong U404-020. Bản cũ bị rút khỏi diện phát hành dù từng qua đủ các bước cục bộ.

- **V2-01 · tranh chấp phê duyệt.** Trace 16739904827 ghi nhận 1.0.2 cùng bản quay lui 1.0.0 thay vì 1.0.1. Thử độc lập 200 lần trong WebKit với yêu cầu khóa xếp hàng ghi nhận bốn lần cả hai bên cùng ghi sau khi đọc giá trị cũ. Đổi src/extensions/store.ts sang khóa độc quyền không chờ. Khi bận, từ chối sớm và yêu cầu người dùng xem lại. Thử 200 lần khi giữ khóa trước khi gửi yêu cầu thứ hai cho 200 lần chỉ bên thứ nhất ghi. Kiểm hai thẻ thực trong evolution.spec.ts giữ lần duyệt đầu ở bước tính digest, xác nhận thông báo, chỉ một lần ghi và cả hai trạng thái sau tải lại. Không suy diễn tính nguyên tử của localStorage sau khi nhả khóa, nhất là khi không có Web Locks.
- **V2-02 · chọn tệp trước khi trang mới gắn vào DOM.** Trace WebKit bắt đầu setInputFiles ở 247092,987 ms. Ảnh DOM khi đó vẫn tham chiếu trang video-frame dù hash đã đổi. Trang mới xuất hiện ở 247156,820 ms, trống tệp nên Run bị vô hiệu hóa. Trong media.spec.ts đợi icon đúng ID trong tiêu đề trước khi chọn tệp sau đổi tuyến. Không tăng timeout hoặc retry, không thay decoder, giữ các đối chứng pixel.

Kiểm lại hai ca trên cả bốn cấu hình đạt 8/8 tại 5cb6e12. Xem [điều kiện và số liệu cuối](RELEASE_READINESS.md) và gói bằng chứng để phân biệt các vòng.

## MEDIA-02 · Bảng ảnh Firefox trên gói R2

**MEDIA-02 · FAIL trong lượt bổ sung.** Firefox 159 trên Web/PWA ngoại tuyến khi đồng thời chạy các bộ kiểm khác đạt 129/130 và 132 lần tải. Trong video-thumbnails, bộ kiểm chờ kết quả hoặc cảnh báo rồi không tìm thấy nút tải. Log đầu ghi AssertionError ở dòng 256, thiếu nội dung cảnh báo và sự kiện tua. Khi chạy riêng toàn bộ danh mục trên cùng ZIP, Firefox đạt 130/130 và 133 lần tải. Bài đích chạy 16 lần từ tệp audit-red-blue.webm, kiểm pixel trung tâm của 128 ô trên PNG. Đã thử thêm 12 lần theo thứ tự xem thông tin video, lấy một khung, tạo bảng ảnh. Cả 28 PNG đều có bốn ô đỏ rồi bốn ô xanh. Trong 96 lần tua có ghi thời điểm đặt vị trí, dấu thời gian khung mới khớp vị trí phát. Xem ff-order.log và ff-pixels.log. Bộ kiểm 1 FPS của Firefox cũng đạt 6/6. Không đổi mã bộ giải mã, không tăng timeout hoặc số lần retry. Chưa chứng minh được nguyên nhân hay mối liên hệ với lỗi 0,5 giây trong lịch sử. Giữ mở mục này trước khi xét Stable. Xem ff-concurrent.log, ff-concurrent.json, ff-probe.log và site-firefox.json.

## v2.0.0 · Đối chiếu độc lập

| ID | Vấn đề và kết luận | Bằng chứng và giới hạn của lượt v2 |
| --- | --- | --- |
| U404-001 | Đã xác nhận cấu hình Node 24 | package.json yêu cầu 24.x. npm ci, build và Vitest chạy trên 24.22.3, npm 11.19.1. |
| U404-002 | Kiểm một phần cảnh báo cache-dir | Chạy đúng hai lệnh vercel.json với cả hai biến cache. Không còn cảnh báo đó trong mô phỏng. Xem host-check.log. Chưa có log Vercel riêng. |
| U404-003 | Đã kiểm chính sách ExifReader | Bản 4.57.0 bị chặn postinstall theo tên gói. Không đổi dependency. Đọc EXIF vẫn chạy được. |
| U404-004 | Không tái hiện lộ EXIF với mẫu kiểm | corpus.spec.ts kiểm tác giả, hướng 6, pixel và kích thước sau khi làm sạch trên 4 cấu hình. Không che nội dung nhạy cảm nhìn thấy trong ảnh. |
| U404-005 | Bị chặn trên host ứng viên | 9/9 tệp HTTPS của 3 host khớp R11. Đã kiểm máy chủ tĩnh cục bộ. Cần URL v2 được duyệt, thiết bị và log riêng. |
| U404-006 | Đã sửa sai lệch đồng hồ tại 1 giây trong chu kỳ trước | Mẫu mô phỏng chênh 0,34 ms và kiểm pixel, hủy, tua lặp trong media.spec.ts. Kiểm thêm Firefox và WebKit. Chưa đủ trace để gán cùng nguyên nhân cho lỗi 0,5 giây. |
| U404-007 | Đã xác minh lại ước lượng theo tác vụ | memory.ts vẫn chọn 256 MiB khi không có gợi ý. Hai PDF 15 MiB cần khoảng 173 MiB theo phép tính mới. stress-pdf.mjs kiểm thứ tự, kích thước và hash ảnh. Không phải trần RAM được bảo đảm. |
| U404-008 | Kiểm một phần header | Cấu hình chống nhúng ở HTTP và CSP giới hạn tài nguyên trong HTML. Kiểm phản hồi cục bộ, chờ Vercel v2. GitHub Pages không hỗ trợ đặt tùy ý các header này. |
| U404-009 | Đã xác minh định dạng | Prettier kiểm src, tests, scripts, sdk. Không gộp thay đổi định dạng hàng loạt vào sửa bảo mật. |
| U404-010 | Giảm ghép nối một phần | Tách ToolDetails và WorkflowPresets, trang công cụ còn 745 dòng, trang quy trình còn 701. Đã chạy kiểm hủy, lỗi và nháp. Còn việc UI-01. |
| U404-011 | Đã sắp xếp, kiểm lại đường dẫn | Mục lục docs/README.md, hướng dẫn bảo trì, lịch sử tách riêng. check-docs.mjs kiểm liên kết tương đối. |
| U404-012 | Di chuyển khóa dịch một phần | Các trạng thái trống và tên nháp dùng khóa ổn định. Đã kiểm khởi động lạnh tiếng Việt và biến nội suy. Còn chuỗi cũ qua lớp tương thích. |
| U404-013 | Đã kiểm lại bằng Node 24 | Xem bảng chạy thật. 109/109 và 60/62 trong báo cáo cũ chỉ là mốc tham khảo. |
| U404-014 | Đã kiểm lại 5 thao tác ghép trang | Mặc định nghiêm ngặt. Chế độ bản sao cần chọn rõ, giữ liên kết web hỗ trợ, loại dấu trang và cấu trúc theo cảnh báo. Vẫn từ chối form hoặc hành động không hỗ trợ. Chưa có tệp Office thật được phép kiểm. |
| U404-015 | Đã kiểm lại Unicode tiếng Việt | Nhúng Liberation Sans theo phạm vi glyph. Mở lại trường Nguyễn Đức và kiểm mực hiển thị. Không suy diễn sang mọi hệ chữ hay trình đọc. |
| U404-016 | Đã kiểm luồng JPEG phù hợp | corpus.spec.ts kiểm byte gốc khi nhúng trực tiếp và nhánh xoay theo EXIF. Kích thước PDF còn phụ thuộc chuyển đổi và số trang. |
| U404-017 | Đã kiểm CSV | Dấu phẩy, chấm phẩy, tab, BOM, dấu nháy, nhiều dòng và đầu vào mơ hồ. Tệp tải từ công cụ và workflow giữ số nguyên lớn, số âm, số thập phân dài và 1e-400. |
| U404-018 | Đã kiểm bộ lọc macOS | Chỉ lọc khi chọn. Tệp ẩn khác vẫn giữ. Bộ thử ZIP kiểm dữ liệu sau trích xuất. |
| U404-019 | Đã kiểm tên ZIP | Chuẩn hóa log 10:30.txt, tên dành riêng và trùng sau đổi tên. Giữ chặn đường dẫn nguy hiểm, liên kết và giải nén vượt ước lượng. |
| U404-020 | Chưa tái hiện hai lỗi Chromium được báo | Bộ đầy đủ dùng hai worker, không thêm retry. Thiếu tên và trace gốc. Lỗi thanh Workspace trong lúc chỉnh CSS đã được nhận diện và sửa riêng. |

## v1.1.0-r1 · Historical diagnosis

The following table records the v1.1.0-r1 investigation. Preserve its measurements as historical evidence. The [current gates](RELEASE_READINESS.md) and the v2.0.0 review report cover independent reruns, including new cross-tab, lighting and deployment evidence. Check the release version before comparing test IDs.

Scope is the December review of d3fb0b1, replayed under Node 24.22.3. Earlier U404 numbers in test names and [archived reports](docs/archive/AUDIT_REMEDIATION.md) describe different audits. The current regression cases use EVO prefixes. R11 and R12 logs are historical local runs retained separately from [candidate results](RELEASE_READINESS.md). The independent 109-test and 60/62 Chromium report was a starting point only.

| ID | Evidence and diagnosis | Intervention and actual check | Status and limit |
| --- | --- | --- | --- |
| U404-001 | Review used Node 22. R11 requires 24.x. | Kept package engines and CI. Clean install, build and test ran on 24.22.3. | Confirmed and resolved in R11 |
| U404-002 | Vercel supplied unsupported cache-dir configuration. | Preserved targeted filtering in vercel.json. R11 simulated both cases. No new suppression. | Partially verified. Private build logs unavailable. |
| U404-003 | ExifReader optional custom build warned. | Scoped install policy unchanged. Locked ExifReader works without custom postinstall, including artist and orientation fixtures. | Confirmed and resolved in R11 for the pinned build |
| U404-004 | Verify metadata accuracy and residual information. | tests/e2e/corpus.spec.ts checks known artist, orientation 6, cleaned metadata, dimensions and colored pixels. | Not reproduced for tested JPEG. Raster metadata removal cannot remove visible content. |
| U404-005 | Production parity and PWA installation. | Tested static site and project prefix on localhost. R11 public site results do not validate the new build. | Blocked by environment for the new hosted build and physical installations |
| U404-006 | Firefox missed 0.5 s on a sheet in 1/10 extra runs. A separate instrumented run rejected a newly presented sample on the 1 s boundary in 1/18. | src/tools/video.ts accepts an exact new sample when its display interval spans the seek. Reproduced with the old build and a controlled tick. 8/8 clock and stale-frame tests, 20/20 Firefox pixel repetitions and the final matrix passed. | Confirmed and resolved for the measured clock mismatch. The original 0.5 s failure lacked decoder metadata. The same root cause at 0.5 s remains plausible, unproven. |
| U404-007 | Hidden memory hint and a 10× aggregate estimate rejected a 30 MiB merge. Reproduced on all three engines. | src/engine/memory.ts and src/tools/pdf.ts budget per operation, input peak, PDF objects, raster and output. stress-pdf.mjs verified two ordered pages and both image stream digests from each downloaded PDF on R12 and EVOLUTION. | Confirmed and resolved for this case. Browser OOM remains possible. |
| U404-008 | Meta CSP cannot enforce frame-ancestors. R11 lacked explicit Vercel headers. | vercel.json and scripts/serve-static.mjs set defensive response headers. Local verifier checks frame refusal and nosniff. | Partially verified. Remote Vercel pending. GitHub Pages cannot set equivalent arbitrary response headers. |
| U404-009 | Long source lines complicated changes. | Formatting checkpoint edf9f30 separated from functional changes. npm run format:check covers src, tests, scripts and sdk. | Confirmed and resolved within configured scope |
| U404-010 | Large React pages mixed editor and execution work. | src/app/useToolOffline.ts, workflow-editor.ts and src/extensions/Finish.tsx move specific responsibilities out. Browser tests cover permission and draft behavior. | Partially verified. ToolPage and WorkflowPage remain large. |
| U404-011 | Root reports mixed current instructions with old evidence. | docs/README.md routes contributors to technical guides and historical reports. Key entry points remain in the root. | Confirmed and resolved for navigation. Historical claims are dated. |
| U404-012 | Copy-based lookup could break translations. | src/app/locales.ts namespaced entries, typed EN/VI module pairs and legacy adapters. Registry, translation and browser tests cover labels and interpolation. | Partially verified. Legacy keys remain. A comprehensive native-speaker review is pending. |
| U404-013 | Incomplete prior matrix on another runtime. | R11 local clean checks, 109 Vitest passes, 248 Playwright passes and 121 offline samples. Candidate results reported separately. | Confirmed and resolved for local replay. No physical device inference. |
| U404-014 | Shared openForAssembly rejected linked Chromium PDFs in all five operations. | pdf-assembly.ts and pdf.ts retain the strict default. Explicit portable mode keeps supported URI links and geometry while dropping tags and outlines. Five positive cases and negative form and active-action cases pass. | Confirmed and resolved for the supported subset. Complex annotations, structure preservation and real Office exports remain outside verification. |
| U404-015 | WinAnsi failed on Nguyễn Đức in all three baseline browsers. | pdf.ts embeds local Liberation Sans after checking coverage. Browser corpus reopens the saved field and checks appearance data and rendered ink. | Confirmed and resolved for supported glyphs. No flatten or universal font support. |
| U404-016 | Re-encoding a noisy JPEG as a raster inflated the PDF. | jpeg.ts checks eligibility. Exact stream checks and orientation-aware fallback tests pass. The R12 Chromium trial produced 1,220,076 bytes from 1,219,098, versus 5,609,660 on R11. | Confirmed and resolved for eligible JPEGs. Metadata and transforms can require rasterization. |
| U404-017 | Delimiter assumptions broke semicolon rows and quoted fields. | developer.ts supports comma, semicolon, tab and explicit choice. BOM, escaped multiline text, ambiguous headers and malformed cases covered in reliability.test.ts. extras.spec.ts compares exact numeric tokens and spreadsheet protections. | Confirmed and resolved for supported delimiters. Explicit selection is best for ambiguous files. |
| U404-018 | Archive extraction included Finder metadata. | archives.ts offers opt-in recognition after integrity and path checks. Fixture retains unrelated dotfiles. | Confirmed and resolved. No blanket deletion. |
| U404-019 | One colon rejected an archive. | Portable flat names, collision handling and result report. log 10:30.txt, reserved names, duplicates and unsafe paths covered by archive and reliability tests. | Confirmed and resolved for supported ZIP. Hierarchy is flattened by design. |
| U404-020 | Two unnamed Chromium tests failed only in parallel for the reviewer. | No original trace or test names. R11 parallel matrix passed. Current suite uses two workers and separate contexts. A later navigation mismatch is tracked below. | Not reproduced on R11. No invented root cause. |

## Additional findings

- EVO-NAV · The previous 276/280 run expected 18 navigation entries after adding Extensions. The correction asserts 19 and verifies specific sprite usage. The interrupted follow-up stopped after 192 successes. Neither log is counted as a complete run. All four navigation checks passed in the final matrix.
- EVO-PRIVATE · Turning on strict version checks exposed a private package-outputs job without a manifest version. This caused a lazy tool route to throw. The preliminary run was stopped, the job given its own 1.0.0 and a regression added in tests/integration/registry.test.ts. The clean rerun and 130 offline UI cases verify the fix. The job stays out of the public count.
- EVO-EXT · Rehearsal rejects altered official definition content with an unchanged version. A greater extension version and explicit built-in impact decision are required.
- EVO-OCR · Recognition of rotated print is unreliable without correction. The quality study records errors rather than treating nonempty recognition as success. Use a manual rotation. Searchable PDF remains deferred.

See [R12](docs/releases/R12_REVIEW.md) for original scope and [test fixture origins](tests/fixtures/README.md) for redistribution details. Release evidence uses base/red.log, base/probe.log, r12/probe-final.log and current close/ logs.


## Firefox timeline and independent checks

The captured 0.500 s failure concerned the first tile of a two-column contact sheet. Direct isolated processing produced both correct colors in 200/200 initial trials. That did not clear the UI path. In an instrumented repeat through the actual UI, a seek to 1.000 s was issued at a rounded 4873 ms. Firefox reported seeking, seeked and canplay, currentTime 1, readyState 4, presentedFrames 2 after the first frame, mediaTime 1, presentationTime 4872.66 ms and expectedDisplayTime 4889.34 ms. The old timestamp-only gate discarded the new sample.

The test injects the measured 0.34 ms discrepancy into a real decoded 1 s sample. It failed on the old code with the original error and passed on all four projects after the fix. Current data, completed seek, matching playhead, increasing frame counter and finite media time remain mandatory. A sample with an earlier compositor time can qualify only when expected display spans the start and its media timestamp matches within the existing 0.0001 s seek tolerance. The original 4-second deadline, cancellation and object URL cleanup remain. The unit test separately covers 0.5, 1 and 1.5 s, stale counters, mismatched media times, an entirely earlier interval and nonfinite values.

The diagnostic that tried to read lazy preview images directly also encountered five invalid image requests out of 162 attempts. It did not observe the frame-confirmation error. This diagnostic could read an image before it was loaded. Actual downloaded PNGs are the release criterion. After scrolling into view and waiting for the correct image to load, 24/24 fresh Firefox previews decoded with the expected red and blue pixels (close/post/video-preview.log). Separately, 20/20 WebKit VFR repetitions passed the download and sheet checks. No original CI decoder trace or physical device was available.

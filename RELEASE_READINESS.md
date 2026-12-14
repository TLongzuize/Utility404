# Utility404 v2.0.0 — EVOLUTION

**CONDITIONAL GO cho duyệt tại máy.** Bản ứng dụng 2.0.0 dùng mã ứng viên cục bộ v2.0.0-r1. Giữ nguyên v1.1.0-r1 và toàn bộ lịch sử. Không có công bố hay thay đổi triển khai. Đối chiếu HEAD, tag và SHA-256 theo [HANDOFF](HANDOFF.md). Dùng [danh mục](docs/releases/TOOL_VERSIONS.md) để kiểm phiên bản từng công cụ. Xem [điều tra trước đó](AUDIT_REMEDIATION.md) và [gói 1.1.0](docs/releases/EVOLUTION_VERIFIED.md) nếu cần truy nguyên.

## Phạm vi kiểm

Tại lúc đóng băng mã, 139 kiểm thử Vitest trong 16 tệp, kiểm kiểu, lint, định dạng, bản dựng, hợp đồng và kiểm SDK đều đạt. Chạy Playwright với 2 worker trên Chromium, Pixel 7 giả lập, Firefox và WebKit, 76/76 ở mỗi cấu hình, không bỏ qua hoặc chạy lại để tính số đạt. Đã kiểm 1.122 bố cục và 40 lượt axe. Tám lượt có nội dung cần xem thêm về độ tương phản. Đo bổ sung trên 16 vùng chữ của trang chủ và cài đặt cho thấy các mẫu đều đạt ngưỡng tương ứng. Không chứng nhận toàn bộ WCAG. Các bước kiểm đóng gói và phục hồi cần được đối chiếu với EVOLUTION-V2-REPORT.md và gates.json trong bộ bàn giao riêng sau khi đóng gói. Xem [biên bản gói](docs/releases/V2_VERIFIED.md) để đối chiếu các phép đo và SHA-256.

Bản mới giữ schema Workflow, gói, offline và quyền ở 1. Không thực thi JavaScript hoặc Wasm nhập từ bên ngoài. Kiểm tính toàn vẹn không chứng minh danh tính tác giả. Các khóa liên thẻ cần Web Locks. Tệp tạm của thẻ khác có thể vẫn nằm trong RAM sau khi dừng lưu. Gói ngoại tuyến gắn với bản dựng, cần kiểm và cài lại sau cập nhật. Chuyển tên miền không tự mang theo dữ liệu. Lưu bản gốc và xuất workflow trước khi đổi nơi lưu trữ.

## Điều kiện còn thiếu

Các địa chỉ công khai GitHub Pages và Vercel vẫn khớp tệp R11. Chưa có URL v2 được phép kiểm hay log Vercel riêng. Cần kiểm HTTPS, phạm vi SW, cache nâng cấp, phiên bản, cài PWA và tải tệp đúng đường dẫn. Còn thiếu Safari trên iPhone, Android thật và trình đọc màn hình. Chủ dự án giữ quyền phát hành. Đã xác nhận lại quyền Git sau lỗi HTTP 403 và đẩy checkpoint 2efb158 vào evolution/platform. Không đổi main, không đẩy tag. Workflow Verify chạy độc lập. GitHub Pages chỉ triển khai qua workflow_dispatch và vercel.json loại nhánh sao lưu khỏi triển khai tự động.

## Kết quả trước khi đóng gói

Bản dựng từ 2efb158 cũng được tái tạo với cả hai biến cache-dir đặt trong môi trường. Chạy đúng installCommand và buildCommand trong vercel.json, không xuất hiện cảnh báo cache-dir và install-scripts trong lần mô phỏng. Tất cả 346 tệp sản xuất khớp build kiểm trình duyệt. Vẫn có cảnh báo Vite khi tách nhánh Node của Tesseract khỏi bản trình duyệt.

Bộ ngoại tuyến Chromium xử lý mẫu cho 130/130 ID, kiểm phiên bản UI và 133 tệp tải. Độ sâu kiểm khác nhau, từ cấu trúc định dạng đến byte và pixel. Sáu lượt Firefox WebM 1 FPS và sáu lượt WebKit VFR bổ sung đều đạt. Ghép hai PDF ảnh 15 MiB khi thiếu gợi ý bộ nhớ đạt trên Chromium, Firefox và WebKit.

scripts/ocr-quality.mjs đo 57 tình huống, 35 khớp từng ký tự. Cả ba mẫu tiếng Việt tối không đều trước đó không trích được chữ, sau sửa đều đúng. Mẫu tiếng Anh và Việt cùng ảnh nhận nhầm “học” thành “hoc”. Ảnh xoay ngang cần bước xoay trước nhận dạng. Số liệu theo tình huống trong báo cáo riêng. Xem lại dấu và số trước khi dùng.

Kiểm toàn bộ GitHub Pages và Vercel với v2 vẫn bị chặn. Chưa được phép triển khai. Dùng history.bundle để lấy đúng bản bàn giao sau kiểm.

## Kết quả 50 tiêu chí sau đóng gói

47 PASS · 2 BLOCKED · 1 NOT APPLICABLE. Tên tệp log bên dưới thuộc logs/ trong gói bằng chứng v2, trừ đường dẫn views/. Các lượt CI, kiểm thiết bị và phát hành được theo dõi riêng.

| # | Trạng thái | Tiêu chí gốc | Bằng chứng và phạm vi |
| --- | --- | --- | --- |
| 1 | PASS | Clean install | ci.log, rebuild.log · Node 24.22.3, cài sạch từ ZIP |
| 2 | PASS | Formatting | format-check.log · Prettier cho src, tests, scripts và sdk |
| 3 | PASS | Lint | lint.log và steps.txt · ESLint thành công |
| 4 | PASS | Type checking | typecheck.log và steps.txt · tsc --noEmit |
| 5 | PASS | Unit tests | test.log · Vitest, gộp 139 ca trong 16 tệp |
| 6 | PASS | Integration | test.log · cùng lượt, gồm SDK, registry, corpus và Workspace |
| 7 | PASS | Full matrix | browser.log · 304/304, hai worker, không thêm retry |
| 8 | PASS | Mobile configuration | browser.log · 76/76 trên Pixel 7 giả lập |
| 9 | PASS | Preserve 121 tools | inventory.log, tool-validate.log · đủ ID và nhóm gốc |
| 10 | PASS | New output correctness | catalog.json, test.log · 9 công cụ thêm, kiểm đầu ra theo rủi ro |
| 11 | PASS | File corpus | corpus.spec.ts, reliability.test.ts · mẫu tổng hợp, xem browser.log và test.log |
| 12 | PASS | PDF assembly | test.log · 5 biến thể EVO-014, liên kết, kích thước, luồng trang và trường hợp từ chối |
| 13 | PASS | Unicode forms | browser.log · EVO-015, mở lại Nguyễn Đức, kiểm appearance và mực |
| 14 | PASS | Memory behavior | large.log, test.log · 30 MiB, thứ tự và 2 hash ảnh, chặn vượt ngân sách |
| 15 | PASS | JPEG to PDF | browser.log · EVO-016 giữ luồng JPEG, EVO-004 kiểm hướng EXIF |
| 16 | PASS | CSV | browser.log · R2-03, test.log · EVO-017, CSV nhiều dòng và số chính xác |
| 17 | PASS | ZIP | test.log · EVO-018/019, tên di động, đụng tên, lọc Finder và đường dẫn nguy hiểm |
| 18 | PASS | Catalog baseline | versions-check.log và catalog.json · 130 ID và bản hiển thị |
| 19 | PASS | TDK | maintenance.log, focused-ocr.log, category-image.log · scaffold, test, từ chối khai báo sai |
| 20 | PASS | Plugin SDK | sdk-isolated.log · giải nén, kiểm và đóng lại 4 gói giống từng byte |
| 21 | PASS | Official examples | packs.log · 16/16, bốn gói trên bốn cấu hình |
| 22 | PASS | Extension lifecycle | browser.log · duyệt, cập nhật đồng thời, khôi phục, tắt và gỡ |
| 23 | PASS | Extension permissions | browser.log, test.log · thu hồi khác thẻ, từ chối quyền ngoài văn bản |
| 24 | NOT APPLICABLE | Executable plugin isolation | Không cho cài mã JS hay Wasm. Không có trình chạy mã nhập ngoài để đánh giá cách ly. |
| 25 | PASS | Malformed packages | test.log · schema đóng, ID, API, HTML, quyền, quá cỡ và digest hỏng |
| 26 | PASS | Pack lifecycle | browser.log · cài, gián đoạn, sửa lỗi, xóa từng gói |
| 27 | PASS | Workflow | browser.log · v1, xóa ngoài thẻ, nháp và chạy thực tế |
| 28 | PASS | Workspace | browser.log · khôi phục byte, thu hồi lưu và tệp tạm. test.log · hết quota workflow |
| 29 | PASS | OCR quality study | ocr.json · 57 phép đo, có cả mẫu sai. Đây là kiểm chất lượng, không cam kết mọi ảnh. |
| 30 | PASS | Offline OCR | browser.log · tiếng Việt offline, hủy, thử lại và PDF theo trang |
| 31 | PASS | Upgrade from R11 and R12 | upgrade11.log, upgrade12.log · 8/8 trên ZIP. upgrade110.log bổ sung 4/4 |
| 32 | PASS | Local processing and privacy | catalog.json, interaction.log, packs.log · không thấy gửi nội dung khi chạy mẫu |
| 33 | PASS | Security and response review | host-check.log, interaction.log, audit.log · xem xét CSP, header và dependency tại máy |
| 34 | PASS | Accessibility review | layout.log, contrast-final.json · 40 axe và lấy mẫu 16 vùng. Chưa đánh giá trình đọc màn hình. |
| 35 | PASS | Localization validation | browser.log, test.log · EN/VI, bản dịch khóa mới, biến nội suy, không bao phủ mọi câu |
| 36 | PASS | Responsive layout | views/layout/matrix.json · 1.122 lượt, gồm chữ 200%, vùng an toàn và màn hình thấp |
| 37 | PASS | Production build | build.log, rebuild.log · đối chiếu 346 tệp sản xuất |
| 38 | PASS | Performance comparison | bench-r11.json, bench-r1.json, bench-v2.json · ba lần mỗi cấu hình |
| 39 | PASS | Catalog scaling | scale.json · 121, 300, 500 và 1.000 mục tổng hợp trên hai cấu hình |
| 40 | PASS | Offline integrity | identity.log, reverify.log · 4 gói, cache thiếu, OCR hash và PWA |
| 41 | PASS | PWA update | upgrade*.log · nhận bản mới, thay cache, dữ liệu còn nguyên |
| 42 | BLOCKED | GitHub Pages live | host-hash.log · GitHub Pages công khai chạy R11. Thiếu URL kiểm v2 được duyệt. |
| 43 | BLOCKED | Vercel live | host-hash.log · hai Vercel chạy R11. Thiếu host v2 được duyệt và log riêng. |
| 44 | PASS | Self-hosted | reverify.log, interaction.log · tải tệp và kiểm phản hồi, máy chủ cục bộ |
| 45 | PASS | License review | inventory.log, reverify.log · 41 bản ghi, thông báo đi kèm, 222 mục khóa không đổi |
| 46 | PASS | Archive integrity | identity.log, negatives.log · Git, 7 ZIP và 4 trường hợp gói không nhất quán bị từ chối |
| 47 | PASS | SHA-256 | sums.log · 12/12 gồm 7 ZIP, SDK và 4 tiện ích |
| 48 | PASS | Documentation | docs.log, inventory.log · kiểm liên kết, phiên bản và thủ tục khôi phục |
| 49 | PASS | Maintenance simulations | maintenance.log · 17 thành công, 9 từ chối đúng, không suy diễn kết quả mọi tác nhân AI |
| 50 | PASS | Independent regression review | implementation-files.txt, repro*.log, target*.log, browser.log · tái hiện và kiểm lại độc lập tại máy |

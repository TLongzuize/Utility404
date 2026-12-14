# Phiếu duyệt Utility404 Studio R8 · 13/12/2026

**CONDITIONAL GO** cho `v1.0.0-r8` tại `12148cccf4c9afbd85af65947a32fde7993e938c`. Giữ phát hành công khai ở trạng thái chờ. Chủ dự án cần chốt tên Utility404, duyệt kết quả kiểm thực địa và cho phép cụ thể việc publish hoặc deploy. Xem [trạng thái hiện tại](../../PROJECT_STATUS.md) và [hướng dẫn chạy lại](../../HANDOFF.md).

## Phạm vi

- Mốc audit độc lập do chủ dự án cung cấp gồm 244 E2E, 108 unit/integration, 121 mẫu Chromium offline và nâng cấp R4 → R8 trên bốn cấu hình. Không cộng các con số đó vào phiên này. Phiên này dùng R7 → R8.
- Phiên này kiểm tag bằng Git, đối chiếu SHA-256 với danh sách có sẵn và kiểm tag, version, commit trong manifest ngoài và trong Web/PWA. R7 là `996cb40ee35cfdb44f6c2d9283503d74ca870121`. Bản ZIP nguồn R8 trùng từng byte với `git archive` của commit sản phẩm.
- Cả năm ZIP dưới đây là **gói gốc đã có trước phiên** trong `release/v1.0.0-r8/`. Không tạo lại hay thay gói nào. Chỉ dựng lại `dist/` từ ZIP nguồn gốc trong thư mục sạch. Tất cả tài nguyên trùng Web/PWA giải nén, trừ tệp provenance `RELEASE.json` chỉ được thêm khi đóng gói.
- Chạy `node scripts/verify-artifacts.mjs release/closeout-r8/verify` trên bản sao. Verifier kiểm mã băm, kích thước, CRC, đường dẫn và nội dung. Hai lượt cài cục bộ bằng Chromium đạt ở gốc và đường dẫn con, gồm xử lý qua worker, manifest, reload offline và chống nhúng. Kiểm tra HTTP này dùng server thử của repo.

| ZIP gốc | SHA-256 đã đối chiếu | Kiểm tra bổ sung |
| --- | --- | --- |
| `utility404-web-pwa-v1.0.0.zip` | `01a84158936f675e5b7b04a6fe9075891886347419793bc6d0ef311a47c58bfa` | PASS · 315 tài nguyên, chạy ở / |
| `utility404-self-hosted-v1.0.0.zip` | `895153156e0dccbcc21518dc697883e47297e4540884ef871594fd7d757d3282` | PASS · site, serve.mjs, chạy ở /utility404/ |
| `utility404-source-v1.0.0.zip` | `da2fe9fd22770f9a1ac3f75ee0dcfb02563f8c401738f81703cf1ff33cbdab58` | PASS · Git, lockfile, build |
| `utility404-offline-pdf-v1.0.0.zip` | `650fe7c7468f5f6b3a3dd8a85fb6f3f4895b711a22987f3947e12e08806b4f20` | PASS · PACK.json và từng tài nguyên PDF |
| `utility404-offline-all-v1.0.0.zip` | `88b9991400b4abb00b0038737c89e0071715aa5552491e1359f607ea7553b079` | PASS · PACK.json và từng tài nguyên của mọi engine |

## Bằng chứng phiên này

Node 24.22.3, npm 11.19.1, Linux. Cloud dùng thư viện WebKit bổ sung trong cache Playwright và `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`. Cả ba engine phải thực sự khởi chạy. npm cảnh báo về chính sách postinstall có điều kiện của ExifReader. Cài đặt sạch, lint, typecheck, build và 108/108 test Vitest trên 10 tệp đạt. `npm audit --omit=dev --audit-level=high` báo 0 lỗ hổng đã biết.

Lệnh chính là `npm run test:e2e -- --workers=3 --reporter=line,json` với FROM và TO trỏ vào hai thư mục vừa giải nén theo [HANDOFF.md](../../HANDOFF.md). Bộ E2E đạt 244/244, không chạy lại. Bốn ca nâng cấp đã nằm trong tổng này.

| Playwright | Đạt | Lỗi | Bỏ qua | R7 → R8 | RGBA tại 0,75 giây trên PNG VFR |
| --- | ---: | ---: | ---: | --- | --- |
| Chromium | 61 | 0 | 0 | PASS | 254, 0, 0, 255 |
| Pixel 7 giả lập | 61 | 0 | 0 | PASS | 254, 0, 0, 255 |
| Firefox | 61 | 0 | 0 | PASS | 255, 24, 0, 255 |
| WebKit | 61 | 0 | 0 | PASS | 253, 0, 0, 255 |

- Mỗi cấu hình chuyển từ cache build `20b22c3b43612d9a` sang `2315b210b4c5a025`, loại bỏ cache cũ, chạy workflow đã lưu khi offline, tải đúng byte Workspace rồi cài lại pack và render PDF offline. Không ghi nhận request ngoài phạm vi trong bốn ca này.
- Các ca R2-02 đa tab, R2-03 CSV và MP4 VFR đều đạt trên bốn cấu hình. Phiên này chạy một lượt VFR trong mỗi cấu hình. Số 20 lượt WebKit ở lịch sử R8 thuộc phiên trước.
- Chạy `node scripts/verify-catalog.mjs <report.json> <thu-muc-web-r8> chromium --offline` trên Web/PWA gốc. Sau khi cài tất cả engine, ngắt mạng và reload, 121/121 mẫu đạt với 124 tệp tải. Kiểm UI riêng cho thấy app hiển thị v1.0.0, cả 121 bảng thông tin hiện 1.0.0 · stable. Ô chất lượng PNG còn hiện.
- Thử bàn giao từ cây nguồn sạch không có Git. Cài bằng npm ci, chạy dev trên localhost, kiểm phiên bản và tải JSON đã định dạng khớp byte. Chạy riêng hai tệp registry và release đạt 4/4, đã có trong 108 bài. Dùng Playwright `--list` xác nhận bốn lệnh hồi quy chọn đúng 1, 1, 2 và 4 ca. Không tính lệnh liệt kê là test mới.

Bộ bàn giao có `release/closeout-r8/evidence/`. Xem `run.log`, `r8-checks.log`, `VERIFICATION.json`, `test.log`, `e2e.json`, `offline.json`, `versions.json` và `summary.json`. Các tệp này đi kèm bộ review, nằm ngoài lịch sử Git. Bản nguồn bàn giao chỉ cần tài liệu này để biết đã kiểm gì. Kết quả cục bộ không chứng minh mọi định dạng và thiết bị đều hoạt động.

## Những việc chưa thể xác nhận

| Trạng thái | Đầu vào còn thiếu | Cách đóng |
| --- | --- | --- |
| PENDING · tên và phê duyệt | Quyết định tên Utility404 và sự đồng ý công khai của chủ dự án | Ghi phạm vi duyệt và commit. Xem [release readiness](../../RELEASE_READINESS.md) về rủi ro trùng tên. |
| PENDING · HTTPS | URL thật gồm tiền tố dự án, quyền kiểm và cách chuyển R7 sang R8 được phép trên cùng origin và scope | Xác minh HTML, JS/CSS đúng MIME và byte, icon, manifest, sw.js, scope và header. Lưu workflow và tệp mẫu ở R7. Nâng cấp, kiểm cache cũ biến mất, cài PWA, tải lại tệp khớp byte và chạy offline. Cài lại pack rồi thử PDF offline. Chỉ kiểm trên đường dẫn được duyệt. |
| PENDING · iPhone | iPhone thật có Safari và quyền chạy fixture | Mở Video Frame, chọn `tests/fixtures/red-blue-vfr.mp4`. Lặp tại 0,75 giây, lưu PNG và kiểm pixel (32,24) đỏ. Thử sát biên 1 giây, ghi model, iOS, số lượt và kết quả. |
| PENDING · Android | Máy Android thật có trình duyệt hỗ trợ cài PWA | Cài từ HTTPS, lưu workflow và tệp, cài pack, tắt mạng, đóng và mở lại, chạy workflow, render PDF và tải tệp. |
| PENDING · trình đọc màn hình | Thiết bị có VoiceOver, TalkBack hoặc môi trường tương đương có thể nghe và kiểm lời đọc | Dùng tìm kiếm, mở công cụ, tạo lỗi, chạy lại, tải kết quả và đóng hộp thoại. Ghi nhãn, thứ tự focus, thông báo, phiên bản hệ điều hành và trình đọc. Axe không xác nhận lời đọc. |

## Backlog

Ô chất lượng JPEG/WebP còn hiện khi xuất PNG. Giữ nguyên R8 theo yêu cầu. Nếu phát hiện lỗi chặn phát hành, tạo nhánh riêng từ R8 và kiểm lại trước khi cân nhắc R9.

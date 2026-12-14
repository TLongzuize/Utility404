# Utility404 v2.0.0 — EVOLUTION · v2.0.0-r2

**CONDITIONAL GO cho duyệt nội bộ. Chưa công bố.** Không dùng gói r1 sau khi CI WebKit phát hiện tranh chấp cập nhật và lỗi chọn nhầm màn hình trong kiểm thử. Đọc [chi tiết hai lỗi](AUDIT_REMEDIATION.md), [danh mục 130 phiên bản](docs/releases/TOOL_VERSIONS.md) và [bàn giao](HANDOFF.md). Mã chương trình 5cb6e12. Các gói có thêm biên bản, đối chiếu SHA sản phẩm trong RELEASE.json. Biên bản sau đóng gói nằm trong history.bundle và báo cáo riêng EVOLUTION-V2-R2-REPORT.md.

Chỉ nhánh evolution/platform được phép sao lưu. Kiểm thử host v2 trên GitHub Pages và Vercel bị chặn vì chưa có URL được duyệt. Phản hồi HTTPS R11 không chứng minh v2. Chưa có log Vercel riêng, Safari iPhone thật, Android thật, VoiceOver hoặc TalkBack. Đợi phê duyệt trước công bố.

## Phạm vi

139/139 Vitest đạt với Node 24.22.3. Bài riêng trên bốn trình duyệt đạt 8/8 sau bản sửa. Kiểm bản ứng dụng, SDK, phiên bản riêng, dữ liệu cũ, các lần nâng cấp và bản ZIP theo HANDOFF. Bộ 50 tiêu chí sau kiểm ở gates.json trong gói bằng chứng. Không cộng kết quả r1 vào lượt mới.

Giữ chặn mã tiện ích JS và Wasm bên ngoài. Web Locks có thể không khả dụng. Trình duyệt chỉ cung cấp nhất quán có giới hạn cho localStorage liên thẻ. Nếu có tranh chấp, đợi và kiểm lại phiên bản cùng quyền trước khi tiếp tục. OCR ảnh nhỏ, lệch chiều và dấu tiếng Việt cần đối chiếu bản gốc. Hiệu năng trên điện thoại còn cần thiết bị thực.

## Biên bản kiểm cuối của ứng viên

[Đối chiếu commit, gói và kết quả thực đo](docs/releases/V2_R2_VERIFIED.md). Bản ghi dưới đây giữ nguyên thứ tự 50 tiêu chí. Kết quả 47 PASS, 2 BLOCKED, 1 NOT APPLICABLE. Tệp bằng chứng có trong Utility404-v2.0.0-r2-evidence.zip, dưới logs/ trừ khi ghi đường dẫn khác. Mục 24 không áp dụng vì ứng dụng không chạy mã nhập từ bên ngoài. Các bước trên thiết bị thật, với trình đọc màn hình và xác nhận của chủ dự án vẫn chờ riêng.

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
| 36 | PASS | Responsive layout | views/layout-r2/matrix.json · 1.122 lượt, gồm chữ 200%, vùng an toàn và màn hình thấp |
| 37 | PASS | Production build | build.log, rebuild.log · đối chiếu 346 tệp sản xuất |
| 38 | PASS | Performance comparison | bench-r11.json, bench-r1.json, bench-v2.json · hai đợt, ba mẫu mỗi đợt mỗi cấu hình |
| 39 | PASS | Catalog scaling | scale.json · 121, 300, 500 và 1.000 mục tổng hợp trên hai cấu hình |
| 40 | PASS | Offline integrity | identity.log, reverify.log · 4 gói, cache thiếu, OCR hash và PWA |
| 41 | PASS | PWA update | upgrade*.log · nhận bản mới, thay cache, dữ liệu còn nguyên |
| 42 | BLOCKED | GitHub Pages live | host-hash.log · GitHub Pages công khai chạy R11. Thiếu URL kiểm v2 được duyệt. |
| 43 | BLOCKED | Vercel live | host-hash.log · hai Vercel chạy R11. Thiếu host v2 được duyệt và log riêng. |
| 44 | PASS | Self-hosted | reverify.log, interaction.log · tải tệp và kiểm phản hồi, máy chủ cục bộ |
| 45 | PASS | License review | inventory.log, reverify.log · 41 bản ghi, thông báo đi kèm, 222 mục khóa không đổi |
| 46 | PASS | Archive integrity | identity.log, negatives.log · Git, 7 ZIP và 4 trường hợp gói không nhất quán bị từ chối |
| 47 | PASS | SHA-256 | sums.log · 12/12 gồm 7 ZIP, SDK và 4 tiện ích |
| 48 | PASS | Documentation | docs-final.log, inventory.log · kiểm liên kết, phiên bản và thủ tục khôi phục |
| 49 | PASS | Maintenance simulations | maintenance.log · 17 thành công, 9 từ chối đúng, không suy diễn kết quả mọi tác nhân AI |
| 50 | PASS | Independent regression review | lock-target.log, browser.log, ff-concurrent.log, ff-probe.log · đã rà lại. Còn MEDIA-02 ở lượt bổ sung. |

## Kiểm bổ sung ngoài 50 tiêu chí gốc

**MEDIA-02 · FAIL trong lượt bổ sung.** Firefox 159 trên Web/PWA ngoại tuyến khi đồng thời chạy các bộ kiểm khác đạt 129/130 và 132 lần tải. Trong video-thumbnails, bộ kiểm chờ kết quả hoặc cảnh báo rồi không tìm thấy nút tải. Log đầu ghi AssertionError ở dòng 256, thiếu nội dung cảnh báo và sự kiện tua. Khi chạy riêng toàn bộ danh mục trên cùng ZIP, Firefox đạt 130/130 và 133 lần tải. Bài đích chạy 16 lần từ tệp audit-red-blue.webm, kiểm pixel trung tâm của 128 ô trên PNG. Đã thử thêm 12 lần theo thứ tự xem thông tin video, lấy một khung, tạo bảng ảnh. Cả 28 PNG đều có bốn ô đỏ rồi bốn ô xanh. Trong 96 lần tua có ghi thời điểm đặt vị trí, dấu thời gian khung mới khớp vị trí phát. Xem ff-order.log và ff-pixels.log. Bộ kiểm 1 FPS của Firefox cũng đạt 6/6. Không đổi mã bộ giải mã, không tăng timeout hoặc số lần retry. Chưa chứng minh được nguyên nhân hay mối liên hệ với lỗi 0,5 giây trong lịch sử. Giữ mở mục này trước khi xét Stable. Xem ff-concurrent.log, ff-concurrent.json, ff-probe.log và site-firefox.json.

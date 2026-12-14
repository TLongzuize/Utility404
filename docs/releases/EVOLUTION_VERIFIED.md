# Biên bản kiểm gói EVOLUTION ngày 14/12/2026

**CONDITIONAL GO để chủ dự án kiểm cục bộ. Chưa công bố.** Phiên bản giao diện 1.1.0. Tag cục bộ `v1.1.0-r1`, commit sản phẩm `3a40db76c20198d64a5653c6e3cade74167ae09b`, cây Git `f0e7830de5fca7d7e33eb66064f3144af7b9d57a`. Mã trong ZIP source tương ứng chính xác với tag. Commit bổ sung biên bản này chỉ thay đổi tài liệu. Xác định commit bàn giao từ COMMIT trong ZIP phục hồi.

## Kết quả

- Nhánh evolution/platform giữ mốc khôi phục eb191124e3551cddb2df8b5183952fad3a262204 và mốc phiên bản a46d6438c46ae0bbfca01cadc973923d931592a8. Chưa đẩy được checkpoint cứu hộ do xác thực GitHub thất bại. Không có quyền đẩy HEAD mới.
- Bản đóng gói chạy `npm ci` và build từ chính ZIP nguồn. Đã so từng byte của 299 tệp với Git. Toàn bộ 346 tệp sản xuất trong Web/PWA và self-hosted trùng hash của bản chạy Playwright. SHA-256 của index.html là `efe692383bb8f0bc11576a594b7ffe9ce1cfc3b968e39d3e47cbb396962970eb`. RELEASE.json cũng khớp phiên bản của 130 công cụ, 4 tiện ích và các hợp đồng.
- Verifier tự động và lần chạy lại độc lập đều kiểm được 7 ZIP và 2 bản cài trên localhost. Đã xác minh đường dẫn, CRC, tài nguyên, tệp giấy phép, header, chặn nhúng, tải ngoại tuyến và chạy tác vụ ở thư mục gốc và thư mục con. Mỗi offline pack dùng cùng commit và hash của bản web. Đối chiếu 208 tệp PDF, 20 cho mỗi gói OCR và 258 trong gói toàn bộ với bản đã kiểm. Các nhóm này có tài nguyên trùng nhau.
- Giải nén Web/PWA rồi thử lại nâng cấp từ R11 đạt 4/4 và R12 đạt 4/4. Đã kiểm ngôn ngữ, giao diện, yêu thích, mục vừa dùng, preset, thực thi quy trình, đúng byte Workspace, chuyển worker, chạy offline và cài lại PDF. Đây là lượt kiểm lại trên gói thật, tách khỏi 292 ca chính.
- Giải nén SDK vào thư mục trống, không có node_modules. Chạy `npm run plugin:validate`, `npm run plugin:test` và `npm run plugin:pack`. Cả bốn gói dựng lại giống từng byte. Cài, chấp thuận, thực thi, kiểm tệp tải, tắt và gỡ ngoại tuyến bằng Web/PWA đã giải nén đạt 16/16 trên Chromium, Pixel 7 giả lập, Firefox và WebKit.
- Đối chiếu 5/5 ZIP R11 và 5/5 ZIP R12 theo danh sách cục bộ. Verifier tại tag R12 kiểm lại 5 gói và 2 bản cài. SHA-256 của gói khôi phục riêng Utility404-v1.0.0-r12-recovery.zip là `d32ca8e09895e8e0bd82a8f6d027b4416fb260d3aacc7c51f5885588e4a7bc3d`. R11 và R12 giữ nguyên.
- Xem [50 bước kiểm](../../RELEASE_READINESS.md), [20 mục kiểm toán](../../AUDIT_REMEDIATION.md), [130 phiên bản](TOOL_VERSIONS.md) và [các lệnh chạy lại](../../HANDOFF.md). Bằng chứng ngoài Git nằm trong Utility404-EVOLUTION-evidence.zip, nhất là close/post/identity.log, reverify.log, sums.log, sdk-extracted.log và packaged-*.log.
- Bản ZIP nguồn ghi trạng thái trước đóng gói. Các mục chờ tạo gói trong đó được cập nhật ở đây và trong gói phục hồi cuối. Chưa có URL thử nghiệm được phép, quyền đọc log Vercel, Safari iPhone, thiết bị Android hay trình đọc màn hình thực. Các phép thử trên Linux không xác nhận tương thích các môi trường này.

## SHA-256

Chạy `sha256sum -c SHA256SUMS` trong v1.1.0-r1 rồi lặp lại trong developer. Chỉ kiểm tra tính toàn vẹn nếu đã nhận đúng danh sách qua kênh tin cậy. Không có chữ ký nhà phát hành.

| Tệp | SHA-256 | Kết quả |
| --- | --- | --- |
| utility404-web-pwa-v1.1.0.zip | `f64775e527fdb7bd3039dcbfa1d94451c36b49d213d66175f8699ba8b060349d` | PASS |
| utility404-self-hosted-v1.1.0.zip | `4844ebd1489b339ed9061fafe79eaab865b60e4185ad45faceefeefac5f2c849` | PASS |
| utility404-source-v1.1.0.zip | `87f012bfdf84a228a98e9630c6a7fb63de470ccbdb38ba6467227d2fc0f31f64` | PASS |
| utility404-offline-pdf-v1.1.0.zip | `46ad3f1960d8b093eef286c2cd298552aa3751002b673e5b08f8cf2c00b1fae3` | PASS |
| utility404-offline-ocr-eng-v1.1.0.zip | `70da949deaba6da11f7d5b65af130bc98dab9954914807425e4230082ffadcbd` | PASS |
| utility404-offline-ocr-vie-v1.1.0.zip | `a2cd314e5c3a8070b0d066e11647ef84dd2d97d6577d8877add745bbd3cccdb1` | PASS |
| utility404-offline-all-v1.1.0.zip | `58fc02c00417844490d1b636818902bfa9846c867be45f4b9f69b2207ec24409` | PASS |
| developer/utility404-plugin-sdk-v1.0.0.zip | `8d4bd7ca90c86baf9cf763870f42f8487d9c7a400c849e77ff89b60cf470b1bd` | PASS |
| developer/forge404.agenda-1.0.0.u404plugin | `cbda6133ab7b28dcc23fd9d52202a27d8e3771ec698013935e4d67f94bc76a95` | PASS |
| developer/forge404.clean-list-1.0.0.u404plugin | `ac131b18e22987eefa7023a923d5b64e9cc8e11534ea64c9fad763b5d47b557b` | PASS |
| developer/forge404.fraction-1.0.0.u404plugin | `e98a32153b25ab4c3483757cd840b10631dc222102ded1064852310312f13f97` | PASS |
| developer/forge404.json-lines-1.0.0.u404plugin | `fb0d4ef8f6b4f0f22d8bb57647d7cabf7a4488e03ef32d23c2a46bcf82ba7645` | PASS |

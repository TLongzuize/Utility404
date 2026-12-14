# Utility404 · EVOLUTION

## Bắt đầu từ đây

**14/12/2026 · ứng dụng 2.0.0 · ứng viên kiểm tại máy**. Nhánh làm việc evolution/v2-engineering từ 8c320fa, nhánh bàn giao evolution/platform. Đối chiếu mã sản phẩm bằng `git rev-parse 'v2.0.0-r1^{commit}'` khi đã đóng gói hoặc đọc RELEASE.json. Không coi HEAD có biên bản là commit tạo gói. Mốc cũ 3a40db7 là v1.1.0-r1, R11 và R12 được giữ nguyên. Xem [bàn giao](HANDOFF.md) và [điều kiện phát hành](RELEASE_READINESS.md). Chưa công bố.

Trong phiên này đã sửa khóa thao tác khi hai thẻ cùng cập nhật tiện ích, đồng bộ thu hồi quyền lưu tệp và bảo vệ danh sách workflow bị lỗi trong src/extensions, src/engine và src/app. Tinh chỉnh giao diện, bản dịch, kiểm phiên bản gói và báo cáo OCR trong scripts. Hai công cụ OCR tăng patch lên 1.0.1 cho lần thử lại khi trang tối không cho chữ. 128 phiên bản còn lại giữ nguyên. Đã chạy npm ci, format:check, lint, typecheck, npm test (139 đạt, 0 lỗi, 0 bỏ qua), build, npm audit (0 cảnh báo lỗ hổng), versions:check, tool:validate và plugin:test. Chạy npm run test:e2e trên bản dựng có nâng cấp R11, 304 đạt, 0 lỗi, 0 bỏ qua, 76 mỗi cấu hình. scripts/review-layout.mjs đạt 1.122 bố cục và 40 lượt axe. maintenance:test xác minh 26 thao tác. Checkpoint 2efb158 đã đẩy đúng nhánh và kiểm lại SHA từ xa. Bằng chứng đầy đủ sau khi đóng gói được lưu riêng. Không dùng kết quả cũ làm số liệu bản mới.

| Ưu tiên | Tệp và kết quả cần có | Kiểm ngắn |
| --- | --- | --- |
| 1 | RELEASE_READINESS.md và scripts/verify-artifacts.mjs. Đối chiếu gói, commit và tệp tải xuống trước khi thử trên host. | `node scripts/verify-artifacts.mjs release/v2.0.0-r1` |
| 2 | vercel.json, SELF_HOSTING.md và .github/workflows. Quyền ghi đã xác minh. Cần URL thử v2 được phép và log build. Chỉ chấp nhận đúng đường dẫn, header và SW. | `git ls-remote origin refs/heads/evolution/platform` để đọc nhánh, `npm run test:e2e -- tests/e2e/offline.spec.ts` cho bản cục bộ |
| 3 | tests/e2e/media.spec.ts, tests/fixtures/red-blue-vfr.mp4. Kiểm thiết bị thật, giọng đọc, PNG đỏ ở 0,75 giây, cài và mở offline. | `npm run test:e2e -- --project=webkit -g R3-01` trước khi thử iPhone |
| 4 | src/extensions/store.ts và src/engine/workspace.ts. Xem EXT-02 cho trình duyệt thiếu Web Locks, giữ dữ liệu và đồng thuận. | `npm test -- tests/integration/sdk.test.ts` |
| 5 | src/ocr và scripts/ocr-quality.mjs. Đo thêm ảnh mờ, chữ nhỏ và ảnh xoay có quyền sử dụng. | `node scripts/ocr-quality.mjs dist` |

Trong Git có mã, fixture, test, [bảng phiên bản](docs/releases/TOOL_VERSIONS.md), [audit](AUDIT_REMEDIATION.md) và [backlog](docs/maintenance/BACKLOG.md). Gói riêng chứa ảnh trước/sau, log chạy, SHA-256, RELEASE.json, gói SDK và history.bundle. Không đưa release, attachments hoặc token vào commit. Đọc [mục lục](docs/README.md) khi cần thêm chi tiết.

Bổ sung trước đóng gói · chạy scripts/verify-catalog.mjs ở chế độ offline (130 đạt, 0 lỗi, 133 lượt tải), 6/6 Firefox WebM và 6/6 WebKit VFR, scripts/stress-pdf.mjs trên ba engine, scripts/ocr-quality.mjs (35/57 chính xác tuyệt đối), scripts/benchmark.mjs và scripts/scale.mjs. Xem logs trong gói bằng chứng. Chờ đối chiếu gói từ mã đã khóa và diễn tập phục hồi.

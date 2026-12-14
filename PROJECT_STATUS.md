# Utility404 · EVOLUTION

## Bắt đầu từ đây

**14/12/2026 · v2.0.0-r2 · kiểm lại sau WebKit.** Mã chạy `5cb6e12ddb023bf34a14b281999ff3e50d582ef2` trên evolution/v2-webkit-approval đã được sao lưu và so khớp SHA trên evolution/platform. Đọc [bàn giao](HANDOFF.md) và [bảng kiểm](RELEASE_READINESS.md). R1 bị loại do CI 49265028189 tại bb9fff0 báo 298 đạt, 2 lỗi WebKit. Không đổi tag cũ. Không có triển khai hay công bố.

Đã sửa xung đột ghi trong src/extensions/store.ts, thêm thông báo trong src/app/locales.ts và kiểm ở tests/e2e/evolution.spec.ts cùng tests/e2e/media.spec.ts. Ghi quyết định giữ bản riêng bằng versions:review. Hai ca đích đạt 8/8. Từ bản sao sạch chạy npm ci, format:check, lint, typecheck, npm test (139 đạt, 0 lỗi, 0 bỏ qua), build, audit, versions:check, tool:validate và plugin:test. Cần đối chiếu kết quả mới nhất trong bộ bàn giao ngoài Git. Xem logs/browser.log và logs/lock-target.log trong Utility404-v2.0.0-r2-evidence.zip. Tham chiếu commit sản phẩm qua RELEASE.json hoặc tag cục bộ.

| Ưu tiên | Tệp và kết quả cần có | Kiểm ngắn |
| --- | --- | --- |
| 1 | RELEASE_READINESS.md và scripts/verify-artifacts.mjs. Đối chiếu lại nếu đổi kênh chuyển tệp trước khi thử trên host. | `node scripts/verify-artifacts.mjs release/v2.0.0-r2` |
| 2 | vercel.json, SELF_HOSTING.md và .github/workflows. Quyền ghi đã xác minh. Cần URL thử v2 được phép và log build. Chỉ chấp nhận đúng đường dẫn, header và SW. | `git ls-remote origin refs/heads/evolution/platform` để đọc nhánh, `npm run test:e2e -- tests/e2e/offline.spec.ts` cho bản cục bộ |
| 3 | tests/e2e/media.spec.ts, tests/fixtures/red-blue-vfr.mp4. Kiểm thiết bị thật, giọng đọc, PNG đỏ ở 0,75 giây, cài và mở offline. | `npm run test:e2e -- --project=webkit -g R3-01` trước khi thử iPhone |
| 4 | src/extensions/store.ts và src/engine/workspace.ts. Xem EXT-02 cho trình duyệt thiếu Web Locks, giữ dữ liệu và đồng thuận. | `npm test -- tests/integration/sdk.test.ts` |
| 5 | src/ocr và scripts/ocr-quality.mjs. Đo thêm ảnh mờ, chữ nhỏ và ảnh xoay có quyền sử dụng. | `node scripts/ocr-quality.mjs dist` |

Trong Git có mã, fixture, test, [bảng phiên bản](docs/releases/TOOL_VERSIONS.md), [audit](AUDIT_REMEDIATION.md) và [backlog](docs/maintenance/BACKLOG.md). Gói riêng chứa ảnh trước/sau, log chạy, SHA-256, RELEASE.json, gói SDK và history.bundle. Không đưa release, attachments hoặc token vào commit. Đọc [mục lục](docs/README.md) khi cần thêm chi tiết.

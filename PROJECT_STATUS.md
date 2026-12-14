# Utility404 · EVOLUTION

## Bắt đầu từ đây

**14/12/2026 · v2.0.0-r2 · CONDITIONAL GO để duyệt nội bộ.** Nhánh bàn giao `evolution/platform`, sản phẩm `f4375e0b01530aa753a19f785c5de5acddb2946c`, mã chạy `5cb6e12ddb023bf34a14b281999ff3e50d582ef2`. Commit biên bản được tạo sau sản phẩm, tra bằng `git rev-parse HEAD` trong bản khôi phục. Đối chiếu [biên bản R2](docs/releases/V2_R2_VERIFIED.md), [50 tiêu chí](RELEASE_READINESS.md) và [lệnh bàn giao](HANDOFF.md).

Rút R1 vì hai lỗi WebKit ở CI 49265028189. Đã sửa phê duyệt chồng trong src/extensions/store.ts, thông báo src/app/locales.ts và hai bài tests/e2e/evolution.spec.ts, media.spec.ts. Hạn chế còn lại gồm đồng bộ khi thiếu Web Locks, OCR ảnh xoay, chữ nhỏ và hiệu năng thiết bị thật. Không thay lịch sử, không triển khai hoặc công bố.

R2 cài sạch trên Node 24, chạy format:check, lint, typecheck, npm test, build, audit, versions:check, tool:validate, plugin:test và test:e2e. Vitest 139/139, Playwright 304/304, không lỗi hoặc bỏ qua. Trên ZIP riêng, nâng cấp 12/12, tiện ích 16/16, danh mục offline 130/130 trên từng cấu hình khi kiểm xong. Lượt Firefox khi có tải đồng thời đạt 129/130, chưa rõ nguyên nhân. Theo dõi MEDIA-02 trước Stable. Layout 1.122/1.122 và axe 40/40. Xem logs/browser.log, logs/upgrade*.log và gates.json trong Utility404-v2.0.0-r2-evidence.zip. 47 PASS, 2 BLOCKED chờ host v2 và 1 NOT APPLICABLE. Cần kiểm thiết bị thật, công cụ trợ năng và quyết định của chủ dự án.

| Ưu tiên | Tệp và kết quả cần có | Kiểm ngắn |
| --- | --- | --- |
| 1 | MEDIA-02, scripts/verify-catalog.mjs, src/tools/video.ts. Ghi loại cảnh báo và sự kiện tua đã lọc. Kiểm tám ô khi có tác vụ khác. | `node scripts/verify-catalog.mjs release/check-ff.json dist firefox --offline` và xem HANDOFF.md |
| 2 | vercel.json, SELF_HOSTING.md và .github/workflows. Quyền ghi đã xác minh. Cần URL thử v2 được phép và log build. Chỉ chấp nhận đúng đường dẫn, header và SW. | `git ls-remote origin refs/heads/evolution/platform` để đọc nhánh, `npm run test:e2e -- tests/e2e/offline.spec.ts` cho bản cục bộ |
| 3 | tests/e2e/media.spec.ts, tests/fixtures/red-blue-vfr.mp4. Kiểm thiết bị thật, giọng đọc, PNG đỏ ở 0,75 giây, cài và mở offline. | `npm run test:e2e -- --project=webkit -g R3-01` trước khi thử iPhone |
| 4 | src/extensions/store.ts và src/engine/workspace.ts. Xem EXT-02 cho trình duyệt thiếu Web Locks, giữ dữ liệu và đồng thuận. | `npm test -- tests/integration/sdk.test.ts` |
| 5 | src/ocr và scripts/ocr-quality.mjs. Đo thêm ảnh mờ, chữ nhỏ và ảnh xoay có quyền sử dụng. | `node scripts/ocr-quality.mjs dist` |

Trong Git có mã, fixture, test, [bảng phiên bản](docs/releases/TOOL_VERSIONS.md), [audit](AUDIT_REMEDIATION.md) và [backlog](docs/maintenance/BACKLOG.md). Gói riêng chứa ảnh trước/sau, log chạy, SHA-256, RELEASE.json, gói SDK và history.bundle. Không đưa release, attachments hoặc token vào commit. Đọc [mục lục](docs/README.md) khi cần thêm chi tiết.

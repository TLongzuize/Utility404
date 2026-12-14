# Utility404 · EVOLUTION

## Bắt đầu từ đây

**14/12/2026 · evolution/platform · 1.1.0 · Ứng viên cục bộ v1.1.0-r1.** Commit sản phẩm đã kiểm `3a40db76c20198d64a5653c6e3cade74167ae09b`. [Biên bản kiểm gói](docs/releases/EVOLUTION_VERIFIED.md) được thêm trong commit bàn giao riêng. Đã chạy release:packages, release:sdk và verify-artifacts, khớp đủ 12/12 SHA-256. Nâng cấp lại từ hai gói cũ đạt 8/8, tiện ích trên Web/PWA đã giải nén đạt 16/16. Đối chiếu commit sản phẩm bằng `git rev-parse 'v1.1.0-r1^{commit}'` hoặc trường commit của RELEASE.json. Mốc cứu hộ eb19112 bảo toàn việc còn dở sau 3a63451. Mốc a46d643 kiểm phiên bản riêng. Không đẩy HEAD, main, tag, phát hành hoặc triển khai. Đọc [HANDOFF](HANDOFF.md), [50 bước kiểm](RELEASE_READINESS.md) và [mục lục](docs/README.md). Dùng Node 24.22.3.

Đã sửa sai lệch thời điểm hiển thị Firefox trong src/tools/video.ts, thêm kiểm ở tests/unit/video-clock.test.ts và tests/e2e/media.spec.ts, cập nhật catalog cùng [bảng phiên bản](docs/releases/TOOL_VERSIONS.md). Lượt lặp đầu có 1 lỗi trên 10. Đo được lệch 0,34 ms ở biên 1 giây. Thiếu trace để kết luận nguyên nhân lần 0,5 giây. Sau sửa, npm ci, format:check, lint, typecheck, npm test 134/134, build, npm audit 0, versions:check và npm run test:e2e 292/292 đạt. Không lỗi hoặc bỏ qua trong hai bộ cuối. Trong đó có nâng cấp từ R11, cộng riêng 4/4 từ R12. Lặp Firefox 20/20 và WebKit VFR 20/20. Kiểm 130 công cụ ngoại tuyến, 133 lượt tải, 1.122 bố cục và 40 lượt axe đạt. Thử 16 lần cài và chạy tiện ích ngoại tuyến đạt.

| Ưu tiên | Tệp và kết quả cần đạt | Kiểm ngắn |
| --- | --- | --- |
| 1 · REL-01 | SELF_HOSTING.md, vercel.json. Chờ URL ứng viên do chủ dự án cho phép và log Vercel. Xác minh header, cache, tệp và cài PWA ở đúng đường dẫn. | npm run test:e2e -- tests/e2e/offline.spec.ts chỉ đối chiếu cục bộ |
| 2 · REL-02 | tests/fixtures/red-blue-vfr.mp4. Chờ Safari iPhone, Android, VoiceOver hoặc TalkBack. Kiểm PNG đỏ 0,75 giây, cài offline và đọc thông báo. | npm run test:e2e -- --project=webkit -g R3-01 chỉ đối chiếu WebKit |
| 3 · EXT-01 | src/extensions/store.ts. Kiểm hai tab ghi đồng thời, giữ đúng phê duyệt cũ. Hiện chỉ kiểm lại giá trị trước khi ghi. | npm test -- tests/integration/sdk.test.ts rồi thêm ca hai tab |
| 4 · LOC-01 | src/app/locales.ts và vi.ts. Thay dần khoá cũ mà không mất nội suy. | npm run tool:validate |
| 5 · OCR-01 | src/ocr và tests/fixtures. Mở rộng mẫu, đo lỗi ảnh nghiêng và chữ nhỏ. | node scripts/ocr-quality.mjs |

Repo chứa mã kiểm, fixture tổng hợp, tài liệu và [lịch sử trước EVOLUTION](docs/archive/PROJECT_STATUS.md). Bằng chứng phiên ở release/evo/close/post, các lần tái hiện ở release/evo/close. ZIP, history.bundle, SHA256SUMS, log và ảnh đi kèm ngoài Git. Quyền GitHub bị từ chối. Xem [backlog](docs/maintenance/BACKLOG.md) để tiếp tục nếu thiếu đầu vào.

# Utility404 · EVOLUTION

## Bắt đầu từ đây

**14/12/2026 · evolution/platform · Chưa phát hành**. Mốc phục hồi eb191124e3551cddb2df8b5183952fad3a262204 giữ nội dung còn dở sau 3a63451. Không được tự đẩy HEAD mới, tag, main hoặc deploy. Xem [HANDOFF](HANDOFF.md), [bảng kiểm](RELEASE_READINESS.md) và [mục lục kỹ thuật](docs/README.md). Dùng Node 24.22.3.

Checkpoint kiểm phiên bản thay đổi catalog, src/tools/manifests.ts, src/builtins, src/engine, scripts và tests. Đã chạy npm ci, format:check, lint, typecheck, npm test 133/133, build, npm audit 0, npm run test:e2e từ R11 288/288 và ca nâng cấp riêng R12 4/4. Sau đó kiểm thêm dữ liệu cài đặt từ R11 và R12 trên bốn cấu hình đạt 8/8. Layout 1.122/1.122, axe 40/40, 130 mẫu ngoại tuyến và 133 lượt tải. Bộ lặp bổ sung Firefox 1 FPS có 9 đạt, 1 lỗi ở 0,5 giây, không bỏ qua. Đây là checkpoint mở, cần xử lý U404-006 trước khi chốt. Không cộng kết quả R11 hoặc R12 cũ vào phiên này.

| Ưu tiên | Tệp và kết quả cần đạt | Kiểm |
| --- | --- | --- |
| 1 | src/tools/video.ts và tests/e2e/media.spec.ts. Đối chiếu callback và PNG Firefox. | npm run test:e2e -- --project=firefox -g 'R2-01 red-blue-1fps' |
| 2 | catalog/reviews.json và các manifest. Giữ đúng phiên bản sau sửa. | npm run versions:check |
| 3 | scripts/artifacts.mjs. Kiểm gói cục bộ và SDK từ checkout sạch. | npm run release:sdk |
| 4 | SELF_HOSTING.md. Chờ URL thử nghiệm được phép và log Vercel. | npm run test:e2e -- tests/e2e/offline.spec.ts |
| 5 | Thiết bị thật và công cụ trợ năng. Kiểm VFR, offline và bàn phím. | npm run test:e2e -- --project=webkit -g R3-01 |

Repo chứa mã kiểm, fixture tổng hợp, báo cáo, [phiên bản từng công cụ](docs/releases/TOOL_VERSIONS.md) và lịch sử [R11 trở về trước](docs/archive/PROJECT_STATUS.md). Log riêng của phiên ở release/evo/close. ZIP, history.bundle, SHA256SUMS và bằng chứng kiểm đi kèm gói bàn giao ngoài Git. Các thay đổi ở máy cục bộ. Quyền GitHub hiện bị từ chối.

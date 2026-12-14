# Utility404 agent notes

## Khi bắt đầu một phiên

1. Đọc mục “Bắt đầu từ đây” trong [PROJECT_STATUS.md](PROJECT_STATUS.md) trước. Chỉ mở phần tương ứng trong [HANDOFF.md](HANDOFF.md) và tệp liên quan đến một việc ưu tiên. Nếu thiếu đầu vào, ghi PENDING và chuyển sang việc khả thi kế tiếp.
2. Kiểm nhánh, commit và thay đổi có sẵn bằng `git status -sb` và `git log -1 --oneline`. Với ZIP, đọc mục nhận diện trong HANDOFF. Giữ nguyên dữ liệu người dùng, tag và gói gốc. Tạo nhánh riêng từ checkpoint đã kiểm cho mỗi thay đổi độc lập.
3. Tái hiện bằng test nhỏ, sửa trong phạm vi đó rồi chạy lại. Nếu hết quota trước khi qua đủ các bước kiểm bên dưới, ghi rõ phần chưa chạy và để checkpoint mở.
4. Cuối mỗi phiên, cập nhật đầu PROJECT_STATUS bằng một ghi chú ngắn gồm ngày, việc và tệp đã đổi, lệnh thực sự chạy, số đạt/lỗi/bỏ qua, đường dẫn bằng chứng, blocker và việc kế tiếp. Cập nhật HANDOFF khi lệnh hoặc vị trí tệp thay đổi. Không cộng kết quả audit cũ vào phiên mới.

Preserve local-only processing, supported existing behavior, and original input files. Add only working catalog entries. Keep expensive processing off the UI thread whenever the browser API permits. Use the typed manifest and processor interfaces, retain output validation, and keep dependencies licensed and self-hosted.

Follow the milestones in [ROADMAP.md](ROADMAP.md). Before a completed checkpoint, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Verify actual output, device layouts, error paths and privacy behavior. Record environment limitations and update [CHANGELOG.md](CHANGELOG.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [HANDOFF.md](HANDOFF.md). Use meaningful local Git commits and tags. Wait for explicit publication authorization.

## Phục hồi EVOLUTION

Ứng dụng 2.0.0, các phiên bản công cụ xem trong [bảng tra](docs/releases/TOOL_VERSIONS.md). Tag sản phẩm cục bộ v2.0.0-r1, nhánh bàn giao evolution/platform. Kiểm gói bằng [HANDOFF](HANDOFF.md). Đừng suy ra quyền ghi Git từ việc đọc API. Cần kiểm trigger trước thao tác remote được phép. Chạy `node scripts/check-docs.mjs` sau đổi tài liệu.

## Phiên bản và phạm vi

- Đọc [hướng dẫn công cụ](docs/development/TOOL_DEVELOPMENT.md) khi sửa hành vi. Mỗi ID có SemVer riêng. Giữ nguyên nếu chỉ định dạng, dịch hoặc tái cấu trúc tương đương. Sửa lỗi tương thích tăng patch, thêm khả năng tương thích tăng minor, phá hợp đồng tăng major kèm kế hoạch di chuyển. Công cụ mới bắt đầu ở 1.0.0.
- Xét tất cả ID dùng chung engine. Khai báo từng thay đổi hoặc giải thích rõ vì sao giữ nguyên với `npm run versions:review`. Không sửa lịch sử R11, không cộng lại sửa lỗi R12. Kiểm diff của catalog và bảng phiên bản. Build và CI chỉ kiểm tra. Không được tự đồng bộ bản công cụ, SDK hay extension với bản ứng dụng.
- Kiểm nhanh bằng `npm run test:tool -- word-frequency`, `npm run versions:check` và `npm run tool:validate` theo phạm vi. Các bước kiểm toàn bộ ở trên vẫn áp dụng. Thay đổi SDK cần `npm run plugin:test` và kiểm lại gói độc lập. Xem [sổ tay](docs/maintenance/MAINTAINER_PLAYBOOK.md).
- Gói JSON chỉ cho phép xử lý văn bản theo schema, không nạp mã tùy ý. Không đổi tag cũ. Chỉ thao tác Git cục bộ nếu chủ dự án chưa cho phép rõ hành động khác. Không đưa thư mục attachments, dữ liệu thử riêng tư hoặc token vào Git.

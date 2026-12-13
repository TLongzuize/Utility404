# Utility404 agent notes

## Khi bắt đầu một phiên

1. Đọc mục “Bắt đầu từ đây” trong [PROJECT_STATUS.md](PROJECT_STATUS.md) trước. Chỉ mở phần tương ứng trong [HANDOFF.md](HANDOFF.md) và tệp liên quan đến một việc ưu tiên. Nếu thiếu đầu vào, ghi PENDING và chuyển sang việc khả thi kế tiếp.
2. Kiểm nhánh, commit và thay đổi có sẵn bằng `git status -sb` và `git log -1 --oneline`. Với ZIP, đọc mục nhận diện trong HANDOFF. Giữ nguyên dữ liệu người dùng, tag và gói gốc. Sửa lỗi chặn R8 trên nhánh riêng.
3. Tái hiện bằng test nhỏ, sửa trong phạm vi đó rồi chạy lại. Nếu hết quota trước khi qua đủ các bước kiểm bên dưới, ghi rõ phần chưa chạy và để checkpoint mở.
4. Cuối mỗi phiên, cập nhật đầu PROJECT_STATUS bằng một ghi chú ngắn gồm ngày, việc và tệp đã đổi, lệnh thực sự chạy, số đạt/lỗi/bỏ qua, đường dẫn bằng chứng, blocker và việc kế tiếp. Cập nhật HANDOFF khi lệnh hoặc vị trí tệp thay đổi. Không cộng kết quả audit cũ vào phiên mới.

Preserve local-only processing, supported existing behavior, and original input files. Add only working catalog entries. Keep expensive processing off the UI thread whenever the browser API permits. Use the typed manifest and processor interfaces, retain output validation, and keep dependencies licensed and self-hosted.

Follow the milestones in [ROADMAP.md](ROADMAP.md). Before a completed checkpoint, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e`. Verify actual output, device layouts, error paths and privacy behavior. Record environment limitations and update [CHANGELOG.md](CHANGELOG.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [HANDOFF.md](HANDOFF.md). Use meaningful local Git commits and tags. Wait for explicit publication authorization.

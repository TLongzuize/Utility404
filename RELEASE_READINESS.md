# Utility404 v2.0.0 — EVOLUTION · v2.0.0-r2

**Ứng viên duyệt, chưa công bố.** Không dùng gói r1 sau khi CI WebKit phát hiện tranh chấp cập nhật và lỗi chọn nhầm màn hình trong kiểm thử. Đọc [chi tiết hai lỗi](AUDIT_REMEDIATION.md), [danh mục 130 phiên bản](docs/releases/TOOL_VERSIONS.md) và [bàn giao](HANDOFF.md). Mã chương trình 5cb6e12. Các gói có thêm biên bản, đối chiếu SHA sản phẩm trong RELEASE.json. Biên bản sau đóng gói nằm trong history.bundle và báo cáo riêng EVOLUTION-V2-R2-REPORT.md.

Chỉ nhánh evolution/platform được phép sao lưu. Kiểm thử host v2 trên GitHub Pages và Vercel bị chặn vì chưa có URL được duyệt. Phản hồi HTTPS R11 không chứng minh v2. Chưa có log Vercel riêng, Safari iPhone thật, Android thật, VoiceOver hoặc TalkBack. Đợi phê duyệt trước công bố.

## Phạm vi

139/139 Vitest đạt với Node 24.22.3. Bài riêng trên bốn trình duyệt đạt 8/8 sau bản sửa. Kiểm bản ứng dụng, SDK, phiên bản riêng, dữ liệu cũ, các lần nâng cấp và bản ZIP theo HANDOFF. Bộ 50 tiêu chí sau kiểm ở gates.json trong gói bằng chứng. Không cộng kết quả r1 vào lượt mới.

Giữ chặn mã tiện ích JS và Wasm bên ngoài. Web Locks có thể không khả dụng. Trình duyệt chỉ cung cấp nhất quán có giới hạn cho localStorage liên thẻ. Nếu có tranh chấp, đợi và kiểm lại phiên bản cùng quyền trước khi tiếp tục. OCR ảnh nhỏ, lệch chiều và dấu tiếng Việt cần đối chiếu bản gốc. Hiệu năng trên điện thoại còn cần thiết bị thực.

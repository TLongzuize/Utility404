# Utility404 v2.0.0 — EVOLUTION

**Local review only.** Bản ứng dụng 2.0.0 dùng mã ứng viên cục bộ v2.0.0-r1. Giữ nguyên v1.1.0-r1 và toàn bộ lịch sử. Không có công bố hay thay đổi triển khai. Đối chiếu HEAD, tag và SHA-256 theo [HANDOFF](HANDOFF.md). Dùng [danh mục](docs/releases/TOOL_VERSIONS.md) để kiểm phiên bản từng công cụ. Xem [điều tra trước đó](AUDIT_REMEDIATION.md) và [gói 1.1.0](docs/releases/EVOLUTION_VERIFIED.md) nếu cần truy nguyên.

## Phạm vi kiểm

Tại lúc đóng băng mã, 139 kiểm thử Vitest trong 16 tệp, kiểm kiểu, lint, định dạng, bản dựng, hợp đồng và kiểm SDK đều đạt. Các bước kiểm toàn bộ, đóng gói và phục hồi cần được đối chiếu với EVOLUTION-V2-REPORT.md và gates.json trong bộ bàn giao riêng sau khi đóng gói. Không lấy trạng thái 47/2/1 của bản trước làm kết quả v2.

Bản mới giữ schema Workflow, gói, offline và quyền ở 1. Không thực thi JavaScript hoặc Wasm nhập từ bên ngoài. Kiểm tính toàn vẹn không chứng minh danh tính tác giả. Các khóa liên thẻ cần Web Locks. Tệp tạm của thẻ khác có thể vẫn nằm trong RAM sau khi dừng lưu. Gói ngoại tuyến gắn với bản dựng, cần kiểm và cài lại sau cập nhật. Chuyển tên miền không tự mang theo dữ liệu. Lưu bản gốc và xuất workflow trước khi đổi nơi lưu trữ.

## Điều kiện còn thiếu

Các địa chỉ công khai GitHub Pages và Vercel vẫn khớp tệp R11. Chưa có URL v2 được phép kiểm hay log Vercel riêng. Cần kiểm HTTPS, phạm vi SW, cache nâng cấp, phiên bản, cài PWA và tải tệp đúng đường dẫn. Còn thiếu Safari trên iPhone, Android thật và trình đọc màn hình. Chủ dự án giữ quyền phát hành. GitHub API đọc được, Git từ môi trường này trả HTTP 403 khi thử quyền ghi. Không có thay đổi từ xa.

# Utility404 v2.0.0 — EVOLUTION

**Local review only.** Bản ứng dụng 2.0.0 dùng mã ứng viên cục bộ v2.0.0-r1. Giữ nguyên v1.1.0-r1 và toàn bộ lịch sử. Không có công bố hay thay đổi triển khai. Đối chiếu HEAD, tag và SHA-256 theo [HANDOFF](HANDOFF.md). Dùng [danh mục](docs/releases/TOOL_VERSIONS.md) để kiểm phiên bản từng công cụ. Xem [điều tra trước đó](AUDIT_REMEDIATION.md) và [gói 1.1.0](docs/releases/EVOLUTION_VERIFIED.md) nếu cần truy nguyên.

## Phạm vi kiểm

Tại lúc đóng băng mã, 139 kiểm thử Vitest trong 16 tệp, kiểm kiểu, lint, định dạng, bản dựng, hợp đồng và kiểm SDK đều đạt. Chạy Playwright với 2 worker trên Chromium, Pixel 7 giả lập, Firefox và WebKit, 76/76 ở mỗi cấu hình, không bỏ qua hoặc chạy lại để tính số đạt. Đã kiểm 1.122 bố cục và 40 lượt axe. Tám lượt có nội dung cần xem thêm về độ tương phản. Đo bổ sung trên 16 vùng chữ của trang chủ và cài đặt cho thấy các mẫu đều đạt ngưỡng tương ứng. Không chứng nhận toàn bộ WCAG. Các bước kiểm đóng gói và phục hồi cần được đối chiếu với EVOLUTION-V2-REPORT.md và gates.json trong bộ bàn giao riêng sau khi đóng gói. Không lấy trạng thái 47/2/1 của bản trước làm kết quả v2.

Bản mới giữ schema Workflow, gói, offline và quyền ở 1. Không thực thi JavaScript hoặc Wasm nhập từ bên ngoài. Kiểm tính toàn vẹn không chứng minh danh tính tác giả. Các khóa liên thẻ cần Web Locks. Tệp tạm của thẻ khác có thể vẫn nằm trong RAM sau khi dừng lưu. Gói ngoại tuyến gắn với bản dựng, cần kiểm và cài lại sau cập nhật. Chuyển tên miền không tự mang theo dữ liệu. Lưu bản gốc và xuất workflow trước khi đổi nơi lưu trữ.

## Điều kiện còn thiếu

Các địa chỉ công khai GitHub Pages và Vercel vẫn khớp tệp R11. Chưa có URL v2 được phép kiểm hay log Vercel riêng. Cần kiểm HTTPS, phạm vi SW, cache nâng cấp, phiên bản, cài PWA và tải tệp đúng đường dẫn. Còn thiếu Safari trên iPhone, Android thật và trình đọc màn hình. Chủ dự án giữ quyền phát hành. Đã xác nhận lại quyền Git sau lỗi HTTP 403 và đẩy checkpoint 2efb158 vào evolution/platform. Không đổi main, không đẩy tag. Workflow Verify chạy độc lập. GitHub Pages chỉ triển khai qua workflow_dispatch và vercel.json loại nhánh sao lưu khỏi triển khai tự động.

## Kết quả trước khi đóng gói

Bản dựng từ 2efb158 cũng được tái tạo với cả hai biến cache-dir đặt trong môi trường. Chạy đúng installCommand và buildCommand trong vercel.json, không xuất hiện cảnh báo cache-dir và install-scripts trong lần mô phỏng. Tất cả 346 tệp sản xuất khớp build kiểm trình duyệt. Vẫn có cảnh báo Vite khi tách nhánh Node của Tesseract khỏi bản trình duyệt.

Bộ ngoại tuyến Chromium xử lý mẫu cho 130/130 ID, kiểm phiên bản UI và 133 tệp tải. Độ sâu kiểm khác nhau, từ cấu trúc định dạng đến byte và pixel. Sáu lượt Firefox WebM 1 FPS và sáu lượt WebKit VFR bổ sung đều đạt. Ghép hai PDF ảnh 15 MiB khi thiếu gợi ý bộ nhớ đạt trên Chromium, Firefox và WebKit.

scripts/ocr-quality.mjs đo 57 tình huống, 35 khớp từng ký tự. Cả ba mẫu tiếng Việt tối không đều trước đó không trích được chữ, sau sửa đều đúng. Mẫu tiếng Anh và Việt cùng ảnh nhận nhầm “học” thành “hoc”. Ảnh xoay ngang cần bước xoay trước nhận dạng. Số liệu theo tình huống trong báo cáo riêng. Xem lại dấu và số trước khi dùng.

Kiểm toàn bộ GitHub Pages và Vercel với v2 vẫn bị chặn. Chưa được phép triển khai. Bộ 50 tiêu chí sau đóng gói nằm trong báo cáo và gói bằng chứng riêng. Bản bàn giao trong history.bundle có thêm biên bản sau quá trình này.

# Xưởng trên đồi · Utility404 Studio

## R6 · Bộ biểu tượng dùng chung

R6 dùng mã công cụ để chọn cùng một biểu tượng trên trang chủ, danh mục, kết quả tìm kiếm, danh sách yêu thích, mục gần đây, trang công cụ, quy trình và không gian làm việc. Mười nhóm có hình dáng và bảng màu riêng. Trong từng nhóm, dấu hiệu ở giữa mô tả tác vụ cụ thể. Tám mục điều hướng cũng dùng hình pixel. Các nút thao tác nhỏ dùng màu chữ của nút để giữ độ tương phản khi đổi giao diện.

Một tệp SVG nội bộ chứa 139 biểu tượng. Khi kiểm trên Chromium, cả 121 công cụ đều có hình vẽ khác nhau trong mỗi chế độ sáng và tối. Tệp SVG tăng từ 1.059 lên 7.357 byte khi nén gzip. Gỡ Lucide giúp phần JavaScript khởi động giảm 4.944 byte khi nén gzip. Các số liệu từ phần tiếp theo ghi lại lần đối chiếu R4 với R5. Kết quả kiểm tra R6 có trong [trạng thái dự án](../../PROJECT_STATUS.md).

## Mốc đối chiếu

Nhánh `redesign/utility404-studio` tách trực tiếp tại tag `v1.0.0-r4` (`f95aaf3d8d23500e597659d8dccafcbe784bbdab`). ZIP nguồn có SHA-256 `dee80ea838e54e326e7e59ff7b81098eb326ea2717f1cc654b5a5a99e3c9d0a7`. Đã so bản dist với Web/PWA R4 giải nén, trùng toàn bộ tệp phục vụ ứng dụng. Gói có thêm RELEASE.json. Chạy server tĩnh, chụp trước khi sửa UI ở 1440×900 và 390×844, EN sáng và VI tối.

R4 cho mở nhanh bốn tác vụ hoặc nhập từ khóa → Enter → chọn thẻ → chọn tệp hoặc dán văn bản → chỉnh tham số → chạy → xem kết quả rồi tải hoặc chuyển tệp. Bảng lệnh mở trực tiếp bằng Ctrl/⌘ K. Hai vùng tìm và hai bản của cùng bốn lối tắt cạnh banner tranh nhau sự chú ý. Trên điện thoại thẻ nhiều dòng lặp loại tệp và trạng thái, hai cột mau hết chỗ. Ở 390 px ô chọn bước cắt mất phần cuối. Tên tệp trong danh sách bị rút gọn. Lần đầu vào danh mục rất khó quét các cặp định dạng.

## Bốn phác thảo trước khi chọn

Mỗi cặp tương ứng máy tính bên trái và điện thoại bên phải.

~~~text
A  Bàn lệnh · than chì, chữ mono, không tranh
 ┌─────────────────────────────┐   ┌────────────┐
 │ 404   > định dạng json    ↵ │   │ 404  > ... │
 ├──────────┬──────────────────┤   │ gợi ý 1    │
 │ kết quả 1│ đầu vào │ đầu ra │   │ gợi ý 2    │
 │ kết quả 2│         │        │   ├────────────┤
 │ gần đây  │       chạy ↵     │   │ chạy    ↵  │
 └──────────┴──────────────────┘   └────────────┘

B  Áp phích xưởng in · giấy ngà, chữ đen lớn, mảng màu phẳng
 ┌─────────────────────────────┐   ┌────────────┐
 │ U404    Danh mục    Tìm    │   │ U404   Tìm │
 ├─────────────────┬───────────┤   ├────────────┤
 │ 01   ẢNH  ◩     │ 02   TỆP  │   │ 01  ẢNH  ◩ │
 ├───────────┬─────┴───────────┤   │ 02  TỆP  ⬡ │
 │ 03  PDF   │ 04   VĂN BẢN    │   │ 03  PDF  ▨ │
 └───────────┴─────────────────┘   └────────────┘

C  Xưởng trên đồi · cây lá, tranh pixel ngày/đêm, chữ sans
 ┌──────┬──────────────────────┐   ┌────────────┐
 │ 404  │ Vị trí   Riêng tư VI │   │ ☰ 404 VI ◑ │
 │ Thư  │ Tiêu đề   ☁   /\    │   │  Tiêu đề  │
 │ viện │ [Tìm ngay]  /⌂ \    │   │ [Tìm]  ⌂  │
 │      ├──────────────────────┤   │ □  ★  □  ★ │
 │ Nhóm │ □ ★   □ ★   □ ★  □ ★ │   │ □  ★  □  ★ │
 └──────┴──────────────────────┘   └────────────┘

D  Dây chuyền · xanh kỹ thuật, sơ đồ nối, bắt đầu bằng tệp
 ┌─────────────────────────────┐   ┌────────────┐
 │ 404   Tệp    Quy trình   ⌕  │   │ 404   ⌕    │
 ├────────┬─────────┬──────────┤   │ + Chọn tệp │
 │ Thả tệp│ Bước 1  │ Kết quả  │   │ ↓ Gợi ý    │
 │  +  ───┼─→  +  ──┼─→  Tải   │   │ ↓ Kết quả  │
 │        │ Bước 2  │          │   │       Tải  │
 └────────┴─────────┴──────────┘   └────────────┘
~~~

| Hướng | Bản sắc | Tìm đúng | Màn hẹp | Dễ đọc | Dùng lâu | Tải nhẹ | Tổng |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 3 | 5 | 3 | 4 | 4 | 5 | 24 |
| B | 5 | 3 | 4 | 4 | 3 | 4 | 23 |
| C | 5 | 5 | 5 | 5 | 5 | 4 | 29 |
| D | 4 | 3 | 3 | 4 | 4 | 4 | 22 |

Điểm thiết kế chủ quan trên 5. Chọn C vì phân biệt rõ nơi khám phá và nơi tập trung xử lý. Một tranh tĩnh cho Home, bảng lệnh từ A và thứ tự đầu vào → đầu ra từ D. Dùng màu rừng cho hành động, icon riêng theo tác vụ, khoảng cách theo bội số 4, chữ Inter nội bộ có dấu tiếng Việt. Bản tối giữ ánh đèn trong xưởng và giảm độ sáng nền. Không chạy hoạt ảnh nền hay tải tài nguyên bên ngoài.

## Bản chạy và những lần chỉnh

- Trang chủ có ô tìm trực tiếp, tám tác vụ phổ biến và nút đánh dấu trên mỗi thẻ. Gõ “gộp pdf”, “gop pdf” hoặc “merge pdf” đều tìm được cùng công cụ khi dùng giao diện tiếng Anh. Gõ “json formatter” ở giao diện tiếng Việt và đổi nhóm vẫn giữ bộ lọc. Danh mục cho biết định dạng vào và ra. Bảng lệnh hỗ trợ phím tắt, phím mũi tên và Escape.
- Ảnh lần đầu trên điện thoại cho thấy ô tìm che ngôi nhà. Đặt ô tìm bên dưới chủ thể, rút ngắn phần dẫn và chuyển sang thẻ chỉ có tên với biểu tượng khi chiều rộng bị hạn chế. Giữ một cột ở khung cực hẹp. Giao diện sáng dùng tranh ban ngày, giao diện tối dùng cảnh đêm. Hai tranh tĩnh, logo và các biểu tượng pixel đều là tài nguyên gốc, không cần kết nối ra ngoài.
- Ở màn công cụ, đánh số vùng đầu vào và kết quả, giữ trạng thái hủy, thử lại, xem từng kết quả và xuất theo lô. Tên tệp dài được xuống dòng. Không gian tệp hiển thị số đã chọn và trạng thái lưu. Người bị từ chối quyền lưu có thể tải bản tạm. Trình tạo quy trình cho phép chuyển nhanh đến từng bước, thay công cụ trong danh sách cho phép và xác nhận trước khi xóa bản lưu. Bản nháp đang mở được giữ lại.
- Ở mức chữ 200%, lần đo đầu ghi nhận 32 bố cục có nhãn bị cắt. Thu phần thương hiệu về biểu tượng theo bề ngang còn lại, chuyển lưới sang một cột và để nhãn xuống dòng. Firefox đo ô chọn trong Cài đặt là 23,99997 px. Tăng lên 26 px và đặt chiều cao tối thiểu của cả nhãn là 44 px. Giữ nguyên ngưỡng kiểm thử.
- Ba trong bốn cấu hình từng không hiện được biểu tượng sau khi tắt mạng, dù đã lưu tệp SVG. Trình duyệt có thể gửi cả mảnh định danh như `#pdf` vào khâu đối chiếu URL. Service worker bỏ phần này khi so đường dẫn với danh sách tài nguyên của bản dựng. Vẫn chỉ xử lý GET trong phạm vi ứng dụng. Ca hồi quy kiểm cả kích thước hình thực sự vẽ sau khi tải lại ngoại tuyến.
- Kiểm điểm ảnh ở phần axe yêu cầu rà thủ công cho thấy dấu nặng trong “bạn” và dấu trong “mất” có thể chạm nhau. Tăng chiều cao dòng tiêu đề riêng cho tiếng Việt từ 1,12 lên 1,30. Đo lại ranh giới hai dòng với DOM Range. Bổ sung kiểm tra này vào bộ đo bố cục. Không sửa các assertion gốc.
- Giữ nguyên các bộ xử lý, định dạng dữ liệu, khóa lưu trữ, phiên bản 1.0.0, lược đồ liên kết và 121 mục ổn định của R4. Bài kiểm danh mục mới so khớp toàn bộ mô tả và tên trường trong cả hai ngôn ngữ. JWT là từ viết tắt chung.

## Cách đọc bằng chứng

Ảnh chụp từ Chromium ở đầu mỗi trang, đã đợi phông chữ và ảnh. Cặp ảnh dùng cùng cấu hình và chặn service worker để không lệ thuộc trạng thái cài. Vì vậy ảnh màn công cụ có thể báo chưa rõ khả năng ngoại tuyến. Kiểm ngoại tuyến riêng dùng service worker đang hoạt động, tắt mạng thật trong browser context và tải lại. Mở `compare.html` trong thư mục ảnh để xem từng cặp hoặc xem tài liệu PDF 16 trang. Xem [hướng dẫn kiểm lại](../../HANDOFF.md) để tái tạo các phép đo.

Bộ đo mở rộng gồm 15 đường dẫn, 24 kích thước từ 280 đến 2560 CSS px và sáu cấu hình bổ sung, cho cả EN sáng và VI tối. Thử khung ngang, khung thấp 360×280, chia đôi cửa sổ, tăng chữ gốc 200%, forced colors và giả lập khoảng chừa màn hình bằng biến CSS. Chỉ bộ đo hình học cho phép chèn CSS thử nghiệm. Axe, ứng dụng và E2E dùng CSP bình thường. Kiểm bàn phím gồm skip link, thứ tự Tab, xác nhận và hủy thao tác, trả focus, tìm kiếm trong hộp thoại 320×310. Axe chỉ quét nhóm quy tắc WCAG 2 A, 2 AA, 2.1 AA và 2.2 AA đã chọn. Kết quả chỉ áp dụng cho màn hình và trạng thái đã chạy.

Các phép thử cũ 204 E2E, 106 unit/integration và 20 lượt WebKit là số liệu theo brief R4. Chúng được tách khỏi kết quả chạy mới. R4 Web/PWA được giải nén từ ZIP có SHA-256 `61cbc36a8daf39962919c35545a2a8bd613121504fe3e9590d75c66e72e7f874`. Cập nhật đổi cache theo bản dựng. Sau khi kích hoạt, cài lại gói PDF tùy chọn trước khi dùng PDF ngoại tuyến. Workflow v1 và dữ liệu đã lưu của Không gian tệp nằm ngoài cache này.

## Kiểm chứng bản Studio

Kết quả chạy ngày 12 tháng 12 năm 2026 trên Debian 13 x64, giới hạn 2 CPU và 8 GiB RAM, Node 24.22.3, npm 11.19.1. Dùng Playwright headless với cấu hình của repo. Máy có thư viện đồ họa bổ sung trong cache Playwright. Đặt `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` để bỏ kiểm tra thư viện hệ thống của trình khởi chạy. Cả ba engine thực sự đã mở và xử lý tệp.

| Cấu hình | E2E đạt | Lỗi | Bỏ qua | Nâng cấp R4 sang dist |
|---|---:|---:|---:|---:|
| Chromium 159.0.8154.6 | 55 | 0 | 0 | 1/1 |
| Chromium, Pixel 7 giả lập, 412×839, cảm ứng | 55 | 0 | 0 | 1/1 |
| Firefox 159.0 | 55 | 0 | 0 | 1/1 |
| WebKit 27.2 Linux | 55 | 0 | 0 | 1/1 |

- Cài sạch, lint, typecheck, build và 107/107 unit/integration đều đạt. npm audit báo 0 lỗ hổng đã biết. npm có cảnh báo chính sách script cài đặt của ExifReader. Không cấp thêm quyền chạy script.
- Bộ trình duyệt trên là lần chạy cuối sau khi sửa giãn dòng. Lần đầu có một lỗi Firefox ở ô chọn. Ca này đạt 3/3 lượt thử riêng sau khi sửa. Dừng lần chạy trung gian khi phát hiện lỗi dấu tiếng Việt để dựng lại và chạy toàn bộ từ đầu. Các lần thử trung gian không được cộng vào tổng.
- Bộ WebKit nối tiếp đạt 20/20 lần chạy MP4 VFR riêng. Ở 0,75 s, pixel giữa PNG tải xuống luôn là RGBA `[253,0,0,255]`. Có kiểm WebM 1 FPS, 0,999 và 1 s, tua lặp, ảnh ghép 2 và 6 ô, hủy và giải phóng bộ giải mã. CSV kiểm byte tải xuống từ tool và workflow, cả trường nhiều dòng, số mũ nhỏ, số nguyên dài và số âm. Kiểm xóa và lưu quy trình ở hai tab.
- Luồng từ Home tới đổi kích thước ảnh rồi lưu vào Workspace cho PNG đúng kích thước và tệp tải lại giống từng byte. Lô 4 ảnh có 2 tệp lỗi, ZIP chỉ chứa 2 PNG hợp lệ. Kiểm PDF và ZIP thực qua quy trình nhiều bước. Khi nâng cấp, mở lại workflow, so byte tệp đã lưu, chạy JSON khi tắt mạng, cài lại gói PDF và dựng trang PDF ngoại tuyến. Báo cáo kiểm ZIP sau commit nằm cạnh gói.
- Chromium đạt 160/160 bố cục gốc và 900/900 bố cục mở rộng. Mở 121 màn công cụ ở 320 px VI tối và 1366 px EN sáng cho 242/242 lần khớp tiêu đề, không tràn ngang, tâm nút chạy không bị che khi cuộn. Đây là kiểm tra bố cục trên toàn danh mục. Đầu ra được kiểm theo nhóm và kịch bản.
- 32 lượt axe trên 8 màn hình, 4 tổ hợp chiều rộng, ngôn ngữ và giao diện, không có vi phạm tự động. Với các mục tương phản cần kiểm riêng, lấy màu nền dưới nét chữ khi ẩn chữ, so với màu CSS và rà phím ký hiệu trong Cài đặt. Tỷ lệ thấp nhất ở bốn cấu hình là 4,98 trên tiêu đề lớn, 5,32 ở chữ gợi ý và 6,61 trên phím ký hiệu. Đây là kiểm tra mẫu, chưa có chứng nhận WCAG.

## Chi phí và tốc độ

Dùng Chromium qua HTTP cục bộ không nén, tắt service worker để so cache HTTP. Cấu hình chậm 390×844, CPU chậm 4 lần, độ trễ 40 ms, tải xuống 750.000 B/s, tải lên 250.000 B/s, V8 old space 128 MiB. Giới hạn V8 không giới hạn mọi vùng nhớ của trình duyệt. Dung lượng tệp được tách khỏi số byte đo khi truyền.

| Đại lượng | R4 | Studio |
|---|---:|---:|
| JS đầu vào gzip, byte | 101.221 | 103.880 |
| CSS đầu vào gzip, byte | 7.368 | 9.830 |
| Phông chữ trên Home EN sáng, byte | 70.544 | 48.256 |
| Ảnh, logo và biểu tượng Home EN sáng, byte | 23.172 | 16.087 |
| Mở mới, tổng byte truyền ở cấu hình chậm | 449.947 | 439.449 |
| Mở lại, tổng byte truyền ở cấu hình chậm | 25.344 | 18.615 |
| Vẽ nội dung đầu tiên khi mở mới, ms | 896 | 904 |
| Trang chủ có phông, tranh và hai khung vẽ, mở mới, ms | 1.083 | 1.030 |
| Cùng phép đo khi mở lại, ms | 294 | 278 |
| Điền “image resizer” rồi Enter tới thẻ trong danh mục, ms | 151,9 | 153,8 |

Các dòng về truyền và thời gian là trung vị 5 lượt mỗi bản, đổi thứ tự R4 và Studio xen kẽ. Dữ liệu tìm song ngữ và CSS tăng tổng JS/CSS gzip 5.121 byte. Bỏ phông tiêu đề riêng và dùng tranh pixel nhỏ hơn giúp giảm tổng lượng tải lần đầu. Các gói nặng vẫn nạp theo nhu cầu.

Đo bằng script benchmark gốc, 3 lượt mỗi bản, trung vị tới tiêu đề desktop là 139,9 → 127,5 ms khi mở mới và 63,9 → 72,1 ms khi mở lại. Trên cấu hình chậm, tiêu đề mở mới là 938,6 → 1.094,3 ms và lô 6 WebP là 430,3 → 629,4 ms. Vì chênh lệch lớn, chạy thêm 5 lượt xen kẽ trên cùng máy và kiểm PNG 400×300 thực tải về. Trung vị tương ứng là 971 → 1.004 ms và 429 → 433 ms. Độ chậm lớn của lượt đo rời không lặp lại ở mức tương tự. Thời gian đo thay đổi theo tải máy, chưa thể suy rộng sang thiết bị thật.

## PENDING

Kiểm trên Safari iPhone, iPad và macOS, Chrome Android thật, bàn phím ảo, vùng an toàn khi cài PWA trên máy thật, VoiceOver, TalkBack và NVDA. Còn cần xác minh header, đường dẫn, tải tệp, cài đặt và cập nhật trên host HTTPS được duyệt. Codec và giới hạn lưu trữ phụ thuộc máy. Xác nhận tên thương hiệu và xin chủ dự án duyệt trước khi công khai hoặc triển khai.

# Utility404 v2.0.0-r2 · Kết quả kiểm 14/12/2026

**CONDITIONAL GO cho duyệt ứng viên tại máy.** Mã sản phẩm `f4375e0b01530aa753a19f785c5de5acddb2946c`, nhánh bàn giao `evolution/platform`. Mã thực thi, CI và kiểm thử ở `5cb6e12ddb023bf34a14b281999ff3e50d582ef2`. Sau mốc này chỉ có tài liệu. Tag sản phẩm giữ cục bộ. Xem [50 điều kiện](../../RELEASE_READINESS.md), [20 phát hiện và hai lỗi WebKit](../../AUDIT_REMEDIATION.md), [phiên bản](TOOL_VERSIONS.md) và [cách phục hồi](../../HANDOFF.md).

## Mức độ kiểm

- R1 được giữ làm lịch sử. Lượt chạy 49265028189 trước sửa có 298/300, lỗi ở WebKit. Đối chứng tranh chấp cùng ID cho 4/200 lần ghi kép khi xếp hàng. Với cách từ chối nếu khóa đang bận, 200/200 lượt chồng thao tác chỉ có một bên ghi. Hai ca đích đạt 8/8. Không suy ra tính giao dịch của localStorage trên mọi trình duyệt.
- Node 24.22.3, npm 11.19.1. Cài sạch, định dạng, lint, TypeScript, build, kiểm hợp đồng và phiên bản, npm audit 0 cảnh báo lỗ hổng đã biết. Vitest đạt 139/139. E2E có hai worker và không tăng số lần thử. WebKit cần bổ sung libGLESv2 trên máy này. Đã kiểm trực tiếp pixel video, tiếng Việt trong PDF, nội dung ZIP và CSV, mã hóa, lỗi dữ liệu, hủy và thử lại.
- Chạy bộ đầy đủ với R11. Bộ nâng cấp riêng dùng ZIP Web/PWA đã giải nén từ R11, R12 và 1.1.0-r1 sang R2. Xác nhận byte Workspace, workflow v1, cài đặt, chạy ngoại tuyến, cài lại gói PDF và quyền tiện ích đã tắt khi có. Các cột ghi theo từng bộ, không cộng trùng.

| Môi trường | Playwright | Lỗi | Bỏ qua | Nâng cấp riêng | Tiện ích gói | Mẫu công cụ offline trên ZIP |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium 159 | 76 | 0 | 0 | 3/3 | 4/4 | 130/130 |
| Pixel 7 giả lập | 76 | 0 | 0 | 3/3 | 4/4 | 130/130 |
| Firefox 159 | 76 | 0 | 0 | 3/3 | 4/4 | 130/130 |
| WebKit 27.2 | 76 | 0 | 0 | 3/3 | 4/4 | 130/130 |

GitHub Actions Verify [49328736325](https://github.com/TLongzuize/Utility404/actions/runs/49328736325) tại 5cb6e12 đạt 139 Vitest, 300 E2E, 130 mẫu và 133 tệp tải. CI không có biến đường dẫn gói R11 nên thiếu bốn ca nâng cấp so với ma trận cục bộ. Đây là bằng chứng cho mã chạy. Commit tài liệu có lượt CI riêng.

**MEDIA-02 · FAIL trong lượt bổ sung.** Firefox 159 trên Web/PWA ngoại tuyến khi đồng thời chạy các bộ kiểm khác đạt 129/130 và 132 lần tải. Trong video-thumbnails, bộ kiểm chờ kết quả hoặc cảnh báo rồi không tìm thấy nút tải. Log đầu ghi AssertionError ở dòng 256, thiếu nội dung cảnh báo và sự kiện tua. Khi chạy riêng toàn bộ danh mục trên cùng ZIP, Firefox đạt 130/130 và 133 lần tải. Bài đích chạy 16 lần từ tệp audit-red-blue.webm, kiểm pixel trung tâm của 128 ô trên PNG. Đã thử thêm 12 lần theo thứ tự xem thông tin video, lấy một khung, tạo bảng ảnh. Cả 28 PNG đều có bốn ô đỏ rồi bốn ô xanh. Trong 96 lần tua có ghi thời điểm đặt vị trí, dấu thời gian khung mới khớp vị trí phát. Xem ff-order.log và ff-pixels.log. Bộ kiểm 1 FPS của Firefox cũng đạt 6/6. Không đổi mã bộ giải mã, không tăng timeout hoặc số lần retry. Chưa chứng minh được nguyên nhân hay mối liên hệ với lỗi 0,5 giây trong lịch sử. Giữ mở mục này trước khi xét Stable. Xem ff-concurrent.log, ff-concurrent.json, ff-probe.log và site-firefox.json.

- 1.122 bố cục và 40 lượt axe trong Chromium. Đo thêm 16 vùng tương phản. So 20 cặp ảnh, thao tác chạm giả lập ở chiều rộng 320 px, tệp tên dài và 2.500 dòng JSON, so byte tải xuống. Không suy ra chứng nhận WCAG. Thử thêm video Firefox và WebKit mỗi bên 6/6.
- So từng byte 306 tệp Git trong ZIP nguồn. Dựng lại từ ZIP sạch, bản dùng lệnh vercel.json và hai bộ cài đều khớp 346 tệp của bản kiểm. Máy chủ trong gói tự lưu trữ trả đúng 692 phản hồi tại hai đường dẫn cục bộ. Bốn trường hợp metadata sai hay thiếu ZIP bị từ chối. SDK giải nén dựng lại cả bốn tiện ích trùng byte. Diễn tập bảo trì 17 thao tác hợp lệ, 9 từ chối đúng.
- Giữ nguyên R12 cùng năm ZIP gốc. Các địa chỉ công khai đã đối chiếu ở R11. Còn thiếu URL và log host v2 được duyệt, Safari iPhone, Android thật và trình đọc màn hình. Chưa phê duyệt phát hành.

## Tệp dưới release/v2.0.0-r2

| Tệp | Byte | SHA-256 |
| --- | --- | --- |
| utility404-web-pwa-v2.0.0.zip | 10,077,016 | `cd8af1db11723c80351444c0921912c2d8a47a0c3622f4d5f12c56ba35fa77f8` |
| utility404-self-hosted-v2.0.0.zip | 10,084,775 | `d1d1138cab3a90eee4b3194ef16f4bea46951086a72c637a4490ab887949c8e6` |
| utility404-source-v2.0.0.zip | 1,843,658 | `2f4057e68973c1116262eb34d5e33ce8f3e6f36a400938409bdb49abe2bc5ba2` |
| utility404-offline-pdf-v2.0.0.zip | 3,509,749 | `b4025dfbc2ef9535814c00c5a66ca746b957bcb5e8823af29b2337392073dafe` |
| utility404-offline-ocr-eng-v2.0.0.zip | 4,414,846 | `dd61458f3d8898898d74573b2ce8216cc7435c84be812fb48efc8598d136ce26` |
| utility404-offline-ocr-vie-v2.0.0.zip | 2,891,392 | `b3dad52661c1ddb43178c35198c602fda34723906c2dd023d1a3e6a127a931fc` |
| utility404-offline-all-v2.0.0.zip | 9,698,797 | `d32123da41b7e6b105eef21e0ea5cdc57547f55650a6ec530d8504505ece0714` |
| developer/utility404-plugin-sdk-v1.0.0.zip | 13,244 | `8dcedda9dcfad813fcd63d853fb2132e70853b670099075ec7df9df2bfafd976` |
| developer/forge404.agenda-1.0.0.u404plugin | 493 | `cbda6133ab7b28dcc23fd9d52202a27d8e3771ec698013935e4d67f94bc76a95` |
| developer/forge404.clean-list-1.0.0.u404plugin | 510 | `ac131b18e22987eefa7023a923d5b64e9cc8e11534ea64c9fad763b5d47b557b` |
| developer/forge404.fraction-1.0.0.u404plugin | 505 | `e98a32153b25ab4c3483757cd840b10631dc222102ded1064852310312f13f97` |
| developer/forge404.json-lines-1.0.0.u404plugin | 509 | `fb0d4ef8f6b4f0f22d8bb57647d7cabf7a4488e03ef32d23c2a46bcf82ba7645` |

## Số đo và giới hạn

Các trung vị thời gian tính bằng ms. Trình duyệt Chromium headless trên Linux, hạn mức CPU tương đương 2 lõi, bộ nhớ cgroup 8 GiB. Mỗi cấu hình đo hai đợt, mỗi đợt ba mẫu. Số R11 và 1.1 lấy từ các lượt tham chiếu trước trên cùng máy. R2 dùng bản dựng trực tiếp rồi bản Web/PWA giải nén. Các lượt không xen kẽ ngẫu nhiên. Cold đo tới khi tiêu đề hiện trên lần mở mới, warm là mở lại trong cùng ngữ cảnh. Đo bằng cache HTTP, tắt service worker riêng cho phép đo. Cấu hình di động hạ tốc CPU 4 lần, độ trễ 40 ms. Dữ liệu dưới đây là đo ở máy chạy test.

| Bản | JS chính, byte | JS gzip, byte | CSS gzip, byte | Byte tải lạnh |
| --- | --- | --- | --- | --- |
| R11 | 317941 | 99708 | 10006 | 498461 |
| 1.1.0-r1 | 335551 | 105229 | 10203 | 523245 |
| 2.0.0-r2 | 337718 | 105927 | 10559 | 527269 |

| Bản | Cấu hình | Cold | Warm | 6 ảnh | 5 MP | PDF đầu | PDF lại | Khoảng khung lớn nhất |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R11 | Desktop | 158.6 | 87.7 | 248.2 | 234.9 | 344.1 | 339.1 | 150.0 |
| R11 | Giả lập | 1215.3 | 381.5 | 485.8 | 388.6 | 2006.3 | 452.0 | 250.1 |
| 1.1.0-r1 | Desktop | 162.6 | 78.8 | 162.2 | 244.6 | 336.9 | 339.6 | 49.9 |
| 1.1.0-r1 | Giả lập | 1248.4 | 273.0 | 446.4 | 318.8 | 1989.1 | 415.9 | 233.4 |
| 2.0.0-r2 | Desktop | 187.2 | 91.5 | 257.4 | 258.3 | 364.7 | 350.6 | 133.3 |
| 2.0.0-r2 | Giả lập | 1229.2 | 405.5 | 489.9 | 453.4 | 2047.2 | 720.2 | 183.3 |

So với 1.1, JS chính gzip chênh +698 byte. So với R11 chênh +6219 byte. OCR tải theo nhu cầu. Trên cấu hình di động giả lập, trung vị từng đợt của v2 cho ảnh 5 MP là 374.7 và 475.5 ms. PDF chạy lại là 497.4 và 943.0 ms. Trung vị PDF chạy lại của sáu mẫu tăng từ 452,0 ms trên R11 lên 720,2 ms trên R2 ở cấu hình này. Hai đợt R2 chênh lệch lớn dù mã xử lý PDF không đổi từ 1.1. Chưa tách được chi phí ứng dụng khỏi biến động môi trường. Giữ mở PERF-01 để thu trace trên điện thoại tầm trung. Sáu mẫu chưa đủ để xác định tốc độ trên máy thực.

Desktop ghi nhận heap chính tối đa 9.9 MiB, worker 4.3 MiB và PSS cao nhất trong các mẫu trước/sau 306.0 MiB. Giả lập ghi nhận heap chính tối đa 10.0 MiB, worker 3.9 MiB và PSS cao nhất trong các mẫu trước/sau 274.9 MiB. PSS tính cả phần dùng chung theo tỷ lệ. Các điểm đo có thể bỏ lỡ đỉnh ngắn, bộ giải mã hoặc GPU. Không cộng các bộ đếm thành bộ nhớ thực của trang.

### Danh mục tổng hợp

| Cấu hình | Số mục | Tạo Map và kiểm ID | Tìm kiếm | Lọc | Dựng liên kết | Focus |
| --- | --- | --- | --- | --- | --- | --- |
| desktop | 121 | 0.00 | 0.20 | 0.00 | 2.20 | 0.10 |
| desktop | 300 | 0.00 | 0.50 | 0.00 | 5.50 | 0.10 |
| desktop | 500 | 0.00 | 0.30 | 0.00 | 12.50 | 0.20 |
| desktop | 1000 | 0.10 | 0.80 | 0.00 | 18.80 | 0.10 |
| mobile-emulation | 121 | 0.00 | 0.80 | 0.00 | 5.80 | 0.10 |
| mobile-emulation | 300 | 0.00 | 1.80 | 0.00 | 11.70 | 0.00 |
| mobile-emulation | 500 | 0.00 | 1.80 | 0.00 | 19.40 | 0.00 |
| mobile-emulation | 1000 | 0.10 | 5.00 | 0.00 | 51.10 | 0.10 |

Đây là đo danh mục sinh tạm, tìm kiếm thật và liên kết DOM đơn giản. Giá trị 0 phản ánh độ phân giải đồng hồ. Không mô phỏng chi phí của 1.000 bộ xử lý thật.

### Độ chính xác OCR

57 ca trên Chromium, Firefox và WebKit. Đối chiếu NFC với tham chiếu độc lập. CER là số thao tác sửa ký tự chia số ký tự chuẩn. WER áp dụng tương tự cho từ. Bảng lấy trung bình tỷ lệ theo ca, tính cả mẫu rỗng. Tỷ lệ có thể trên 100% khi kết quả chèn nhiều chữ thừa.

| Mẫu | Số ca | Khớp hoàn toàn | CER | WER |
| --- | --- | --- | --- | --- |
| Bản in sạch | 6 | 6 | 0.00% | 0.00% |
| Chữ nhỏ | 6 | 0 | 14.20% | 38.43% |
| Xoay ngang chưa sửa | 6 | 0 | 191.31% | 334.03% |
| Nhận dạng với hai ngôn ngữ | 6 | 6 | 0.00% | 0.00% |
| Xoay lại qua workflow | 6 | 6 | 0.00% | 0.00% |
| Mờ vừa | 6 | 6 | 0.00% | 0.00% |
| Chiếu sáng không đều | 6 | 3 | 1.16% | 5.56% |
| Phóng to ảnh nhỏ | 6 | 2 | 12.37% | 37.27% |
| Ảnh chụp màn hình | 3 | 3 | 0.00% | 0.00% |
| Hai ngôn ngữ cùng ảnh | 3 | 0 | 1.28% | 5.88% |
| PDF quét hai trang khác nhau | 3 | 3 | 0.00% | 0.00% |

Khớp hoàn toàn 35/57, so với 32/57 trước sửa. Mẫu tiếng Việt có bóng tối chuyển từ ba lần rỗng thành ba lần đúng. Mẫu trộn ngôn ngữ bị mất dấu ở “học” thành “hoc”. Không tự chỉnh dấu. Kết quả dùng câu in tổng hợp, không đại diện cho mọi tài liệu, ảnh điện thoại hoặc chữ viết tay.

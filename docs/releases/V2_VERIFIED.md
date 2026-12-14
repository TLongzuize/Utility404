# Utility404 v2.0.0 — EVOLUTION · 14/12/2026

**LỊCH SỬ · r1 bị rút khỏi diện phát hành sau khi CI WebKit tại bb9fff0 báo hai lỗi. Không dùng các gói này làm ứng viên hiện hành. Xem [kết quả mới](../../RELEASE_READINESS.md).** Mã đóng gói `80ac8af11c8a568febcdfb5134cc6f03175bef1f` được nhận diện bằng tag cục bộ `v2.0.0-r1`. Các chỉnh sửa từ 2efb158 đến mã này chỉ là tài liệu. GitHub Actions [Verify](https://github.com/TLongzuize/Utility404/actions/runs/49262870833) thành công cho 2efb158. Việc ghi lại biên bản này không thay đổi chương trình hay byte của các gói đã đóng.

## Kiểm độc lập

- Cài từ nguồn ZIP không có lịch sử Git, npm ci và npm run build tạo đúng 346 tệp của lượt Playwright. Mã nguồn 305 tệp khớp từng byte với Git. Hai gói site đều khớp 346 digest và hoạt động dưới đường dẫn con. Verifier từ chối 4 bản sao lỗi có SDK, kích thước, tag hoặc sự hiện diện tệp không đúng.
- 139 Vitest, 304 Playwright (76 mỗi cấu hình), 0 lỗi hoặc bỏ qua. Kiểm tải ngoại tuyến 130 ID và 133 lượt tải Chromium. Chạy lại độc lập 6 ca Firefox 1 FPS và 6 ca WebKit VFR. Kiểm 1.122 bố cục, 40 lượt axe cùng 16 vùng tương phản cần đo thêm.
- R11, R12 và 1.1.0-r1 mỗi bản nâng cấp 4/4 sang Web/PWA đã giải nén. Đúng byte lưu, workflow, chủ đề, yêu thích, ngôn ngữ và chế độ ngoại tuyến. Cài lại PDF thành công. Tiện ích tắt từ bản 1.1 giữ trạng thái tới khi người dùng bật lại.
- 16/16 lượt duyệt, cài và tải văn bản tiện ích offline. Giải nén SDK ở thư mục trống rồi dựng lại đủ 4 gói trùng byte. Bài kiểm chạm mô phỏng, co khung nhìn và tải 2.500 mục JSON Unicode đạt cả ba trình duyệt desktop.
- Mọi kết luận dưới đây đi kèm gói bằng chứng riêng. Giữ nguyên v1.1.0-r1 và R12. Kết quả R11 trên các địa chỉ công khai không chứng minh ứng viên v2 chạy trên đó. Không đủ dữ liệu về thiết bị thật hoặc trợ năng bằng giọng đọc.

## Giá trị SHA-256

| Tệp | Byte | SHA-256 |
| --- | --- | --- |
| utility404-web-pwa-v2.0.0.zip | 10,076,929 | `8695a01b142a89bb2b941ce6aaccbc8434ee5434293a7161e14d95ee7c606bf4` |
| utility404-self-hosted-v2.0.0.zip | 10,084,688 | `5783cb5bb19ef5ea71c14c66f268312ea8019c44bcadcd365d01617a430edba2` |
| utility404-source-v2.0.0.zip | 1,838,771 | `ec2c02aae6144c9cbf94dd76416a8e312d35724fefd1a24e483f3f310940c213` |
| utility404-offline-pdf-v2.0.0.zip | 3,509,749 | `20168da08d8dfd5a47935b12f914cd6e82a1165c020e9b1bb54b29eaf7b31b6e` |
| utility404-offline-ocr-eng-v2.0.0.zip | 4,414,842 | `d8ae62f3ad286a766152fee9af31b04118e4416be86a17a5226dbb0005d5b5e0` |
| utility404-offline-ocr-vie-v2.0.0.zip | 2,891,391 | `d93a7cc54350c9d313a477ed93f26d1ebad1863d949fa8ea0d0d313d9371e211` |
| utility404-offline-all-v2.0.0.zip | 9,698,798 | `d34f7a05175aed2a63d4c1954068e12f37ec0d1b96aab2eeeda77fb2a32599d0` |
| developer/utility404-plugin-sdk-v1.0.0.zip | 13,113 | `4a794c10c5410acb904f821ba4c8cdbe82b743c7785e96493b6865262dc71a93` |
| developer/forge404.agenda-1.0.0.u404plugin | 493 | `cbda6133ab7b28dcc23fd9d52202a27d8e3771ec698013935e4d67f94bc76a95` |
| developer/forge404.clean-list-1.0.0.u404plugin | 510 | `ac131b18e22987eefa7023a923d5b64e9cc8e11534ea64c9fad763b5d47b557b` |
| developer/forge404.fraction-1.0.0.u404plugin | 505 | `e98a32153b25ab4c3483757cd840b10631dc222102ded1064852310312f13f97` |
| developer/forge404.json-lines-1.0.0.u404plugin | 509 | `fb0d4ef8f6b4f0f22d8bb57647d7cabf7a4488e03ef32d23c2a46bcf82ba7645` |

## Đo hiệu năng và OCR

Các trung vị thời gian tính bằng ms. Trình duyệt Chromium headless trên Linux, hạn mức CPU tương đương 2 lõi, bộ nhớ cgroup 8 GiB. Mỗi cấu hình đo hai đợt, mỗi đợt ba mẫu. Đợt đầu chạy R11, 1.1 rồi 2.0. Đợt sau đảo thứ tự và dùng Web/PWA v2 đã giải nén. Cold đo tới khi tiêu đề hiện trên lần mở mới, warm là mở lại trong cùng ngữ cảnh. Đo bằng cache HTTP, tắt service worker riêng cho phép đo. Cấu hình di động hạ tốc CPU 4 lần, độ trễ 40 ms. Dữ liệu dưới đây là đo ở máy chạy test.

| Bản | JS chính, byte | JS gzip, byte | CSS gzip, byte | Byte tải lạnh |
| --- | --- | --- | --- | --- |
| R11 | 317941 | 99708 | 10006 | 498461 |
| 1.1.0-r1 | 335551 | 105229 | 10203 | 523245 |
| 2.0.0-r1 | 337523 | 105855 | 10559 | 527074 |

| Bản | Cấu hình | Cold | Warm | 6 ảnh | 5 MP | PDF đầu | PDF lại | Khoảng khung lớn nhất |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R11 | Desktop | 158.6 | 87.7 | 248.2 | 234.9 | 344.1 | 339.1 | 150.0 |
| R11 | Giả lập | 1215.3 | 381.5 | 485.8 | 388.6 | 2006.3 | 452.0 | 250.1 |
| 1.1.0-r1 | Desktop | 162.6 | 78.8 | 162.2 | 244.6 | 336.9 | 339.6 | 49.9 |
| 1.1.0-r1 | Giả lập | 1248.4 | 273.0 | 446.4 | 318.8 | 1989.1 | 415.9 | 233.4 |
| 2.0.0-r1 | Desktop | 188.7 | 87.7 | 262.4 | 240.8 | 341.1 | 335.0 | 333.3 |
| 2.0.0-r1 | Giả lập | 1317.8 | 409.0 | 461.4 | 562.9 | 2177.9 | 452.4 | 466.6 |

JS chính gzip tăng 626 byte so với 1.1 và 6.147 byte so với R11. Tải OCR theo nhu cầu. Trên cấu hình di động giả lập, trung vị từng đợt của v2 cho ảnh 5 MP là 823,0 và 359,6 ms. PDF chạy lại là 1.014,2 và 420,8 ms. Đã thấy khoảng trống giữa hai khung lên tới 466,6 ms trong một lần xử lý ảnh. Không có diff trong bộ xử lý ảnh và PDF so với 1.1. Việc đo lại không cho thấy mức chậm tương tự trong cả hai đợt. Chưa xác định nguyên nhân dao động. Giữ mở PERF-01, ưu tiên xem trace trên máy tầm trung. Không coi sáu mẫu là bảo đảm tốc độ.

Desktop ghi nhận heap chính tối đa 9.9 MiB, worker 4.1 MiB và PSS cao nhất trong các mẫu trước/sau 303.9 MiB. Giả lập ghi nhận heap chính tối đa 9.9 MiB, worker 4.3 MiB và PSS cao nhất trong các mẫu trước/sau 283.2 MiB. PSS tính cả phần dùng chung theo tỷ lệ. Các điểm đo có thể bỏ lỡ đỉnh ngắn, bộ giải mã hoặc GPU. Không cộng các bộ đếm thành bộ nhớ thực của trang.

### Danh mục tổng hợp

| Cấu hình | Số mục | Tạo Map và kiểm ID | Tìm kiếm | Lọc | Dựng liên kết | Focus |
| --- | --- | --- | --- | --- | --- | --- |
| desktop | 121 | 0.00 | 0.20 | 0.00 | 3.10 | 0.10 |
| desktop | 300 | 0.00 | 0.50 | 0.00 | 5.70 | 0.10 |
| desktop | 500 | 0.00 | 0.30 | 0.00 | 9.30 | 0.10 |
| desktop | 1000 | 0.10 | 0.80 | 0.00 | 17.70 | 0.10 |
| mobile-emulation | 121 | 0.00 | 0.40 | 0.00 | 4.00 | 0.20 |
| mobile-emulation | 300 | 0.00 | 1.70 | 0.00 | 9.70 | 0.10 |
| mobile-emulation | 500 | 0.00 | 1.30 | 0.00 | 17.10 | 0.00 |
| mobile-emulation | 1000 | 0.70 | 3.40 | 0.00 | 104.60 | 0.80 |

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

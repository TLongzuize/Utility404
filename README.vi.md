<p align="center"><img src="public/assets/app-192.png" width="80" alt=""></p>
<h1 align="center">Utility404</h1>
<p align="center"><strong>Everything you need. Nothing to pay.</strong></p>
<p align="center">130 công cụ · 10 nhóm · Xử lý ngay trong trình duyệt · MIT</p>
<p align="center"><a href="README.md">English</a> · <strong>Tiếng Việt</strong>　|　<a href="#bắt-đầu">Bắt đầu</a> · <a href="#danh-mục">Công cụ</a> · <a href="#các-gói-zip">Gói ZIP</a></p>

<p align="center">
  <strong>Mở Utility404</strong><br>
  <a href="https://utility404.vercel.app/">utility404.vercel.app</a> ·
  <a href="https://tienich404.vercel.app/">tienich404.vercel.app</a> ·
  <a href="https://tlongzuize.github.io/Utility404/">GitHub Pages</a>
</p>

![Trang chủ Utility404 ở chế độ tối với ô tìm kiếm và công cụ phổ biến](docs/images/utility404-vi.png)

**Utility404** là bộ công cụ miễn phí, mã nguồn mở của **FORGE404 STUDIOS™**. Bạn có thể gom ảnh hóa đơn thành một tệp PDF, kiểm tra mã băm của tệp vừa tải hoặc làm sạch dữ liệu CSV. Trình duyệt xử lý dữ liệu ngay trên thiết bị của bạn. Không cần tài khoản, không quảng cáo, không thuê bao và không cần API trả phí.

> **v2.0.0-r2** · **EVOLUTION · Bản thử cục bộ**. Các liên kết công khai ở trên vẫn dành cho R11. [Bảng kiểm phát hành](RELEASE_READINESS.md) · [Tài liệu phát triển](docs/README.md) · [Phiên bản từng công cụ](docs/releases/TOOL_VERSIONS.md)

### Điểm mới

- Chọn ngôn ngữ trong **Nhận dạng chữ trong ảnh** hoặc **Nhận dạng chữ PDF quét**. Kiểm tra lại dấu tiếng Việt và các con số trước khi dùng kết quả.
- Vào **Trung tâm tiện ích**, đọc quyền và các bước, rồi cài gói văn bản. Bạn có thể tắt, khôi phục hoặc gỡ từng tiện ích. Luôn kiểm tra nguồn của gói cộng đồng.
- Lọc và sắp xếp tệp, nhân bản bước, tìm theo tên tiếng Việt. Kết quả quy trình chỉ được chuyển cho tiện ích khi bạn đồng ý cho lần xử lý đó.

## Bắt đầu

Dùng **Node.js 24** cho cả hai cách dưới đây. Truy cập địa chỉ máy chủ hiển thị vì mở trực tiếp `index.html` từ ổ đĩa có thể khiến trình duyệt chặn worker.

### Chạy bản đóng gói

Giải nén gói **self-hosted** và chạy lệnh sau trong thư mục chứa `serve.mjs`. Gói đã có đủ tài nguyên của ứng dụng.

```sh
node serve.mjs --root site --port 8173
```

Mở [127.0.0.1:8173](http://127.0.0.1:8173/) trên cùng máy tính. Giữ cửa sổ dòng lệnh mở trong lúc sử dụng.

### Chạy từ mã nguồn

Trong thư mục chứa `package.json`, cài các thư viện theo tệp khóa rồi khởi động Vite.

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite hiển thị. Để thử cài ứng dụng hoặc dùng ngoại tuyến, dừng máy chủ phát triển rồi chạy bản dựng chính thức trên máy.

```sh
npm run build
npm run preview
```

### Thử quy trình với dữ liệu mẫu

1. Mở **Trình tạo quy trình** và chọn **Đổi kích thước ảnh và tạo PDF**.
2. Chọn **Dùng đầu vào mẫu**, sau đó chọn **Chạy quy trình**.
3. Tải và mở `images.pdf`. Với ảnh mẫu, bạn sẽ nhận được một tài liệu có một trang.

Dùng **Không gian làm việc** để chuyển kết quả sang công cụ tương thích. Với việc thường làm, bạn có thể chọn một trong bảy quy trình mẫu, chỉnh các bước rồi [lưu hoặc xuất quy trình](WORKFLOWS.md).

## Danh mục

Nhấn <kbd>Ctrl</kbd> + <kbd>K</kbd> hoặc <kbd>⌘</kbd> + <kbd>K</kbd> để tìm kiếm. Đánh dấu yêu thích để mở nhanh. Trong Cài đặt, bạn có thể chọn tiếng Việt hoặc tiếng Anh và giao diện sáng hoặc tối. Một số thông báo chuyên sâu vẫn dùng tiếng Anh.

<details>
<summary><strong>Công cụ PDF</strong> · 17</summary>

- Gộp PDF
- Tách PDF
- Trích trang PDF
- Xóa trang PDF
- Sắp xếp trang PDF
- Xoay trang PDF
- Xem trước trang PDF
- Chuyển PDF sang ảnh
- Chuyển ảnh sang PDF
- Trích văn bản từ PDF
- Đánh số trang PDF
- Đóng dấu PDF
- Xem siêu dữ liệu PDF
- Sửa siêu dữ liệu PDF
- Điền biểu mẫu PDF
- Kiểm tra trang PDF
- Nhận dạng chữ PDF quét

</details>

<details>
<summary><strong>Công cụ ảnh</strong> · 16</summary>

- Chuyển đổi ảnh
- Nén ảnh
- Đổi kích thước ảnh
- Cắt ảnh
- Xoay và lật ảnh
- Xem siêu dữ liệu ảnh
- Xóa siêu dữ liệu ảnh
- Đóng dấu ảnh
- Bộ lọc ảnh
- Trích xuất màu
- So sánh ảnh
- Ghép ảnh
- Chuyển ảnh sang Base64
- Chuyển Base64 sang ảnh
- Tạo favicon
- Nhận dạng chữ trong ảnh

</details>

<details>
<summary><strong>Công cụ âm thanh</strong> · 12</summary>

- Chuyển âm thanh sang WAV
- Cắt âm thanh
- Gộp âm thanh
- Giảm dung lượng WAV
- Điều chỉnh âm lượng
- Tăng giảm âm lượng dần
- Đổi tốc độ âm thanh
- Chuẩn hóa mức đỉnh
- Xem dạng sóng âm thanh
- Thuộc tính âm thanh
- Cắt khoảng lặng
- Chuyển đổi mono và stereo

</details>

<details>
<summary><strong>Công cụ video</strong> · 3</summary>

- Thuộc tính video
- Trích khung hình video
- Tạo bảng ảnh thu nhỏ video

</details>

<details>
<summary><strong>Tệp và lưu trữ</strong> · 14</summary>

- Tạo ZIP
- Xem nội dung ZIP
- Giải nén ZIP
- So sánh tệp
- Đổi tên tệp hàng loạt
- Phân tích dung lượng tệp
- Tìm tệp trùng lặp
- Kiểm tra chữ ký tệp
- Xem siêu dữ liệu tệp
- Chuyển tệp sang Base64
- Chuyển Base64 sang tệp
- Chia tệp
- Ghép các phần của tệp
- DOCX sang văn bản

</details>

<details>
<summary><strong>Công cụ lập trình</strong> · 24</summary>

- Định dạng JSON
- Kiểm tra JSON
- Rút gọn JSON
- Mã hóa và giải mã Base64
- Mã hóa và giải mã URL
- Chuyển đổi dấu thời gian Unix
- Tạo UUID
- Xem cây JSON
- Chuyển JSON sang CSV
- Chuyển CSV sang JSON
- Định dạng và chuyển đổi YAML
- Định dạng và kiểm tra XML
- Định dạng HTML
- Định dạng CSS
- Định dạng JavaScript
- Định dạng SQL
- Thử biểu thức chính quy
- So sánh văn bản và mã
- Mã hóa và giải mã thực thể HTML
- Kiểm tra JWT
- Chuyển hệ cơ số
- Không gian Markdown
- Chỉ mục JSON Pointer
- Tạo slug URL

</details>

<details>
<summary><strong>Công cụ văn bản</strong> · 13</summary>

- Đếm từ
- Đổi kiểu chữ
- Xóa dòng trùng lặp
- Sắp xếp dòng
- Tìm và thay thế
- Dọn khoảng trắng
- Đánh số dòng
- Kiểm tra Unicode
- Đảo ngược văn bản
- Chuẩn hóa văn bản
- Tạo văn bản Lorem Ipsum
- Mã hóa và giải mã UTF-8 Hex
- Tần suất từ

</details>

<details>
<summary><strong>Bảo mật và riêng tư</strong> · 9</summary>

- Tạo mật khẩu
- Tạo cụm mật khẩu
- Tính tổng kiểm tra tệp
- Kiểm tra toàn vẹn tệp
- Tạo HMAC
- Mã hóa tệp
- Giải mã tệp
- Băm văn bản
- Tạo byte ngẫu nhiên an toàn

</details>

<details>
<summary><strong>Web và thiết kế</strong> · 10</summary>

- Tạo mã QR
- Đọc mã QR
- Chuyển đổi màu
- Tạo bảng màu
- Tạo màu chuyển CSS
- Tạo bóng CSS
- Kiểm tra độ tương phản
- Tính tỷ lệ khung hình
- Phân tích URL
- Sửa tham số truy vấn

</details>

<details>
<summary><strong>Máy tính</strong> · 12</summary>

- Máy tính khoa học
- Tính phần trăm
- Chuyển đổi đơn vị
- Chuyển đổi đơn vị lưu trữ
- Chuyển đổi nhiệt độ
- Chuyển đổi múi giờ
- Tính chênh lệch ngày
- Tính tuổi
- Rút gọn tỷ số
- Tính trung bình
- Thống kê mô tả
- Tính khoản trả góp

</details>

**Giới hạn định dạng** · Khả năng xuất ảnh tùy thuộc trình duyệt. Tùy chọn chất lượng áp dụng cho JPEG và WebP. Âm thanh sau chỉnh sửa được xuất thành WAV. Bộ công cụ video cho phép xem thuộc tính và xuất khung hình hoặc bảng ảnh thu nhỏ dạng PNG. Trích văn bản PDF cần có lớp chữ. Với trang quét, dùng công cụ nhận dạng chữ. Một số PDF có bảo vệ hoặc cấu trúc phức tạp sẽ bị từ chối để tránh mất dữ liệu.

## Quyền riêng tư và lưu trữ

| Dữ liệu | Cách xử lý |
| --- | --- |
| Đầu vào và kết quả | Trình duyệt xử lý tại chỗ và giữ nguyên bản gốc. Hãy tải kết quả trước khi đóng hoặc làm mới thẻ. |
| Không gian làm việc | Mặc định chỉ giữ tạm. Để giữ tệp lâu hơn, hãy bật lưu cục bộ và chọn từng tệp cần lưu vào IndexedDB. |
| Tùy chọn và quy trình | Lưu cục bộ. Kiểm tra văn bản riêng tư, hình mờ và tên tệp trong cấu hình trước khi chia sẻ quy trình. |
| Kết nối mạng | Trình duyệt tải tài nguyên ứng dụng và bộ xử lý từ máy chủ. Máy chủ có thể ghi nhật ký yêu cầu và địa chỉ IP. Utility404 không tích hợp theo dõi phân tích hay gửi tệp lên máy chủ. |

Vào **Trung tâm quyền riêng tư** để xem dung lượng và xóa dữ liệu đã lưu. Tệp đã tải xuống vẫn nằm trên thiết bị. Khả năng xử lý phụ thuộc vào bộ nhớ, dung lượng trống và codec. Nếu máy thiếu bộ nhớ, hãy chia nhỏ lô tệp. [Xem chi tiết về quyền riêng tư](PRIVACY.md).

## Dùng ngoại tuyến và cập nhật

**Có cần tải gói ngoại tuyến không?** Không cần nếu bạn đang có mạng hoặc máy chủ cục bộ vẫn chạy. Gói ngoại tuyến hữu ích khi bạn sắp mất kết nối.

1. Mở bản dựng qua HTTPS hoặc localhost. Chờ **Sẵn sàng dùng ngoại tuyến**. Khi đó trình duyệt đã lưu phần giao diện chính và các công cụ cơ bản.
2. Trong **Cài đặt → Cài đặt nâng cao**, tải từng ngôn ngữ OCR cho ảnh. Để đọc PDF quét hãy tải thêm gói PDF. Bạn cũng có thể chọn **Tải trước công cụ PDF** hoặc **Tải trước tất cả** theo nhu cầu. Thử ngắt mạng và chạy quy trình cần dùng trước khi đi.
3. Để cài ứng dụng, dùng trình đơn cài đặt của trình duyệt. Trên iOS, chọn **Chia sẻ → Thêm vào Màn hình chính**.

Nếu quá trình chuẩn bị bị kẹt, kiểm tra quyền lưu trữ của trang, dung lượng trống và kết nối rồi thử lại trong cài đặt nâng cao. Lưu công việc trước khi tải lại để cập nhật. Trình duyệt có thể dọn bộ nhớ đệm nên hãy kiểm tra lại các gói sau mỗi lần cập nhật.

## Các gói ZIP

| Tệp | Mục đích |
| --- | --- |
| `utility404-source-v2.0.0.zip` | Phát triển, kiểm thử và đọc tài liệu |
| `utility404-web-pwa-v2.0.0.zip` | Đưa lên máy chủ tĩnh như GitHub Pages |
| `utility404-self-hosted-v2.0.0.zip` | Chạy trên máy với máy chủ Node.js đi kèm |
| `utility404-offline-pdf-v2.0.0.zip` | Tài nguyên xử lý PDF |
| `utility404-offline-ocr-eng-v2.0.0.zip` | OCR tiếng Anh |
| `utility404-offline-ocr-vie-v2.0.0.zip` | OCR tiếng Việt |
| `utility404-offline-all-v2.0.0.zip` | Toàn bộ tài nguyên xử lý tùy chọn |

Tên tệp dùng phiên bản ứng dụng. Xem tag và commit cụ thể trong `RELEASE.json`, kết quả kiểm gói trong `VERIFICATION.json`. Trên Linux, đặt cả bảy tệp ZIP cùng tệp `SHA256SUMS` từ nguồn tin cậy trong một thư mục rồi chạy lệnh sau.

```sh
sha256sum -c SHA256SUMS
```

### Triển khai trên máy chủ tĩnh

Đưa **nội dung** thư mục `dist/` hoặc gói Web/PWA đã giải nén lên máy chủ HTTPS. Đường dẫn tài nguyên tương đối và định tuyến bằng dấu `#` hỗ trợ thư mục con như `/Utility404/` mà không cần viết lại URL. Đặt `sw.js` cùng cấp với `index.html`. Xem [hướng dẫn tự lưu trữ](SELF_HOSTING.md) để cấu hình tiêu đề HTTP, bộ nhớ đệm và thử đường dẫn con.

## Phát triển

Giao diện dùng React, TypeScript và Vite. [Danh mục trong mã nguồn](src/tools/registry.ts) tập hợp khai báo công cụ. Các tác vụ nặng chạy trong worker khi API trình duyệt cho phép. Xem [kiến trúc](ARCHITECTURE.md) và [đánh giá thiết kế](docs/archive/DESIGN_REVIEW.md).

Sau `npm ci`, chạy các lệnh kiểm tra sau từ thư mục gốc dự án.

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run plugin:test
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
npm run catalog:verify
npm audit --omit=dev
```

Để thử nâng cấp, làm theo [HANDOFF.md](HANDOFF.md) với bản Web/PWA trước đó. Để dựng lại các gói phát hành, dùng bản sao Git sạch riêng tại `v2.0.0-r2` có Git, Zip, UnZip và Playwright Chromium. Chạy `npm run release:packages -- v2.0.0-r2`. Kết quả nằm trong `release/v2.0.0-r2/`. Giữ riêng các gói gốc.

## Cộng đồng và giấy phép

- **Đóng góp** · [Tình trạng dự án](PROJECT_STATUS.md) · [Hướng dẫn đóng góp](CONTRIBUTING.md) · [Quy tắc ứng xử](CODE_OF_CONDUCT.md)
- **Theo dõi phát triển** · [Lịch sử thay đổi](CHANGELOG.md) · [Lộ trình](ROADMAP.md)
- **Báo cáo lỗ hổng qua kênh riêng tư** · [Chính sách bảo mật](SECURITY.md)

Mã nguồn gốc © 2026 FORGE404 STUDIOS™ theo [giấy phép MIT](LICENSE). Thư viện và tài nguyên bên thứ ba giữ [giấy phép riêng](THIRD_PARTY_NOTICES.md).

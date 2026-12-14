# Bàn giao Utility404 EVOLUTION

Đọc [PROJECT_STATUS](PROJECT_STATUS.md) trước. Tiếp tục từng việc theo [backlog](docs/maintenance/BACKLOG.md). Hướng dẫn lịch sử nằm trong [archive](docs/archive/HANDOFF.md).

## Nhận diện và phục hồi

**Bản đã kiểm là `3a40db76c20198d64a5653c6e3cade74167ae09b`**, xem [biên bản đóng gói](docs/releases/EVOLUTION_VERIFIED.md). Gói Utility404-EVOLUTION-recovery.zip chứa tài liệu sau đóng gói và lịch sử Git. HEAD của nhánh bàn giao khác tag sản phẩm vì có thêm biên bản. Giải nén ZIP phục hồi trước khi chạy lệnh dưới đây. Để thử mã mới, tạo nhánh riêng từ HEAD đã đối chiếu. Nếu chỉ cần đúng bản phát hành, dùng tag. Trong gói R12 riêng, giải nén rồi chạy `git clone -b evolution/r12-reviewed r12.bundle utility404-r12` và đối chiếu tag v1.0.0-r12.

Nhánh cục bộ evolution/platform. Mốc trước khi gián đoạn 3a63451a30efab98ad8c5cd627047d9862a99863. Checkpoint cứu hộ eb191124e3551cddb2df8b5183952fad3a262204 đã lưu cả phần tài liệu và script còn dở. R11 d3fb0b1a9276b6af32f37a2336582cec205a222a và ứng viên R12 5931e0c5dce074def47f079a88ce27e273e99c09 là hai tag giữ nguyên. R12 nằm trên nhánh evolution/r12-reviewed riêng. Bản mới dùng tag cục bộ v1.1.0-r1 vì v1.1.0 đã thuộc lịch sử cũ tại 6e911a2. Không thay thế tag.

Nếu có gói phục hồi, giải nén vào thư mục mới rồi chạy ngay cạnh history.bundle. Luôn đối chiếu SHA256SUMS với bản nhận qua kênh tin cậy.

```sh
sha256sum -c SHA256SUMS
git clone -b evolution/platform history.bundle utility404
git -C utility404 fsck --full
git -C utility404 rev-parse HEAD
cat COMMIT
cd utility404
git status -sb
git log -1 --oneline
git rev-parse 'v1.0.0-r11^{commit}' 'v1.0.0-r12^{commit}' 'v1.1.0-r1^{commit}'
```

Dùng gói phục hồi cuối để lấy tag ứng viên. Gói cứu hộ ban đầu dừng ở eb19112. Bản sao từ bundle có origin trỏ vào tệp cục bộ. Không tự đặt remote hoặc đẩy mã. Nếu chỉ có source.zip, dùng `unzip -z source.zip` để xem commit và giải nén vào thư mục mới. ZIP sản phẩm có tên utility404-source-v1.1.0.zip và commit trong phần chú thích, kiểm thêm RELEASE.json nếu có. ZIP không kèm lịch sử hoặc các thư mục release, node_modules, attachments. Có thể kiểm, build và dev mà không có Git. Cần bundle nếu muốn đóng gói đúng tag.

## Chạy dự án

Node.js 24.x. Phiên kiểm dùng 24.22.3 và npm 11.19.1. Chạy `npm ci` rồi `npm run dev`, mở URL localhost do Vite cung cấp. Với ZIP self-hosted, chạy `node serve.mjs --root site --port 8173`. Không mở index.html trực tiếp. Khi thiếu trình duyệt, chạy `npx playwright install --with-deps chromium firefox webkit` trên máy tương thích. Cloud hiện tại cần libGLESv2 bổ sung cho WebKit. Chỉ trong môi trường đã xác nhận có thư viện này, dùng `export LD_LIBRARY_PATH=/tmp/studio-libs PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`. Cờ này bỏ kiểm tra thư viện của launcher, không bỏ ca kiểm nào.

| Việc | Vị trí | Lệnh ngắn |
| --- | --- | --- |
| Công cụ hoặc bản riêng | src/tools, src/builtins, catalog, scripts/versions.mjs | npm run tool:validate |
| Bổ sung công cụ | [TDK](docs/development/TOOL_DEVELOPMENT.md) | npm run maintenance:test |
| Tiện ích, lưu, thu hồi | sdk, src/extensions | npm test -- tests/integration/sdk.test.ts |
| PDF, ZIP, CSV, bộ nhớ | src/engine/memory.ts, src/tools | npm test -- tests/integration/reliability.test.ts |
| Bộ nhớ với tệp thật được tạo tại chỗ | scripts/stress-pdf.mjs | node scripts/stress-pdf.mjs dist |
| Nhận dạng chữ | src/ocr, src/builtins, tests/fixtures | node scripts/ocr-quality.mjs |
| Giao diện, tìm kiếm và dịch | src/app, src/components, src/styles | node scripts/review-layout.mjs |
| Lưu tệp và quy trình | src/engine/workspace*, workflow*, src/app | npm run test:e2e -- tests/e2e/workspace.spec.ts tests/e2e/workflows.spec.ts |
| Offline | scripts/build-offline.mjs, service-worker.js, src/app/Offline* | npm run test:e2e -- tests/e2e/offline.spec.ts |

Các lệnh trình duyệt cần `npm run build` trước. Cập nhật phiên bản theo [hướng dẫn TDK](docs/development/TOOL_DEVELOPMENT.md), xem lại thay đổi cho từng engine và registry. Không sửa lock tự động mỗi lần test.

## Kiểm toàn bộ

```sh
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run tool:validate
npm run plugin:test
npm run maintenance:test
node scripts/check-docs.mjs
npm run build
npm audit
npm run test:e2e -- --workers=2
npm run catalog:verify
node scripts/review-layout.mjs
node scripts/stress-pdf.mjs dist
node scripts/ocr-quality.mjs
node scripts/benchmark.mjs
npm run benchmark:scale
```

Không có biến UTILITY404_UPGRADE_FROM thì Playwright không đăng ký ca nâng cấp. Giải nén Web/PWA đã kiểm SHA của R11 và R12 vào hai thư mục tách biệt. Trong Bash, nếu đặt ở release/evo/r11 và release/evo/from12, chạy các lệnh dưới đây. Để so với gói thay cho dist, đặt UTILITY404_UPGRADE_TO bằng đường dẫn tuyệt đối tới thư mục Web/PWA mới đã giải nén.

```sh
UTILITY404_UPGRADE_FROM="$PWD/release/evo/r11" npm run test:e2e -- --workers=2
UTILITY404_UPGRADE_FROM="$PWD/release/evo/from12" npm run test:e2e -- -g 'Packed PWA upgrade'
npm run test:e2e -- -g 'EVO-006|late duplicate presentation'
npm run test:e2e -- --project=firefox -g 'R2-01 red-blue-1fps' --repeat-each=20 --workers=2
npm run test:e2e -- --project=webkit -g 'R3-01 red-blue-vfr' --repeat-each=20 --workers=2
npm run test:e2e -- -g 'R2-03 exact CSV'
npm run test:e2e -- -g 'R2-02'
```

Kiểm PNG đỏ tại 0,75 giây, xanh tại 1,10 giây, các ô contact sheet và hủy. Kiểm CSV tải xuống giữ 1e-400, 9007199254740993, số âm, số thập phân và bảo vệ chuỗi nhiều dòng. Kiểm xóa giữa hai thẻ không hồi sinh bản đã xóa, hai lần lưu giữ cả hai. Nâng cấp phải chạy lại workflow đã lưu, giữ đúng byte Workspace, đổi cache, xử lý offline và cài lại PDF. Ghi rõ từng kết quả.

Khi xem ZIP bằng chứng, dùng close/post/browser.log, upgrade12.log, webkit-vfr.log, video-preview.log, catalog.json và gates.json. Log Firefox sau sửa là close/firefox-after.log. Các log trong base, r12 và những lần chẩn đoán cũ có cả lỗi đã khắc phục. Đừng cộng chúng vào kết quả của ứng viên.

## Gói và quyền

Trong bản sao Git sạch, chuyển sang tag cục bộ bằng `git switch --detach v1.1.0-r1`. Cần zip, unzip, Node, Git và Chromium. Dùng thư mục mới, giữ nguyên gói gốc.

```sh
npm ci
npm run release:packages -- v1.1.0-r1
node scripts/verify-artifacts.mjs release/v1.1.0-r1
npm run release:sdk -- release/v1.1.0-r1/developer
(cd release/v1.1.0-r1 && sha256sum -c SHA256SUMS)
(cd release/v1.1.0-r1/developer && sha256sum -c SHA256SUMS)
```

Với R12 dùng bản sao riêng tại v1.0.0-r12 và verifier 5 gói của tag đó. Checksum của bản dựng lại có thể khác do nén và thời gian. Đối chiếu bằng manifest của chính bản dựng. Trong phiên này quyền GitHub không hoạt động. Chủ dự án chỉ cho phép đẩy checkpoint eb19112 vào nhánh evolution/platform nếu có quyền, không áp dụng cho HEAD mới, tag, main, deploy hay release. Cần phê duyệt riêng trước mọi công bố. Ghi kết quả phiên và blocker theo AGENTS.

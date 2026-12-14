# Bàn giao Utility404 EVOLUTION

Đọc [PROJECT_STATUS](PROJECT_STATUS.md) trước. Tiếp tục từng việc theo [backlog](docs/maintenance/BACKLOG.md). Hướng dẫn lịch sử nằm trong [archive](docs/archive/HANDOFF.md).

## Nhận diện và phục hồi

**Ứng viên ứng dụng 2.0.0** dùng mã chạy `5cb6e12ddb023bf34a14b281999ff3e50d582ef2` và tag cục bộ `v2.0.0-r2`. Mã sản phẩm `f4375e0b01530aa753a19f785c5de5acddb2946c` khớp RELEASE.json. [Biên bản R2](docs/releases/V2_R2_VERIFIED.md) nằm ở commit tài liệu sau sản phẩm. Nếu lấy mã từ GitHub, có thể dùng `git worktree add --detach ../utility404-r2 f4375e0b01530aa753a19f785c5de5acddb2946c` để dựng kiểm mà không thay đổi thư mục hiện tại. Tag chỉ có trong bundle cục bộ. Gói Utility404-v2.0.0-r2-recovery.zip có lịch sử Git và tài liệu sau kiểm. HEAD bàn giao có thể mới hơn tag sản phẩm. Nhánh bàn giao là evolution/platform, nhánh làm việc evolution/v2-webkit-approval. R11 d3fb0b1 và R12 5931e0c giữ nguyên. Nếu cần phục hồi R12 riêng, giải nén gói R12 rồi chạy `git clone -b evolution/r12-reviewed r12.bundle utility404-r12`. Xem [biên bản v1.1.0-r1](docs/releases/EVOLUTION_VERIFIED.md) cho 3a40db7. Bản bàn giao 8c320fa nối tiếp mốc cứu hộ eb19112 và phiên bản riêng a46d643. Không đặt lại các tag này.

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
git rev-parse 'v1.0.0-r11^{commit}' 'v1.0.0-r12^{commit}' 'v1.1.0-r1^{commit}' 'v2.0.0-r1^{commit}' 'v2.0.0-r2^{commit}'
```

Dùng gói phục hồi cuối để lấy tag ứng viên. Gói cứu hộ ban đầu dừng ở eb19112. Bản sao từ bundle có origin trỏ vào tệp cục bộ. Không tự đặt remote hoặc đẩy mã. Nếu chỉ có source.zip, dùng `unzip -z source.zip` để xem commit và giải nén vào thư mục mới. ZIP sản phẩm có tên utility404-source-v2.0.0.zip và commit trong phần chú thích, kiểm thêm RELEASE.json nếu có. ZIP không kèm lịch sử hoặc các thư mục release, node_modules, attachments. Có thể kiểm, build và dev mà không có Git. Cần bundle nếu muốn đóng gói đúng tag.

Khi Cloud tự thêm checkout `Utility404/` cạnh `attachments/`, dùng `git rev-parse --show-toplevel` để chọn repo đã xác minh. Không thêm hai thư mục đó vào Git. Lệnh quét đệ quy nên chạy trong bản sao sạch hoặc worktree tách biệt, tránh nhặt nhầm test và cấu hình của R11.

### MEDIA-02 cần xác minh

Gói bằng chứng có logs/ff-concurrent.json và supplement/ff-probe.mjs. Để kiểm riêng, đặt script dưới release/v2-audit trong repo, dùng `node release/v2-audit/ff-probe.mjs dist 16` sau khi build. Kiểm số ô và màu, giữ thông báo đã lọc cùng thời điểm ask, frame, set, seeked. Chạy cả `node scripts/verify-catalog.mjs release/check-ff.json dist firefox --offline` trong cửa sổ độc lập và khi có tác vụ song song. Khi gặp lỗi, giữ log riêng, không ghi đè kết quả đầu. Hiện chưa đủ dữ kiện kết luận đây là lỗi đồng hồ hay giới hạn thiết bị.

### Phân biệt các tệp bàn giao

- Gói review chứa cả hai bộ mã, báo cáo Markdown và HTML, gói bằng chứng cùng R12 độc lập. Kiểm danh sách EVOLUTION-V2-R2-SHA256SUMS bên ngoài từ thư mục chứa các gói. Bên trong bản giải nén dùng SHA256SUMS.
- Phục hồi Git từ Utility404-v2.0.0-r2-recovery.zip. Đối chiếu COMMIT với logs/handoff.txt trong gói bằng chứng, và `git diff --name-only v2.0.0-r2..HEAD` chỉ hiện tài liệu. Không dùng source.zip trong gói phục hồi để đối chiếu byte ZIP sản phẩm.
- Từ mã nguồn phát hành nguyên gốc, dùng RELEASE.json, logs/commit.txt và tag cục bộ để xác nhận mốc sản phẩm. Cấu hình đường dẫn gói R11 trước khi chạy ma trận kiểm có nâng cấp. Khi không có biến đó, CI sẽ chạy ít hơn bốn ca.

## Hai lỗi WebKit của r1

Không dùng gói v2.0.0-r1 để phát hành. Lượt CI 49265028189 tại bb9fff0 có 298/300. Thử lại bằng `npm run test:e2e -- --project=webkit -g 'two tabs cannot approve|U404-001 U404-023 WebM' --workers=2` sau khi build. Trong lúc một thẻ đang duyệt, thẻ thứ hai phải nhận thông báo bận, không ghi. Sau khi tải lại, cả hai có 1.0.1 và bản quay lui 1.0.0. Với video, kiểm đúng tệp trên màn hình mới, PNG và hai ô màu, giữ nguyên giới hạn thời gian. Xem AUDIT_REMEDIATION.md trước khi thay đổi cơ chế khóa.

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

Nếu có gói v1.1.0-r1, giải nén Web/PWA vào release/old và v2 vào release/new. Bật kiểm tiện ích đã tắt bằng `UTILITY404_UPGRADE_EXTENSIONS=1 UTILITY404_UPGRADE_FROM="$PWD/release/old" UTILITY404_UPGRADE_TO="$PWD/release/new" npm run test:e2e -- -g 'Packed PWA upgrade'`. Đừng bật biến kiểm tiện ích khi thử R11 hoặc R12.

Trong gói bằng chứng v2, đọc logs/browser.log, logs/catalog.json, logs/ocr.json, logs/upgrade*.log và gates.json. Log có tên repro, interrupted hoặc first thuộc bước chẩn đoán. Chỉ so kết quả của cùng một mã sản phẩm. Ảnh trước và sau nằm trong views.

## Gói và quyền

Trong bản sao Git sạch, chuyển sang tag cục bộ bằng `git switch --detach v2.0.0-r2`. Cần zip, unzip, Node, Git và Chromium. Dùng thư mục mới, giữ nguyên gói gốc.

```sh
npm ci
npm run release:packages -- v2.0.0-r2
node scripts/verify-artifacts.mjs release/v2.0.0-r2
npm run release:sdk -- release/v2.0.0-r2/developer
(cd release/v2.0.0-r2 && sha256sum -c SHA256SUMS)
(cd release/v2.0.0-r2/developer && sha256sum -c SHA256SUMS)
```

Với R12 dùng bản sao riêng tại v1.0.0-r12 và verifier 5 gói của tag đó. Checksum của bản dựng lại có thể khác do nén và thời gian. Đối chiếu bằng manifest của chính bản dựng. Sau khi chủ dự án thêm repo vào Cloud và cài connector, GitHub đã xác nhận quyền ghi. Đẩy đúng nhánh evolution/platform và đối chiếu từ xa được checkpoint 5cb6e12. Nếu gặp lại HTTP 403, kiểm quyền cài ứng dụng cho đúng repo và môi trường trước khi thử lại. Chỉ được sao lưu nhánh evolution/platform sau khi xác minh quyền và trigger. Không force-push, không đẩy tag, không gộp main, phát hành hay triển khai. Ghi lại log đã lọc, không lưu token.

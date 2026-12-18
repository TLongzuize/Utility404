export const auditStrings: Record<string, string> = {
  'The CSV would be too large. Use fewer rows or fewer distinct column names.':
    'Tệp CSV sẽ quá lớn. Hãy giảm số hàng hoặc số tên cột khác nhau.',
  'Quoted field unterminated': 'Thiếu dấu ngoặc kép đóng trong trường CSV. Kiểm tra lại dòng cuối.',
  'Trailing quote on quoted field is malformed':
    'Dấu ngoặc kép đóng trong CSV không hợp lệ. Kiểm tra dấu phân cách.',
  'Use unique, nonempty column names in the first row.':
    'Hàng đầu tiên cần có tên cột khác nhau và không để trống.',
  'Each CSV record must have the same number of values as the header.':
    'Mỗi hàng CSV phải có số ô bằng số cột tiêu đề.',
  'Quote numbers that cannot be converted without losing precision.':
    'Số này có thể bị làm tròn khi chuyển đổi. Đặt số trong dấu ngoặc kép để giữ nguyên.',
  'Quote large YAML integers before converting to JSON to preserve them exactly.':
    'Đặt số nguyên lớn trong dấu ngoặc kép trước khi chuyển YAML sang JSON.',
  'Use simple YAML keys before converting to JSON.':
    'Đổi khóa YAML phức tạp thành khóa đơn trước khi chuyển sang JSON.',
  'Two YAML keys become the same JSON key. Rename one before converting.':
    'Hai khóa YAML trùng nhau khi chuyển sang JSON. Hãy đổi tên một khóa.',
  'Duplicate YAML key at line {line}, column {column}. Rename the key.':
    'Khóa YAML bị trùng tại dòng {line}, cột {column}. Hãy đổi tên khóa.',
  'Invalid YAML at line {line}, column {column}. Check indentation, keys and quoted values.':
    'YAML không hợp lệ tại dòng {line}, cột {column}. Kiểm tra thụt dòng, khóa và dấu ngoặc kép.',
  'Invalid YAML. Check indentation, keys and quoted values.':
    'YAML không hợp lệ. Kiểm tra thụt dòng, khóa và dấu ngoặc kép.',
  'Invalid JSON at line {line}, column {column}. Check quotes, commas and brackets.':
    'JSON không hợp lệ tại dòng {line}, cột {column}. Kiểm tra dấu nháy, dấu phẩy và dấu ngoặc.',
  'Invalid JSON. Check quotes, commas and brackets.':
    'JSON không hợp lệ. Kiểm tra dấu nháy, dấu phẩy và dấu ngoặc.',
  'Invalid regular expression. Check brackets, escapes and flags.':
    'Biểu thức chính quy không hợp lệ. Kiểm tra dấu ngoặc, ký tự thoát và cờ.',
  'Unknown time zone. Use an IANA name such as Asia/Ho_Chi_Minh.':
    'Không nhận ra múi giờ. Dùng tên IANA như Asia/Ho_Chi_Minh.',
  'File format is not recognized':
    'Không nhận ra định dạng tệp. Kiểm tra loại tệp hoặc thử xuất lại từ ứng dụng gốc.',
  'Invalid PDF structure.': 'Cấu trúc PDF không hợp lệ. Hãy thử xuất lại tài liệu gốc thành PDF.',
  'Cannot decode {file}. This browser does not recognize the recording codec or the file is damaged.':
    'Không giải mã được {file}. Tệp có thể bị hỏng hoặc trình duyệt không hỗ trợ bộ mã này. Hãy thử WAV.',
  'The browser could not decode this image. Check the format or try a smaller image.':
    'Trình duyệt không giải mã được ảnh. Kiểm tra định dạng hoặc thử ảnh nhỏ hơn.',
  'Common tasks': 'Tác vụ thường dùng',
  Commands: 'Lệnh',
  Tools: 'Công cụ',
  'Find a tool': 'Tìm công cụ',
  Search: 'Tìm kiếm',
  'Choose a valid workflow JSON file.': 'Chọn tệp JSON quy trình hợp lệ.',
  'Choose a boolean value for {field}.': 'Chọn giá trị đúng hoặc sai cho {field}.',
  'Choose a supported value for {field}.': 'Chọn giá trị được hỗ trợ cho {field}.',
  'Step {index} must be a step object.': 'Bước {index} phải là một đối tượng bước.',
  'Step {index} uses an unsupported tool.': 'Bước {index} dùng công cụ chưa được hỗ trợ.',
  'Step {index} has invalid options.': 'Bước {index} có tùy chọn không hợp lệ.',
  'Step {index} option values must be strings.': 'Các giá trị tùy chọn ở bước {index} phải là chuỗi.',
  'Width (pixels)': 'Chiều rộng (px)',
  'Height (pixels)': 'Chiều cao (px)',
  Sizing: 'Cách đổi kích thước',
  'Keep aspect ratio': 'Giữ tỷ lệ ảnh',
  'Exact width and height': 'Dùng chiều rộng và chiều cao chính xác',
  'Resize images to an exact size or fit within a box.':
    'Đổi ảnh sang kích thước chính xác hoặc vừa trong khung.',
  'Reduce image size with adjustable JPEG or WebP quality.':
    'Giảm dung lượng ảnh bằng cách điều chỉnh chất lượng JPEG hoặc WebP.',
  'Base name': 'Tên cơ sở',
  'Start at': 'Bắt đầu từ',
  'Target peak (dBFS)': 'Mức đỉnh đích (dBFS)',
  'Browser-decodable MP3, AAC or Ogg': 'MP3, AAC hoặc Ogg do trình duyệt giải mã',
  'Download a frame at a specific playback time.': 'Tải xuống khung hình tại một mốc thời gian trong video.',
  'Capture evenly spaced video frames in a contact sheet.':
    'Tạo bảng ảnh từ các khung hình cách đều nhau trong video.',
  'Frame time (seconds)': 'Thời điểm lấy khung hình (giây)',
  'Thumbnail count': 'Số ảnh thu nhỏ',
  Columns: 'Số cột',
  'Thumbnail width (pixels)': 'Chiều rộng ảnh thu nhỏ (px)',
  'The browser blocked or altered the image pixels. PNG export stopped to avoid an incorrect file. Try another browser.':
    'Trình duyệt đã chặn hoặc thay đổi điểm ảnh. Ứng dụng đã dừng xuất PNG để tránh tạo tệp sai. Hãy thử trình duyệt khác.',
  'The browser could not decode or seek this video. Try a supported MP4 or WebM file.':
    'Trình duyệt không thể giải mã hoặc tua video này. Hãy thử tệp MP4 hoặc WebM được hỗ trợ.',
  'The browser could not confirm a frame near {time} seconds. Keep this tab visible and try a nearby time or a different video encoding.':
    'Trình duyệt không thể xác nhận khung hình gần mốc {time} giây. Giữ thẻ này hiển thị và thử mốc gần đó hoặc video có mã hóa khác.',
  'Keep this tab visible so the browser can render the video frame, then retry.':
    'Giữ thẻ này hiển thị để trình duyệt dựng khung hình, rồi thử lại.',
  Resolution: 'Độ phân giải',
  Indentation: 'Thụt lề',
  'Clipboard access is unavailable. You can select or download the result.':
    'Không truy cập được bộ nhớ tạm. Bạn có thể chọn hoặc tải xuống kết quả.',
  'Search this catalog': 'Tìm trong danh mục này',
  'View all {count} matching tools': 'Xem cả {count} công cụ phù hợp',
  'Open the filtered catalog': 'Mở danh mục đã lọc',
  'Clear search': 'Xóa tìm kiếm',
  'No matching tools': 'Không có công cụ phù hợp',
  'Browse all tools': 'Duyệt tất cả công cụ',
  'No favorites yet': 'Chưa có mục yêu thích',
  'No recent tools': 'Chưa có công cụ gần đây',
  'Try a different name or keyword.': 'Thử tên hoặc từ khóa khác.',
  'Use the star on any tool to save it here.': 'Chọn ngôi sao trên công cụ để lưu tại đây.',
  'Tools appear here after you open them.': 'Công cụ sẽ xuất hiện tại đây sau khi bạn mở.',
  'File results': 'Kết quả từng tệp',
  'Batch review: {done} succeeded · {failed} failed':
    'Kết quả hàng loạt: {done} thành công · {failed} thất bại',
  'Completed with errors': 'Hoàn tất nhưng có lỗi',
  'Download successful files as ZIP': 'Tải tệp xử lý thành công dưới dạng ZIP',
  'Save successful files to workspace': 'Lưu tệp xử lý thành công vào không gian tệp',
  'Send successful files to tool': 'Chuyển tệp xử lý thành công đến công cụ',
  'Preview {file}': 'Xem trước {file}',
  'One or more JPEG, PNG or WebP images': 'Một hoặc nhiều ảnh JPEG, PNG hoặc WebP',
  'One JPEG per image, with metadata removed': 'Một tệp JPEG cho mỗi ảnh, đã xóa siêu dữ liệu',
  'One PDF with one page per image': 'Một PDF, mỗi ảnh một trang',
  'One PDF without interactive or structured content':
    'Một tệp PDF không có nội dung tương tác hoặc cấu trúc',
  'One PNG per PDF page': 'Một ảnh PNG cho mỗi trang PDF',
  'One or more browser-decodable recordings': 'Một hoặc nhiều bản ghi mà trình duyệt đọc được',
  'One normalized PCM WAV per recording': 'Một tệp PCM WAV đã chuẩn hóa cho mỗi bản ghi',
  'One or more files, including empty files': 'Một hoặc nhiều tệp, kể cả tệp rỗng',
  'One ZIP with renamed entries in input order': 'Một tệp ZIP chứa tệp đã đổi tên theo thứ tự đầu vào',
  'A JSON array of objects with scalar cells': 'Một mảng JSON các đối tượng có giá trị đơn',
  'One CSV, preserving numeric spelling': 'Một tệp CSV giữ nguyên cách viết các số',
  'Use sample inputs': 'Dùng đầu vào mẫu',
  'Use sample inputs for {preset}': 'Dùng đầu vào mẫu cho {preset}',
  'Workflow actions': 'Thao tác quy trình',
  '{file} is incompatible with the first step. Choose a supported input format.':
    'Tệp {file} không tương thích với bước đầu. Chọn định dạng đầu vào được hỗ trợ.',
  '{file}: {reason}': '{file}: {reason}',
  'This browser could not create the sample image.': 'Trình duyệt không tạo được ảnh mẫu.',
  'Your browser cannot encode {format}. Select another output format.':
    'Trình duyệt không mã hóa được {format}. Chọn định dạng đầu ra khác.',
  'Choose a JPEG, PNG or WebP image with a valid file signature.':
    'Chọn ảnh JPEG, PNG hoặc WebP có chữ ký định dạng hợp lệ.',
  '1 selected file will open as input.': 'Một tệp đã chọn sẽ được mở làm đầu vào.',
  'A new build is ready. Reloading clears temporary files and running jobs.':
    'Đã có bản mới. Tải lại sẽ xóa tệp tạm và dừng tác vụ đang chạy.',
  'Add at least one step to run this workflow.': 'Thêm ít nhất một bước để chạy quy trình.',
  'Add files from device': 'Thêm tệp từ thiết bị',
  'Add files here or save output from any file tool.':
    'Thêm tệp tại đây hoặc lưu kết quả từ bất kỳ công cụ xử lý tệp nào.',
  'Added to the processing queue.': 'Đã thêm vào hàng đợi xử lý.',
  'Adjust compression': 'Điều chỉnh mức nén',
  'All {count} tools process data in this browser. The app loads code and assets from its own host. Utility404 has no accounts, analytics, ads, or file uploads.':
    'Cả {count} công cụ xử lý dữ liệu trong trình duyệt này. Ứng dụng tải mã và tài nguyên từ máy chủ lưu trữ ứng dụng. Utility404 không có tài khoản, phân tích truy cập, quảng cáo hay tải tệp lên máy chủ.',
  'Arrange every page in a new order.': 'Sắp xếp lại toàn bộ các trang.',
  Author: 'Tác giả',
  'Background jobs': 'Tác vụ nền',
  'Browser storage': 'Dung lượng trình duyệt',
  'Cached tool resources': 'Tài nguyên công cụ đã lưu đệm',
  'Cached tool resources cleared.': 'Đã xóa tài nguyên công cụ trong bộ nhớ đệm.',
  Cancel: 'Hủy',
  'Cancel ZIP export': 'Hủy xuất ZIP',
  'Cancel job': 'Hủy tác vụ',
  'Cancel workflow': 'Hủy quy trình',
  Canceled: 'Đã hủy',
  'Chain compatible tools and process a batch in one run.':
    'Kết nối các công cụ tương thích để xử lý hàng loạt trong một lần chạy.',
  'Change the document information dictionary in a new copy.':
    'Sửa từ điển thông tin tài liệu trong một bản sao mới.',
  'Change your file selection to find a compatible tool.': 'Đổi các tệp đã chọn để tìm công cụ tương thích.',
  'Check the same host for a newer version.': 'Kiểm tra phiên bản mới trên cùng máy chủ.',
  'Checks the PDF signature and rejects unreadable or encrypted PDFs.':
    'Kiểm tra chữ ký định dạng PDF và từ chối tệp không đọc được hoặc đã mã hóa.',
  'Checks the image signature, rejects animated inputs, and validates the decoded dimensions.':
    'Kiểm tra chữ ký tệp ảnh, từ chối ảnh động và kiểm tra kích thước sau khi giải mã.',
  'Choose a PDF with a valid file signature.': 'Chọn tệp có chữ ký định dạng PDF hợp lệ.',
  'Choose a Workflow JSON object.': 'Chọn một đối tượng JSON mô tả quy trình.',
  'Choose a named Utility404 workflow in format version 1.':
    'Chọn quy trình Utility404 có tên, dùng định dạng phiên bản 1.',
  'Choose a tool': 'Chọn công cụ',
  'Choose at least 1 file.': 'Chọn ít nhất 1 tệp.',
  'Choose at least one input file.': 'Chọn ít nhất một tệp đầu vào.',
  'Choose at least {count} files.': 'Chọn ít nhất {count} tệp.',
  'Choose from workspace': 'Chọn từ không gian tệp',
  'Choose input files to run these steps.': 'Chọn tệp đầu vào để chạy các bước này.',
  'Choose pages within 1–{count}, with ranges in ascending order.':
    'Chọn trang từ 1 đến {count} và nhập mỗi khoảng theo thứ tự tăng dần.',
  'Choose up to {count} files for this operation.': 'Chọn tối đa {count} tệp cho thao tác này.',
  'Choose workflow files': 'Chọn tệp cho quy trình',
  'Clear fields left blank': 'Xóa nội dung các trường để trống',
  'Clear finished jobs': 'Xóa tác vụ đã kết thúc',
  Close: 'Đóng',
  'Combine PDF documents in the order you choose.': 'Gộp các tài liệu PDF theo thứ tự bạn chọn.',
  Completed: 'Hoàn tất',
  'Completed, failed and canceled jobs appear here during this session.':
    'Tác vụ hoàn tất, thất bại hoặc đã hủy trong phiên này xuất hiện tại đây.',
  'Compress and anonymize images': 'Nén ảnh và xóa siêu dữ liệu',
  Confirm: 'Xác nhận',
  'Convert audio and normalize peaks': 'Chuyển âm thanh và chuẩn hóa mức đỉnh',
  'Copy a selection of pages into a new PDF.': 'Sao chép các trang đã chọn sang tệp PDF mới.',
  'Could not clear the tool caches. Wait for any pack installation and try again.':
    'Không thể xóa bộ nhớ đệm. Chờ gói đang cài đặt hoàn tất rồi thử lại.',
  'Could not install the offline pack. Check your connection and browser storage, then retry.':
    'Không cài được gói ngoại tuyến. Kiểm tra kết nối và dung lượng trình duyệt rồi thử lại.',
  'Creating ZIP…': 'Đang tạo ZIP…',
  'Delete all saved copies in this browser, including {saved} in this tab. These files stay temporary here until you reload or close this tab.':
    'Xóa mọi bản sao đã lưu trong trình duyệt, gồm {saved} tệp trong thẻ này. Các tệp đó chỉ còn tạm thời đến khi bạn tải lại hoặc đóng thẻ.',
  'Delete saved files from local browser storage.': 'Xóa tệp đã lưu trong trình duyệt.',
  'Delete saved workflows': 'Xóa quy trình đã lưu',
  'Delete selected pages from a new copy of a PDF.': 'Xóa các trang đã chọn khỏi bản sao PDF mới.',
  'Delete the list of recently opened tools.': 'Xóa danh sách công cụ đã mở gần đây.',
  'Delete workflow {name}': 'Xóa quy trình {name}',
  'Destination tool': 'Công cụ nhận tệp',
  'Disable saving and delete stored copies': 'Tắt lưu tệp và xóa bản sao đã lưu',
  'Dismiss notification': 'Đóng thông báo',
  'Download result': 'Tải kết quả xuống',
  'Download selection as ZIP': 'Tải tệp đã chọn dưới dạng ZIP',
  'Download text': 'Tải văn bản xuống',
  'Download {file}': 'Tải xuống {file}',
  'Edits the PDF Info dictionary. Embedded XMP metadata is preserved, so a viewer that prefers XMP can still display the original values.':
    'Chỉnh sửa từ điển Info của PDF. Siêu dữ liệu XMP nhúng được giữ nguyên, nên trình đọc ưu tiên XMP có thể vẫn hiển thị giá trị ban đầu.',
  'Enter at least one page number.': 'Nhập ít nhất một số trang.',
  'Enter every page exactly once to reorder the document.':
    'Nhập mỗi trang đúng một lần để sắp xếp lại tài liệu.',
  'Enter watermark text.': 'Nhập văn bản đóng dấu.',
  'Enter {label} between {min} and {max} as a whole number.': 'Nhập {label} là số nguyên từ {min} đến {max}.',
  'Enter {label} between {min} and {max}.': 'Nhập {label} từ {min} đến {max}.',
  'Estimate for this origin, including application assets. Your browser controls its quota.':
    'Dung lượng ước tính cho trang web này, gồm tài nguyên ứng dụng. Hạn mức do trình duyệt quản lý.',
  'Estimate unavailable': 'Không có số liệu ước tính',
  'Estimated memory exceeds the {limit} MiB working budget. Try smaller files, fewer files per batch, or a lower output resolution.':
    'Bộ nhớ ước tính vượt mức {limit} MiB dành cho xử lý. Thử dùng tệp nhỏ hơn, bớt tệp trong mỗi lượt hoặc giảm độ phân giải đầu ra.',
  'Export JSON': 'Xuất JSON',
  'Export selected pages as separate PNG files.': 'Xuất các trang đã chọn thành các tệp PNG riêng.',
  'Export settings': 'Xuất cài đặt',
  'Extract PDF pages and export PNGs': 'Trích trang PDF và xuất PNG',
  'Extract the searchable text layer from PDF pages.': 'Trích lớp văn bản có thể tìm kiếm từ các trang PDF.',
  Failed: 'Thất bại',
  'Favorite {tool}': 'Yêu thích {tool}',
  'Field values (JSON)': 'Giá trị trường (JSON)',
  'File saving enabled. Select which files to keep.': 'Đã bật lưu tệp. Chọn các tệp bạn muốn giữ lại.',
  'Files added to the local workspace.': 'Đã thêm tệp vào không gian cục bộ.',
  'Files and transfers': 'Tệp và chuyển tệp',
  'Files · {count}': 'Tệp · {count}',
  'Font size (points)': 'Cỡ chữ (pt)',
  'For offline use, install {pack}.': 'Để dùng ngoại tuyến, hãy cài {pack}.',
  'Format JSON and export CSV': 'Định dạng JSON và xuất CSV',
  'From workspace': 'Từ không gian tệp',
  'Import JSON': 'Nhập JSON',
  'Import workflow file': 'Nhập tệp quy trình',
  'Input size': 'Dung lượng đầu vào',
  'JPEG / WebP quality (%)': 'Chất lượng JPEG / WebP (%)',
  'Keep at least one page in the output PDF.': 'Giữ lại ít nhất một trang trong PDF đầu ra.',
  'Keep files together and reuse results across tools.': 'Quản lý tệp và dùng lại kết quả giữa các công cụ.',
  'Keep generated names': 'Giữ tên tự động',
  'Keywords (comma-separated)': 'Từ khóa (cách nhau bằng dấu phẩy)',
  'Loading offline controls…': 'Đang tải tùy chọn ngoại tuyến…',
  'Loading preview…': 'Đang tải bản xem trước…',
  'Loading workflows…': 'Đang tải quy trình…',
  'Loading workspace…': 'Đang tải không gian tệp…',
  'Local data controls': 'Quản lý dữ liệu cục bộ',
  'Local preferences': 'Tùy chọn cục bộ',
  'Local settings reset.': 'Đã đặt lại cài đặt cục bộ.',
  'Manage files': 'Quản lý tệp',
  'Margin (points)': 'Lề (pt)',
  'Match image': 'Theo kích thước ảnh',
  'Module workers, OffscreenCanvas and current PDF.js browser APIs.':
    'Cần worker dạng mô-đun, OffscreenCanvas và các API trình duyệt hiện hành của PDF.js.',
  'Move step {index} down': 'Di chuyển bước {index} xuống',
  'Move step {index} up': 'Di chuyển bước {index} lên',
  'Move {file} down': 'Di chuyển {file} xuống',
  'Move {file} up': 'Di chuyển {file} lên',
  Navigate: 'Di chuyển',
  'New page order': 'Thứ tự trang mới',
  'No processing history': 'Chưa có lịch sử xử lý',
  'Offline and installation': 'Ngoại tuyến và cài đặt',
  'Offline installation requires a production build on HTTPS or localhost.':
    'Cài đặt ngoại tuyến cần bản sản xuất qua HTTPS hoặc localhost.',
  'Offline pack installed.': 'Đã cài gói ngoại tuyến.',
  'Offline readiness has not been confirmed.': 'Chưa xác nhận được khả năng dùng ngoại tuyến.',
  'Offline readiness unknown': 'Chưa rõ khả năng dùng ngoại tuyến',
  Open: 'Mở',
  'Open tool': 'Mở công cụ',
  'Opacity (%)': 'Độ đục (%)',
  'Output quality (%)': 'Chất lượng đầu ra (%)',
  'Output size': 'Dung lượng đầu ra',
  'Overlay a translucent text watermark on selected pages.':
    'Thêm dấu văn bản trong suốt lên các trang đã chọn.',
  'PDFs are held in memory. Changes are saved in a new file. Digitally signed PDFs are rejected by editing tools.':
    'PDF được giữ trong bộ nhớ. Các thay đổi được lưu vào tệp mới. Công cụ chỉnh sửa từ chối PDF có chữ ký số.',
  'Page assembly supports PDFs without forms, annotations, bookmarks, tagged structure or attachments. The source remains unchanged.':
    'Chỉ ghép hoặc sắp xếp trang trong PDF không có biểu mẫu, chú thích, dấu trang, cấu trúc gắn thẻ hoặc tệp đính kèm. Tệp gốc được giữ nguyên.',
  'Page number': 'Số trang',
  'Page size': 'Khổ trang',
  'Page {page} appears more than once.': 'Trang {page} xuất hiện nhiều hơn một lần.',
  Pages: 'Trang',
  'Place each JPEG, PNG or WebP image on a PDF page.': 'Đặt mỗi ảnh JPEG, PNG hoặc WebP lên một trang PDF.',
  'Preparing…': 'Đang chuẩn bị…',
  'Preview of {file}': 'Xem trước {file}',
  'Processing canceled.': 'Đã hủy xử lý.',
  'Processing history': 'Lịch sử xử lý',
  'Processing history cleared.': 'Đã xóa lịch sử xử lý.',
  'Processing queue': 'Hàng đợi xử lý',
  'Processing stays on this device': 'Dữ liệu được xử lý trên thiết bị này',
  'Provide the expected input type.': 'Cung cấp đúng loại đầu vào.',
  'Queue inputs and status live in this tab. You can navigate between tools while a job runs. Reloading or closing the tab releases every queue input.':
    'Đầu vào và trạng thái hàng đợi nằm trong thẻ này. Bạn có thể đổi công cụ khi tác vụ chạy. Tải lại hoặc đóng thẻ sẽ giải phóng đầu vào của mọi tác vụ.',
  'Queue is empty': 'Hàng đợi đang trống',
  Queued: 'Đang chờ',
  'Ready offline': 'Sẵn sàng dùng ngoại tuyến',
  'Recent tool history': 'Lịch sử công cụ gần đây',
  'Recent tools cleared.': 'Đã xóa danh sách công cụ gần đây.',
  'Remove all stored workflow definitions from this browser.':
    'Xóa mọi định nghĩa quy trình đã lưu trong trình duyệt này.',
  'Remove empty files and try again.': 'Bỏ các tệp rỗng rồi thử lại.',
  'Remove saved copies for this browser profile, including {saved} in this tab. Temporary files and inputs retained by the queue can be managed in Local Workspace.':
    'Xóa bản sao đã lưu trong hồ sơ trình duyệt này, gồm {saved} tệp trong thẻ hiện tại. Quản lý tệp tạm và đầu vào hàng đợi trong Không gian tệp cục bộ.',
  'Remove selected': 'Xóa mục đã chọn',
  'Remove step {index}': 'Xóa bước {index}',
  'Remove workflow file {file}': 'Bỏ tệp {file} khỏi quy trình',
  'Remove {count} finished job entries and any inputs they retained for retry. Active jobs and files already in Local Workspace are managed separately.':
    'Xóa {count} mục tác vụ đã kết thúc và đầu vào được giữ để thử lại. Quản lý riêng tác vụ đang chạy và tệp trong Không gian tệp cục bộ.',
  'Remove {file}': 'Bỏ tệp {file}',
  'Remove {temp} temporary files and {saved} saved copies shown here. This also clears the previous undo and any pending transfer. Queue inputs and results already open in a tool stay in this tab.':
    'Xóa {temp} tệp tạm và {saved} bản sao đã lưu đang hiển thị. Thao tác này cũng xóa dữ liệu hoàn tác và chuyển tệp đang chờ. Đầu vào hàng đợi và kết quả đã mở trong công cụ vẫn ở thẻ này.',
  'Remove {temp} temporary files and {saved} saved copies shown here. Undo is available for the temporary files only.':
    'Xóa {temp} tệp tạm và {saved} bản sao đã lưu đang hiển thị. Chỉ có thể hoàn tác với tệp tạm.',
  'Remove the saved workflow definitions ({workflows}) and their text options ({textOptions}) from this browser. Settings and files have separate controls.':
    'Xóa {workflows} định nghĩa quy trình và {textOptions} mục văn bản đã lưu trong trình duyệt. Cài đặt và tệp được quản lý riêng.',
  'Rename files and create a ZIP': 'Đổi tên tệp và tạo ZIP',
  'Reset appearance, favorites, recent tools and tool options. To delete workflows or files, use Privacy Center.':
    'Đặt lại giao diện, mục yêu thích, công cụ gần đây và tùy chọn công cụ. Để xóa quy trình hoặc tệp, hãy dùng Trung tâm quyền riêng tư.',
  'Reset appearance, favorites, recent tools and tool options. Use the separate controls for workflows, saved files and cached engines.':
    'Đặt lại giao diện, mục yêu thích, công cụ gần đây và tùy chọn công cụ. Quy trình, tệp đã lưu và bộ xử lý đã lưu đệm có mục quản lý riêng.',
  'Reset local settings': 'Đặt lại cài đặt cục bộ',
  'Resize images and make a PDF': 'Đổi kích thước ảnh và tạo PDF',
  Result: 'Kết quả',
  'Result copied.': 'Đã sao chép kết quả.',
  'Retry job': 'Thử lại tác vụ',
  'Reusable automations': 'Quy trình có thể dùng lại',
  'Review workflows': 'Xem quy trình',
  Running: 'Đang chạy',
  'Save each page as its own PDF file.': 'Lưu mỗi trang thành một tệp PDF riêng.',
  'Save selected locally': 'Lưu tệp đã chọn trên thiết bị',
  'Save workflow locally': 'Lưu quy trình trên thiết bị',
  'Saved copies': 'Bản sao đã lưu',
  'Saved definitions can include text you entered in step options, such as a filename or watermark. Workflow input and results stay in the open workflow unless you save or export them.':
    'Định nghĩa đã lưu có thể chứa văn bản bạn nhập trong tùy chọn của mỗi bước, như tên tệp hoặc dấu văn bản. Đầu vào và kết quả chỉ nằm trong quy trình đang mở trừ khi bạn lưu hoặc xuất chúng.',
  'Saved files deleted.': 'Đã xóa tệp đã lưu.',
  'Saved locally': 'Đã lưu trên thiết bị',
  'Saved options applied.': 'Đã áp dụng tùy chọn đã lưu.',
  'Saved workflow counts are unavailable.': 'Không đọc được số lượng quy trình đã lưu.',
  'Saved workflows deleted.': 'Đã xóa quy trình đã lưu.',
  'Saving disabled and stored copies deleted.': 'Đã tắt lưu tệp và xóa các bản sao lưu.',
  'Search results': 'Kết quả tìm kiếm',
  'See how Utility404 handles data on this device.':
    'Xem Utility404 xử lý dữ liệu trên thiết bị này như thế nào.',
  'Select a compatible tool': 'Chọn công cụ tương thích',
  'Select files above to keep them in this browser. New files start as temporary.':
    'Chọn các tệp ở trên để giữ trong trình duyệt. Tệp mới ban đầu chỉ là tệp tạm.',
  'Select {file}': 'Chọn {file}',
  'Selection removed.': 'Đã xóa mục đã chọn.',
  'Selection saved on this device.': 'Đã lưu mục đã chọn trên thiết bị.',
  'Send files to a tool': 'Chuyển tệp sang công cụ',
  'Session history': 'Lịch sử phiên',
  'Settings reset.': 'Đã đặt lại cài đặt.',
  'Show more files': 'Hiện thêm tệp',
  'Size change': 'Chênh lệch dung lượng',
  'Step {index} ({tool}) accepts up to {required} files. Reduce the number of files it receives.':
    'Bước {index} ({tool}) nhận tối đa {required} tệp. Hãy giảm số tệp đầu vào.',
  'Step {index} ({tool}) cannot accept the output of {previous}.':
    'Bước {index} ({tool}) không nhận được đầu ra từ {previous}.',
  'Step {index} ({tool}) needs at least {required} files and can receive only {possible}. Change the preceding step to produce more files, or remove this step.':
    'Bước {index} ({tool}) cần ít nhất {required} tệp nhưng chỉ có thể nhận {possible} tệp. Hãy sửa bước trước để tạo thêm tệp hoặc bỏ bước này.',
  'Step {index} ({tool}) needs at least {required} files and can receive only {possible}. Select more input files.':
    'Bước {index} ({tool}) cần ít nhất {required} tệp nhưng chỉ nhận {possible} tệp. Hãy chọn thêm tệp đầu vào.',
  'Step {index} ({tool}): {reason}': 'Bước {index} ({tool}): {reason}',
  'Step {step} of {total}': 'Bước {step} trên {total}',
  'Steps run from top to bottom.': 'Các bước chạy từ trên xuống dưới.',
  Subject: 'Chủ đề',
  'Supports Latin text, including Vietnamese. Some characters, including emoji, are unavailable. Digitally signed files are rejected.':
    'Hỗ trợ văn bản hệ chữ Latinh, gồm tiếng Việt. Một số ký tự, ví dụ emoji, không được hỗ trợ. PDF có chữ ký số sẽ bị từ chối.',
  'Supports Vietnamese and other Latin text.': 'Hỗ trợ tiếng Việt và văn bản hệ chữ Latinh khác.',
  Temporary: 'Tạm thời',
  'Temporary files disappear when you reload or close this tab.':
    'Tệp tạm sẽ mất khi bạn tải lại hoặc đóng thẻ này.',
  Text: 'Văn bản',
  'The app shell and foundation tools are ready offline. Tool assets also cache as you use them.':
    'Giao diện và công cụ cơ bản đã sẵn sàng ngoại tuyến. Tài nguyên công cụ cũng được lưu đệm khi bạn sử dụng.',
  'The cache size is unavailable.': 'Không đọc được dung lượng bộ nhớ đệm.',
  'The input and output are the same size.': 'Đầu vào và kết quả có cùng dung lượng.',
  'Preparing offline access…': 'Đang chuẩn bị để dùng ngoại tuyến…',
  'Checking offline availability…': 'Đang kiểm tra khả năng dùng ngoại tuyến…',
  'Retry offline setup': 'Thử lại thiết lập ngoại tuyến',
  'This browser blocked offline storage. You can still use tools online. Allow site storage and try again.':
    'Trình duyệt đã chặn bộ nhớ ngoại tuyến. Bạn vẫn có thể dùng công cụ khi có mạng. Hãy cho phép trang lưu dữ liệu rồi thử lại.',
  'Offline setup failed. Check your connection and available storage, then try again.':
    'Chưa thể thiết lập chế độ ngoại tuyến. Hãy kiểm tra kết nối và dung lượng trống rồi thử lại.',
  'Offline setup is taking longer than expected. You can keep using the app online or retry.':
    'Thiết lập ngoại tuyến đang mất nhiều thời gian. Bạn có thể tiếp tục dùng khi có mạng hoặc thử lại.',
  'The processing engine stopped. Try fewer or smaller files. You can also reopen the tool to release this tab’s resources.':
    'Bộ xử lý đã dừng. Thử bớt tệp hoặc chọn tệp nhỏ hơn. Bạn cũng có thể mở lại công cụ để giải phóng tài nguyên của thẻ.',
  'The result is larger than the input.': 'Kết quả lớn hơn đầu vào.',
  'The result is smaller than the input.': 'Kết quả nhỏ hơn đầu vào.',
  'The selected steps can run in this order.': 'Có thể chạy các bước đã chọn theo thứ tự này.',
  'The tool returned no files.': 'Công cụ không trả về tệp.',
  'The tool returned no text.': 'Công cụ không trả về văn bản.',
  'The watermark font cannot display {code}. Remove that character and try again.':
    'Phông chữ đóng dấu không hiển thị được ký tự {code}. Xóa ký tự đó rồi thử lại.',
  'The watermark font could not load. Install the PDF offline pack or reconnect and retry.':
    'Không tải được phông chữ đóng dấu. Cài gói PDF ngoại tuyến hoặc kết nối lại rồi thử lại.',
  'The workflow contains an unsupported property.': 'Quy trình có một thuộc tính chưa được hỗ trợ.',
  'The workspace has no compatible files.': 'Không gian tệp không có tệp tương thích.',
  'This PDF contains interactive or structured content that page assembly cannot safely preserve.':
    'PDF này có nội dung tương tác hoặc có cấu trúc mà thao tác xử lý trang không thể giữ an toàn.',
  'This document has editing permissions or signatures that this tool cannot preserve.':
    'Công cụ không thể giữ nguyên quyền chỉnh sửa hoặc chữ ký trong tài liệu này.',
  'This step does not support one or more input file types.':
    'Bước này không hỗ trợ định dạng của ít nhất một tệp đầu vào.',
  'This tool cannot edit signed PDFs, signature fields or XFA forms.':
    'Công cụ không thể sửa PDF đã ký, trường chữ ký hoặc biểu mẫu XFA.',
  Title: 'Tiêu đề',
  'Tool names, time and outcomes in this tab.': 'Tên công cụ, thời gian và kết quả trong thẻ này.',
  'Tool options saved.': 'Đã lưu tùy chọn công cụ.',
  'Tool output': 'Kết quả công cụ',
  'Undo remove': 'Hoàn tác xóa',
  'Unknown format': 'Định dạng chưa xác định',
  'Untitled workflow': 'Quy trình chưa đặt tên',
  'Update check completed.': 'Đã kiểm tra cập nhật.',
  'Updating the cache…': 'Đang cập nhật bộ nhớ đệm…',
  'Use Add to queue from a tool to process inputs in the background.':
    'Dùng nút Thêm vào hàng đợi trong công cụ để xử lý tác vụ nền.',
  'Use comma-separated numbers and ranges, such as 1, 3-5. Leave blank for all pages.':
    'Dùng số trang và khoảng trang, cách nhau bằng dấu phẩy, ví dụ 1, 3-5. Để trống để chọn mọi trang.',
  'Use comma-separated numbers and ranges, such as 1, 3-5.':
    'Dùng số trang và khoảng trang, cách nhau bằng dấu phẩy, ví dụ 1, 3-5.',
  'Use page numbers and ranges such as 1, 3-5.': 'Nhập số trang và khoảng trang, ví dụ 1, 3-5.',
  'Use selected files': 'Dùng tệp đã chọn',
  'Use your browser’s install menu. On iOS, use Share and Add to Home Screen.':
    'Dùng menu cài đặt của trình duyệt. Trên iOS, chọn Chia sẻ rồi Thêm vào màn hình chính.',
  'Utility404 is installed on this device.': 'Utility404 đã được cài đặt trên thiết bị này.',
  'View workspace files': 'Xem tệp trong không gian làm việc',
  'Waiting for processing to finish.': 'Đang chờ xử lý hoàn tất.',
  'Watermark text': 'Văn bản đóng dấu',
  'Workflow canceled.': 'Đã hủy quy trình.',
  'Workflow completed.': 'Đã chạy xong quy trình.',
  'Workflow definition saved locally.': 'Đã lưu định nghĩa quy trình trên thiết bị.',
  'Workflow imported.': 'Đã nhập quy trình.',
  'Workflow input text': 'Văn bản đầu vào của quy trình',
  'Workflow result text': 'Văn bản kết quả của quy trình',
  'Workflow results added to workspace.': 'Đã thêm kết quả quy trình vào không gian tệp.',
  'Workspace files cleared.': 'Đã xóa tệp trong không gian làm việc.',
  'Workspace views': 'Các mục trong không gian tệp',
  stable: 'ổn định',
  experimental: 'thử nghiệm',
  'Any file': 'Mọi loại tệp',
  'a margin': 'lề',
  'font size': 'cỡ chữ',
  opacity: 'độ đục',
  '{count} active or waiting': '{count} tác vụ đang chạy hoặc chờ',
  '{count} assets · {size}': '{count} tài nguyên · {size}',
  '{count} cached assets from tool use. Clearing keeps the application shell.':
    '{count} tài nguyên công cụ đã lưu đệm. Xóa bộ nhớ đệm vẫn giữ lại giao diện ứng dụng.',
  '{count} files': '{count} tệp',
  '{count} files · {size}': '{count} tệp · {size}',
  '{count} job outcomes stored in this tab.': '{count} kết quả tác vụ được lưu trong thẻ này.',
  '{count} selected files will open as input.': '{count} tệp đã chọn sẽ được mở làm đầu vào.',
  '{done} / {total} files cached': 'Đã lưu đệm {done} / {total} tệp',
  '{done} / {total} processed': 'Đã xử lý {done} / {total}',
  '{favorites} favorites · {recent} recent tools': '{favorites} mục yêu thích · {recent} công cụ gần đây',
  '{file} could not be read. Choose a valid PDF without encryption.':
    'Không đọc được {file}. Hãy chọn tệp PDF hợp lệ và không mã hóa.',
  '{saved} saved locally · {temporary} temporary': '{saved} đã lưu trên thiết bị · {temporary} tạm thời',
  'Saved definitions ({workflows}) · With text options ({textWorkflows}) · Text fields ({textOptions})':
    '{workflows} quy trình đã lưu · {textWorkflows} có tùy chọn văn bản · {textOptions} trường văn bản',
}

# AI Usage Log — DAYORA

## Nguyên tắc ghi nhận

Nhật ký ghi cách từng thành viên sử dụng AI theo các giai đoạn thực tế của dự án. Trong mỗi giai đoạn, phần của từng người ghi rõ: hỏi AI gì, giữ gì, bỏ hoặc sửa gì và vì sao, đã kiểm tra thế nào, kết quả và tệp liên quan.

Codex chủ động cập nhật log sau mỗi công việc đáng kể khi làm trực tiếp trong repository và có quyền sửa tệp, theo AGENTS.md. Thành viên kiểm tra lại trước khi commit và push.

Không tự thu thập lịch sử từ các máy, tài khoản hoặc công cụ khác. Chỉ tổng hợp những thông tin đã quan sát hoặc được thành viên cung cấp. Không ghi hoạt động hướng dẫn thành thao tác đã hoàn thành.

Không tự gán đóng góp, kết quả kiểm thử hoặc quyết định cho người khác. Chỉ ghi "Nhóm thống nhất" khi đã có xác nhận. Không công khai thông tin bí mật hoặc hội thoại riêng tư.

## Giai đoạn 1: Khởi tạo tài liệu và quy trình phát triển

### Liêm · Codex

**Hỏi AI gì:** Hỗ trợ lập bộ tài liệu theo mẫu, thống nhất cách trình bày cho dự án cuối kỳ; hướng dẫn tạo kho, clone về máy, soạn tệp, commit và push; kiểm tra thay đổi công nghệ, lỗi đăng nhập GitHub và định dạng Markdown; thiết lập cách ghi log theo từng thành viên.

**Giữ lại gì:** Tên DAYORA; mua lẻ kết hợp Kit Builder; dữ liệu dự kiến khoảng 30 SKU, ba tình huống và nhóm từ 1 đến 8 người. Dùng danh sách tám vai trò người dùng cung cấp. Giữ FR01 đến FR17 trong phiên bản đầu; FR18 là nâng cao có điều kiện. Tổ chức README, REQUIREMENTS, PROJECT_PLAN và AGENTS theo mẫu đã cung cấp.

**Bỏ hoặc sửa gì, vì sao:**

* Chuyển bộ công nghệ Laravel, Blade, Bootstrap và MySQL sang NestJS, React, Tailwind CSS và PostgreSQL trên Supabase theo trao đổi người dùng cung cấp. Codex đề xuất bổ sung TypeScript, Vite, VNPay Sandbox và Supabase Storage; đây là lựa chọn tài liệu, chưa phải các dịch vụ đã được cài hoặc tích hợp.
* Không sao chép cách dẫn số nhiệm vụ bài tập vào tài liệu phát triển. Repository trình bày trực tiếp mục tiêu, yêu cầu và công việc của DAYORA.
* Đổi tên kho mới thành ecommerce-dayora-project để phản ánh toàn bộ dự án; không giới hạn tên ở cải tiến giao diện.
* Dùng quy trình tạo tệp trên máy, commit và push. Khi phát hiện ký hiệu Markdown bị thoát bằng dấu gạch chéo ngược, hướng dẫn sửa trên GitHub và đồng bộ về máy.
* Chỉnh cách ghi nhật ký: chia giai đoạn, tách từng thành viên và ghi việc giữ, sửa hoặc bỏ cùng lý do; không chỉ ghi danh sách prompt và không điền trước đóng góp của cả nhóm.

**Đã kiểm tra thế nào:**

* Đọc file Word nhóm cung cấp để đối chiếu ảnh hưởng của thay đổi công nghệ; không tìm thấy tên bộ công nghệ cũ trong phần văn bản được trích xuất.
* Quan sát ảnh kết quả Git do Liêm cung cấp: clone kho trống thành công; README và REQUIREMENTS được commit, push thành công. Liêm xác nhận hoàn thành các bước tiếp theo cho PROJECT_PLAN.
* Đọc trực tiếp README trên máy để xác định các ký tự bị thoát như dấu thăng, dấu sao và dấu chấm. Việc sửa các tệp trên GitHub được hướng dẫn; không mặc định mọi tệp đã được đồng bộ nếu chưa có xác minh.
* Đọc và chỉnh trực tiếp AGENTS.md trên máy, sửa định dạng và bổ sung quy tắc Codex chủ động ghi log. Kiểm tra tệp ghi lại khớp bản đã chuẩn bị; Liêm xác nhận hoàn tất bước commit và push.
* Kiểm tra AI_USAGE_LOG.md chưa tồn tại trước khi tạo bản đầu. Soát nội dung dựa trên cuộc trao đổi thực tế; chưa có thành viên duyệt riêng bản log này.

**Kết quả và giới hạn:** Đã có bộ tài liệu khởi tạo và quy tắc cập nhật log. Chưa thực hiện viết mã chức năng, chạy kiểm thử ứng dụng hoặc triển khai website trong các công việc được ghi ở đây. Các chính sách nghiệp vụ còn mở trong REQUIREMENTS.md vẫn cần được xác nhận.

**Tệp liên quan:** [README.md](../../README.md), [REQUIREMENTS.md](../../REQUIREMENTS.md), [PROJECT_PLAN.md](../../PROJECT_PLAN.md), [AGENTS.md](../../AGENTS.md), AI_USAGE_LOG.md.

**Trạng thái kiểm tra:** Chờ Liêm rà soát và xác nhận bản nhật ký ban đầu. Các lựa chọn do AI đề xuất chỉ được xem là quyết định đã duyệt khi có xác nhận tương ứng.

### Kết quả phối hợp được ghi nhận

Liêm cung cấp danh sách tám vai trò nhóm đã chốt. Sau đó Liêm cung cấp hướng công nghệ mới từ trao đổi với thành viên nhóm và yêu cầu tiếp tục tài liệu theo hướng này. Nhật ký không suy ra cách từng thành viên đã sử dụng AI từ vai trò được giao.

Phần sử dụng AI của thành viên khác sẽ được bổ sung dưới tên người đó trong giai đoạn tương ứng khi có nội dung làm việc thực tế hoặc minh chứng được cung cấp.

## Ghi chú

Bản nhật ký ban đầu được tổng hợp từ cuộc trao đổi và các tệp, ảnh đã được cung cấp, không phải bản thu tự động toàn bộ hội thoại. Không tự suy ngày thực hiện cho từng lượt khi chưa có mốc xác nhận.

Các đợt tiếp theo được cập nhật cùng công việc phát sinh. Nếu không thể sửa log do thiếu quyền, thiếu dữ liệu hoặc xung đột, Codex phải báo rõ; thành viên vẫn cần kiểm tra trước khi commit và push.


## Bổ sung cơ chế nhật ký theo thành viên

Từ đợt thiết lập này, nhật ký chi tiết được nối thêm vào từng tệp cá nhân. Phần tổng hợp cũ phía trên được giữ nguyên như bản hồi cứu ban đầu, không đổi thời gian hoặc kết luận cũ. Các quy tắc chỉ nối thêm trong tệp rule áp dụng cho các mục ghi mới; có khác biệt về hướng dẫn cũ thì dùng quy tắc được dẫn ở đây và AGENTS.md hiện hành.

* [Quy tắc ghi nhật ký](ai-logging-rules.md)
* [Mẫu đủ 7 trường theo yêu cầu môn học](TEMPLATE.md)
* [Liêm](liem.md)
* [Đạt](dat.md)
* [Thành](thanh.md)
* [Phúc](phuc.md)
* [Hoàn](hoan.md)
* [Châu](chau.md)
* [Ngọc](ngoc.md)
* [Kiệt](kiet.md)

Tệp mỗi người là nơi ghi các phiên làm việc theo phase. Chưa có mục của một thành viên không có nghĩa người đó không dùng AI; chỉ có nghĩa chưa có hoạt động được ghi nhận và xác minh tại đây.

Phân tích ChatGPT và phản biện Gemini cần được bổ sung hồi cứu vào đúng log khi xác nhận người thực hiện, kèm prompt, kết quả, xử lý phản biện và người kiểm tra. Không tự gán các hoạt động này cho Liêm hoặc thành viên khác.

## Hồi cứu phiên DAYORA tại bản khác

- 2026-11-02T11:42:51+07:00 — Theo yêu cầu Liêm, nối 29 mục LIEM-20261102-C84A29F1-001 đến 029 và ghi chú nguồn trong [nhật ký Liêm](liem.md). Các hoạt động thuộc repository cũ; không xác nhận trạng thái bản Setup. Mục chuyển: LIEM-20261102-1BCB88C7-001.

- 2026-11-02T23:42:00+07:00 — Phúc: dựng lại task HW-P0-FD2-1 vì page/CSS và các mục log trước không còn sau pull main; 8 ảnh còn ở assets/images; [mục PHUC-20261102-C6B827-001](phuc.md#buổi-2--khôi-phục-hw-p0-fd2-1-sau-pull-main--phuc-20261102-c6b827-001). Chờ Phúc review; chưa chạy kiểm thử/trình duyệt.
- 2026-11-02T23:51:09+07:00 — Phúc: hồi cứu các yêu cầu hướng dẫn HTML/CSS, phát triển và review HW-P0-FD2-1, đồng thời ghi nhận commit ebc9a23 đã push lên HongPhuc; thời điểm trao đổi trước pull chưa xác minh. [Mục PHUC-20261102-C6B827-002](phuc.md#buổi-2--bổ-sung-hồi-cứu-trao-đổi-và-đồng-bộ-nhánh--phuc-20261102-c6b827-002).

- 2026-11-08T15:56:28+07:00 — Phúc: hồi cứu HW-P1-FD2-1.1 đến .5, hướng dẫn và sửa mã có AI hỗ trợ, kiểm tra mô phỏng, phản hồi lỗi giỏ và năm commit đã push. Mục `PHUC-20261108-A7D392-001` trong [nhật ký Phúc](phuc.md). Chờ Phúc kiểm tra; chưa xác minh đầy đủ trình duyệt, kiến thức cá nhân hoặc reviewer duyệt.


- 2026-12-11T15:04:41+07:00 — Liêm: dọn repo, lưu riêng bài tập và cấu hình công cụ cũ; giữ mã đồ án, lịch sử và log cũ. Mục `LIEM-20261211-REPOCLEANUP-001` trong [nhật ký Liêm](liem.md); kiểm tra tự động đạt trong phạm vi tài liệu, chờ Liêm review, chưa commit/push.

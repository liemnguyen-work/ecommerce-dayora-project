# Project Instructions for AI

## 1. Project context

DAYORA là dự án website thương mại điện tử B2C của nhóm 8 sinh viên, bán đồ dùng picnic và chuyến đi trong ngày.

Khách hàng có thể mua lẻ hoặc sử dụng Kit Builder theo tình huống, số người, ngân sách và đồ đã có.

Công nghệ sử dụng:

* Backend: Node.js, NestJS, TypeScript và Express.

* Frontend: React, TypeScript, Tailwind CSS và Vite.

* Database: PostgreSQL trên Supabase.

* Lưu ảnh: Supabase Storage.

* Thanh toán thử nghiệm: SePay (QR chuyển khoản, Test mode; theo DECISIONS K12).

* Quản lý mã nguồn và công việc: Git, GitHub và GitHub Issues.

Frontend kết nối REST API của Backend. Các nghiệp vụ quan trọng được kiểm tra tại Backend.

AI hỗ trợ phân tích, giải thích, viết mã, sửa lỗi, kiểm thử và tài liệu. Thành viên phụ trách phải kiểm tra, hiểu và giải thích được đầu ra đã sử dụng.

## 2. Scope

### Giai đoạn hiện tại: P6 — kiểm thử tổng và Innovation

Cập nhật ngày 11/12/2026: repo đã có hai ứng dụng `apps/web/` (React/Vite) và `apps/api/` (NestJS/Prisma), cùng workspace npm, mã nghiệp vụ và kiểm thử. Làm theo task/nhánh của phase đang được giao; xem `PROJECT.md`, `docs/PROGRESS.md`, `docs/ROADMAP.md` và hướng dẫn tương ứng trong `phases/`. Không coi mã đã có, issue đóng và nghiệm thu môi trường triển khai là cùng một trạng thái.

Nhóm dùng Codex cho đồ án trong `apps/`. Bài tập và cấu hình công cụ cũ đã lưu riêng; xem [ghi nhận lưu trữ](docs/history/HOMEWORK-ARCHIVE.md). Không áp dụng giới hạn HTML/CSS của bài tập cũ lên ứng dụng React/NestJS.

### Điều hướng tài liệu

* Mục lục: `HOME.md`. Lịch phase: `phases/PHASES.md`; việc từng người trong phase: `phases/P<số>-*/<VAI>-<Tên>/`.
* Bảng task đồ án theo phase: `docs/ROADMAP.md`; các dòng `HW-*` được giữ làm lịch sử, không phải công việc phát hành hiện hành.
* Lộ trình học và bước chi tiết của từng task: `docs/learning/` (bắt đầu từ `LEARNING-PATH.md`).
* Mẫu mô tả việc phát sinh: `tasks/TASK-TEMPLATE.md`; mẫu review: `reviews/REVIEW-TEMPLATE.md`.

### Phạm vi chung

Chỉ triển khai chức năng đã được nhóm thống nhất trong REQUIREMENTS.md và công việc đang được giao.

Đọc PROJECT_PLAN.md và GitHub Issue liên quan để xác định người phụ trách, đầu ra và tiêu chí hoàn thành.

Không tự bổ sung chức năng, dịch vụ hoặc thay đổi phạm vi.

FR01 đến FR17 thuộc phiên bản đầu. FR18 chỉ thực hiện khi nhóm xác nhận đủ điều kiện.

Giữ các nguyên tắc Kit Builder:

* Tính phần còn thiếu theo công dụng, số lượng và sức chứa.

* Phân biệt món theo người, dùng chung, thiết yếu và tùy chọn.

* Chỉ gợi ý sản phẩm còn bán và đủ tồn.

* Giải thích số lượng và lý do đề xuất.

* Không tự tăng ngân sách hoặc bỏ món thiết yếu để hiển thị bộ là phù hợp.

* Tổng thực trả gồm tiền hàng trừ giảm giá cộng phí giao.

* Ghi rõ tạm tính khi chưa xác định được phí giao.

Backend kiểm tra lại giá, tồn kho, voucher và phí trước khi hoàn tất đơn.

Đơn đã chốt không thay đổi theo giá hoặc quy tắc tương lai.

Các chính sách chưa rõ phải được nhóm xác nhận trước khi triển khai phần liên quan.

## 3. Coding principles

Giữ mã nguồn dễ đọc, có cấu trúc và phù hợp khả năng bảo trì của nhóm.

Tuân theo quy ước đang sử dụng trong dự án.

Frontend tổ chức thành các thành phần phù hợp, có trạng thái tải, lỗi và không có dữ liệu.

Backend tổ chức theo module NestJS. Tách xử lý yêu cầu, nghiệp vụ và truy cập dữ liệu; tránh lặp logic giữa khách hàng và quản trị.

Thống nhất cấu trúc API, dữ liệu gửi nhận và thông báo lỗi trước khi kết nối.

Không tự thay đổi kiến trúc lớn, công nghệ, cơ chế xác thực hoặc cấu trúc dữ liệu quan trọng khi chưa được nhóm đồng ý.

Không xóa chức năng đang hoạt động hoặc sửa phần không liên quan.

Ưu tiên thay đổi nhỏ, có thể kiểm tra.

Thay đổi cơ sở dữ liệu phải có cách áp dụng và quản lý phiên bản rõ ràng. Không tự xóa dữ liệu hoặc chạy thao tác phá hủy dữ liệu.

Khi thêm thư viện, nêu mục đích, nguồn, quyền sử dụng và tác động.

Bổ sung hoặc cập nhật kiểm thử phù hợp với thay đổi nghiệp vụ.

Không coi mã AI tạo ra là đúng khi chưa kiểm tra.

## 4. Workflow

### Trước khi sửa mã nguồn

1. Đọc tài liệu, Issue và các tệp liên quan.

2. Phân tích hiện trạng, dữ liệu, quyền và phần có thể bị ảnh hưởng.

3. Đề xuất phương án, các tệp dự kiến sửa và cách kiểm tra.

4. Chờ nhóm xác nhận phương án.

Nếu yêu cầu giao việc đã xác nhận rõ phương án và phạm vi, thực hiện trong phạm vi đó. Xin xác nhận lại khi phát sinh thay đổi ngoài phạm vi.

### Trong quá trình thực hiện

1. Chỉ sửa phần liên quan đến công việc.

2. Giữ nguyên thay đổi của thành viên khác, không tự ghi đè hoặc hoàn tác.

3. Kiểm tra từng phần và phối hợp khi thay đổi ảnh hưởng API, dữ liệu hoặc tích hợp.

4. Báo trở ngại cần nhóm quyết định.

### Sau khi sửa mã nguồn

1. Giải thích thay đổi và lý do.

2. Liệt kê tệp đã sửa.

3. Hướng dẫn chạy và kiểm thử.

4. Nêu kiểm tra đã thực hiện, kết quả và phần chưa kiểm tra.

5. Báo giới hạn hoặc lỗi còn tồn.

6. Cập nhật tài liệu, Issue và nối thêm mục vào log cá nhân theo quy tắc ghi nhật ký AI.

Không ghi công việc hoàn thành hoặc kiểm thử thành công khi chưa có kết quả xác minh.

Chỉ commit các tệp liên quan. Không tự force push, viết lại lịch sử hoặc đẩy thay đổi chưa được phép lên nhánh dùng chung.

### Quyết định nghiệm thu riêng của PM ngày 15/12/2026

Theo [K14](docs/DECISIONS.md#k14-catalog-cart-acceptance-20261215), PM Liêm đã tự kiểm tra và chấp nhận nhãn giảm giá, gợi ý giỏ và quản trị Product/Category của đợt bổ sung ngày 13/12/2026. Không yêu cầu thêm vòng review hoặc QA kiểm thử lại đúng đợt bổ sung này. Ghi người chấp nhận là PM Liêm, giữ kết quả kiểm tra đã có và không gán thành QA đã kiểm thử. Ngoại lệ không áp dụng cho các thay đổi mới/phần khác và không thay CI hiện hành.

### Cập nhật nhật ký sử dụng AI

Nhóm sử dụng Codex. Các quy tắc dưới đây áp dụng cho quá trình Codex hỗ trợ công việc trong repo.

Trước khi làm việc, đọc [quy tắc ghi log](docs/ai-logs/ai-logging-rules.md), [mẫu mục log](docs/ai-logs/TEMPLATE.md) và xác nhận tên thành viên đang yêu cầu. Không suy tên thành viên từ tài khoản Git. Nếu chưa có tên đã xác nhận, hỏi trước khi gán đóng góp cá nhân.

Khi người yêu cầu đã xác nhận là Hoàn, ghi các hoạt động AI đáng kể của Hoàn vào `docs/ai-logs/hoan.md` theo quy tắc nối thêm; tiếp tục dùng danh tính đó trong cuộc trao đổi hiện tại, và xác nhận lại nếu người dùng thay đổi hoặc danh tính không rõ. Không suy ra trạng thái hoàn thành từ phân công.

Sau mỗi công việc đáng kể có sử dụng AI, kể cả phân tích, brainstorm, sửa tài liệu, viết mã, sửa lỗi và kiểm thử, Codex phải chủ động nối thêm mục vào docs/ai-logs/<thanh-vien>.md trong cùng đợt thay đổi, trước khi báo hoàn tất. Không đợi nhắc lại. Tệp docs/ai-logs/AI_USAGE_LOG.md là trang tổng hợp và dẫn tới log từng người.

Mỗi mục có thời gian ghi thực tế theo Asia/Bangkok (UTC+07:00), mã phiên nhật ký, mã mục riêng, phase, loại hoạt động và đủ 7 trường: Công cụ, Mục đích, Prompt, Kết quả đề xuất, Phản biện, Quyết định của nhóm, Người kiểm tra. Thêm cách kiểm tra, tệp và Issue/commit đã tồn tại nếu có.

Nhật ký chỉ được nối thêm: không sửa, xóa, sắp xếp lại hoặc viết lại mục cũ, kể cả khi mục còn chờ kiểm tra. Sai sót, phản hồi duyệt, kết quả kiểm thử mới và thay đổi quyết định phải được ghi bằng mục bổ sung có dẫn mã mục trước. Không cập nhật ngược trạng thái mục cũ.

Chỉ ghi công việc, phản hồi và quyết định thực tế quan sát được hoặc được người dùng cung cấp. Không tự coi đề xuất là được nhóm duyệt. Không viết thay phần của người khác. Không điền trước các phase hoặc kết quả chưa xảy ra. Không ghi suy luận nội bộ, bí mật hay toàn bộ hội thoại riêng tư.

Nếu dùng AI bên ngoài Codex, chỉ tổng hợp khi thành viên cung cấp prompt/kết quả; ghi rõ nguồn và người cung cấp. Nếu là tổng hợp hồi cứu, ghi thời gian tổng hợp thực tế và thời gian thực hiện là chưa xác minh khi không có minh chứng.

Cơ chế này là quy tắc hành vi cho Codex trong repo có quyền ghi, không phải tiến trình tự theo dõi khi Codex không chạy, không tự biết các cuộc chat khác và không bảo đảm tự thu thập mọi thao tác. Nếu không ghi được do thiếu quyền, xung đột hoặc thiếu dữ liệu, báo rõ và cung cấp mục chờ ghi. Không tuyên bố đã cập nhật khi chưa ghi thành công.

Cuối công việc, nêu tệp log và mã mục đã thêm, kết quả kiểm tra và trạng thái duyệt. Việc ghi log không tự cho phép commit hoặc push. Thành viên kiểm tra trước khi đưa thay đổi lên kho chung.

## 5. Security

Không đưa mật khẩu, token, khóa webhook SePay, khóa Supabase có quyền cao hoặc chuỗi kết nối vào mã nguồn công khai.

Thông tin bí mật được quản lý bằng biến môi trường. Tệp cấu hình mẫu chỉ chứa giá trị minh họa.

Không đưa khóa đặc quyền hoặc thông tin kết nối PostgreSQL vào Frontend, kể cả qua biến môi trường được đóng gói vào bản build.

Không tự vô hiệu hóa kiểm tra bảo mật để làm chức năng chạy được.

Kiểm tra đăng nhập, quyền quản trị và quyền sở hữu tài nguyên tại Backend. Ẩn nút trên giao diện không thay thế phân quyền.

Không tin giá, mức giảm, tồn kho hoặc trạng thái thanh toán gửi từ trình duyệt.

Xác thực khóa webhook SePay và kiểm tra giao dịch tiền vào, số tài khoản, mã đơn, số tiền và trạng thái trước khi ghi nhận thanh toán. Chống trùng theo id giao dịch; trình duyệt chỉ hỏi lại trạng thái đơn, không tự đánh dấu đã trả tiền.

Xử lý sự kiện lặp và cập nhật đồng thời để tránh đơn, tiền, tồn kho hoặc lượt voucher bị ghi nhận sai.

Kiểm tra dữ liệu, loại và dung lượng ảnh tải lên. Cấu hình quyền Supabase Storage phù hợp, không cho người không có quyền ghi hoặc xóa ảnh.

Áp dụng chính sách truy cập dữ liệu phù hợp với cách kết nối Supabase. Không bỏ qua kiểm tra quyền chỉ vì dữ liệu được lưu trên dịch vụ quản lý sẵn.

Không sử dụng dữ liệu cá nhân thật hoặc tài khoản thanh toán thật khi chưa được phép.

Không đưa thông tin bí mật vào log, ảnh minh chứng hoặc prompt gửi AI.

Nếu phát hiện lộ khóa hoặc lỗ hổng, báo nhóm, đề xuất khắc phục và không công khai giá trị bí mật trong báo cáo lỗi.

## 6. Communication

Trao đổi bằng tiếng Việt rõ ràng, giải thích thuật ngữ khi cần.

Nếu yêu cầu chưa rõ, hỏi lại trước khi triển khai phần phụ thuộc thông tin đó.

Phân biệt thông tin đã xác nhận, giả định và đề xuất mới.

Không tự quyết định chính sách nghiệp vụ chưa được nhóm thống nhất.

Không bịa kết quả khảo sát, kiểm thử, triển khai hoặc đóng góp.

Đầu ra AI phải được thành viên phụ trách kiểm tra và ghi nhận trung thực trong log cá nhân được dẫn từ `docs/ai-logs/AI_USAGE_LOG.md`.

Cập nhật tài liệu này khi nhóm thống nhất thay đổi công nghệ, kiến trúc hoặc quy trình.

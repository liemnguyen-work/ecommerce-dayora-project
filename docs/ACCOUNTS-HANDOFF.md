# Bàn giao tài khoản ngoài — SETUP-ACCOUNTS-PM

Cập nhật 30/11/2026. Người phụ trách: Liêm. Tình trạng tài khoản và kho bí mật: [RUNBOOK](RUNBOOK.md#tài-khoản-ngoài--theo-dõi-pm). Không đưa khóa vào tài liệu, issue, ảnh hoặc commit.

## Phần đã chuẩn bị độc lập

- Hai trang tĩnh trong web: [quyền riêng tư](../apps/web/public/privacy-policy/index.html) và [yêu cầu xóa dữ liệu](../apps/web/public/data-deletion/index.html), dùng [CSS chung](../apps/web/public/policy.css). Footer web liên kết tới cả hai.
- Các trang không cần đăng nhập, JavaScript hoặc API để đọc. Vite build sao chép nguyên vào `apps/web/dist`; không cần API xóa dữ liệu để hiển thị hướng dẫn.
- Nội dung mô tả dữ liệu thực tế trong schema/auth/giỏ hàng, tách đăng nhập liên kết đã cấu hình khỏi kết quả tích hợp chưa kiểm chứng. Chưa thêm SDK OAuth, endpoint xóa, thao tác DB hoặc lịch lưu dữ liệu mới.
- Liêm/Ngọc cần rà soát nội dung trước khi công bố; Liêm xác nhận dùng email đứng tên làm nơi tiếp nhận và theo dõi yêu cầu. Đây chưa phải xác nhận tuân thủ pháp luật hoặc Meta đã duyệt.

## Việc có thể làm tiếp và điểm đang chờ

| Người | Đầu vào / việc cần xác nhận | Minh chứng cần nhận |
|---|---|---|
| Liêm | Rà soát nội dung chính sách, theo dõi email yêu cầu dữ liệu; xác minh người đứng tên/quyền Google Cloud, Supabase, Render và nơi deploy web | Phản hồi rà soát, tên chủ sở hữu và vai trò thực tế; không chia sẻ mật khẩu tài khoản cá nhân |
| Kiệt | Trong task tài khoản: nhận lời mời kho, xác nhận đọc được cấu hình cần dùng và phối hợp chốt quyền quản lý/URL triển khai. Công việc riêng: API công khai (PRJ-P3-DO-FIX2), SePay Test mode/webhook/env (PRJ-P3-DO-SEPAY); cấu hình Gemini trên Render khi tới PRJ-P6-DO-1 | Bàn giao tài khoản cần xác nhận nhận được thông tin; minh chứng deploy/webhook/Gemini thuộc các task triển khai tương ứng, không gộp tất cả thành điều kiện chờ của PM |
| Ngọc | Phối hợp quản lý kho theo quyết định Liêm, xác minh nhận được quyền. QA SePay ở PRJ-P3-QA-SEPAY: sửa ca kiểm thử trước, chạy ca khi backend và frontend thanh toán đã merge | Xác nhận truy cập để bàn giao quản lý; kết quả QA thuộc task riêng. Tiêu chí gốc SETUP-ACCOUNTS-PM không liệt kê Ngọc là người bắt buộc xác nhận có thông tin để làm |
| Hoàn | Nhận thông tin cần cho backend hoặc nêu phần thiếu. SePay backend ở PRJ-P3-BD1-SEPAY; Supabase OAuth ở PRJ-P6-BD1-2 và Gemini ở PRJ-P6-BD1-1 là task lập trình riêng | Xác nhận thật sự có thông tin để làm; không yêu cầu hoàn tất OAuth/Gemini hoặc toàn bộ backend trước khi bàn giao tài khoản. Khóa SePay do DO bàn giao riêng khi có |
| Phúc | Tài khoản chuẩn bị cho PRJ-P6-FD2-2: URL Supabase, khóa public phù hợp, redirect để làm nút Google/Facebook và /login/callback. Hiện P3 có task PRJ-P3-FD2-SEPAY kiểm trang admin với dữ liệu SePay; không nhận khóa Gemini, App Secret hoặc webhook key | Chỉ xác nhận đủ thông tin sau khi đã kiểm tra; nếu chưa tới P6 ghi rõ chưa tới, chưa coi thông báo đã biết là đã nhận đủ. Task OAuth frontend phụ thuộc PRJ-P6-BD1-2 và PRJ-P1-FD2-1 |

Không yêu cầu tất cả task lập trình của các bạn hoàn thành mới lập tài liệu. Riêng tiêu chí bàn giao cần phản hồi thực tế của người nhận; hiện chưa có đủ phản hồi.

## Sau khi Kiệt có URL web HTTPS

1. Kiệt deploy bản chứa hai trang tĩnh, gửi URL thật. Dùng đường dẫn `/privacy-policy/` và `/data-deletion/` dưới đúng thư mục gốc được deploy; nếu web nằm trong thư mục con, giữ nguyên tiền tố đó. Chưa ghi domain suy đoán vào Meta.
2. Mở từng URL trực tiếp, tải lại khi chưa đăng nhập và kiểm tra HTTP 200, tiếng Việt, CSS, liên kết qua lại, email và giao diện 390×844/1366×768. Không coi localhost hoặc PR preview hết hạn là URL demo ổn định.
3. Liêm cấu hình Meta: Privacy Policy URL tới trang quyền riêng tư; User Data Deletion chọn **Data Deletion Instructions URL** và nhập URL hướng dẫn. Không chọn callback xóa dữ liệu vì chưa có endpoint xử lý signed_request.
4. Rà soát biểu tượng app 1024×1024, hạng mục phù hợp và các yêu cầu xét duyệt mà dashboard Meta thực tế liệt kê. Không bịa hồ sơ doanh nghiệp hoặc tự công bố Live. Quyết định quyền truy cập/phát hành theo bước xác nhận riêng.
5. Cập nhật Site URL và redirect URL của Supabase theo URL web và route callback thật do người tích hợp xác nhận. Callback provider Meta vẫn là callback Supabase đã lưu. Kiểm thử OAuth từ DAYORA, không suy từ trạng thái Enabled.
6. API HTTPS và endpoint SePay cần Kiệt/Hoàn xác nhận trước khi tạo webhook. Chạy Test mode với Ngọc, ghi kết quả và bàn giao; không thử chuyển tiền thật.

## Tiếp nhận yêu cầu xóa — hướng dẫn xử lý thủ công cho nhóm

- Liêm tiếp nhận và trao đổi qua email của người yêu cầu; xác minh quyền sở hữu trước bất kỳ thao tác dữ liệu nào. Không thu giấy tờ nhạy cảm nếu chưa có lý do và quy trình được thống nhất.
- Chuyển Hoàn/Châu rà soát dữ liệu liên quan trong Auth và DB ứng dụng, đơn hàng, giỏ, lịch sử, dữ liệu liên kết và ràng buộc tham chiếu. Chưa có luồng xóa được nghiệm thu; không chạy SQL xóa hoặc xóa user trên Supabase theo phỏng đoán.
- Thống nhất phạm vi và quyền thực hiện trước hành động phá hủy. Tắt tài khoản hoặc gỡ ứng dụng Facebook không chứng minh đã xóa dữ liệu ở mọi nơi. Ghi nhận tình trạng xử lý ở kênh riêng, không đưa email/mã tài khoản khách vào repo.
- Liêm phản hồi người yêu cầu phạm vi/kết quả hoặc lý do cần bổ sung, xác minh hay giữ lại. Chính sách thời hạn lưu/xóa, quy trình bản sao lưu và tự động hóa còn cần nhóm xác nhận; không tự đặt SLA hoặc cam kết xóa ngay.

## Nguồn đối chiếu

- [Meta — Data Deletion Request Callback và FAQ](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback): cần chỉ dẫn cách yêu cầu xóa; callback là một cơ chế kỹ thuật riêng, không phải chính trang hướng dẫn.
- [Supabase — Facebook Login](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook): cấu hình provider, callback và quyền email; vẫn cần tích hợp/kiểm thử từ ứng dụng.
- Mã đối chiếu: `apps/api/prisma/schema.prisma`, `apps/api/src/auth/auth.controller.ts`, `apps/api/src/auth/auth.service.ts`, `apps/web/src/lib/cart.ts`. Nhánh hiện tại chưa có tích hợp OAuth trên giao diện, không ghi đã hoạt động.

## Kiểm tra phần chuẩn bị ngày 30/11/2026

- `npm run build -w web`: đạt; Vite sao chép hai thư mục trang chính sách và CSS vào dist. Có cảnh báo bundle ứng dụng hơn 500 kB, không ngăn build và không phát sinh từ các trang tĩnh.
- `npm run lint -w web`: đạt.
- Trình duyệt kiểm tra trực tiếp hai trang ở 1366×768 và 390×844: nội dung/CSS hiện đúng, không tràn ngang. Đã đi qua liên kết từ React footer, liên kết giữa hai trang và tải lại trang quyền riêng tư.
- Liên kết email trỏ đúng nơi tiếp nhận; không bấm gửi email, không thử xóa dữ liệu. Không kiểm thử đăng nhập liên kết, API hoặc webhook SePay trong đợt này.
- Bản xem trên máy: `http://127.0.0.1:4175/privacy-policy/` và `http://127.0.0.1:4175/data-deletion/` khi tiến trình preview còn chạy. Đây không phải URL nộp Meta hoặc link demo công khai.
- Chưa commit/push/deploy, chưa có kết quả rà soát nội dung của QA hoặc xác nhận nhận thông tin của các thành viên.

## Làm rõ tiêu chí bàn giao sau khi đối chiếu phân công

Đã đọc lại issue giao SETUP-ACCOUNTS-PM và các task SePay hiện tại bằng GitHub CLI; đối chiếu thêm [Roadmap P6](ROADMAP.md), lộ trình Hoàn/Phúc/Kiệt. Việc này kiểm tra mô tả và trạng thái issue, không xác nhận code đã merge hay thành viên đã làm xong.

- Tiêu chí SETUP-ACCOUNTS-PM yêu cầu bảng người đứng tên/nơi lưu trong RUNBOOK, đã tạo Google/Facebook/Supabase provider/Gemini, Kiệt/Hoàn/Phúc xác nhận có thông tin để làm và không lộ khóa. Mục công việc cũng yêu cầu Site URL/redirect theo web đã deploy, chuẩn bị trang chính sách và bắt đầu quy trình Meta phù hợp.
- Không thêm điều kiện cả bốn thành viên hoàn tất lập trình hoặc QA OAuth/SePay trước khi kết luận bàn giao tài khoản. Các kết quả này có task riêng. Ngọc nhận quyền kho do Liêm chọn đồng quản lý, không phải người xác nhận bắt buộc trong tiêu chí gốc của task tài khoản.
- Phúc phụ trách thật sự PRJ-P6-FD2-2 trong Roadmap và lộ trình; Google/Facebook chưa làm ở các phase trước không có nghĩa phân công P6 bị sai. Trước khi tới task không ép xác nhận đã tích hợp. Việc chỉ báo đã biết cũng chưa đáp ứng xác nhận có đủ thông tin.
- Trang quyền riêng tư do PM chuẩn bị có liên quan trang PrivacyPage của task P6 Phúc. Bàn giao nội dung và đường dẫn hiện có để Phúc dùng lại/thống nhất khi tích hợp, không dựng hai chính sách khác nhau. Chưa coi trang tĩnh là đã hoàn thành task OAuth của Phúc.
- Supabase URL/khóa public dành cho frontend; App Secret và khóa đặc quyền không vào frontend. SePay QR/webhook backend là Hoàn, môi trường/webhook/khóa là Kiệt, kiểm thử là Ngọc; admin đơn hàng là Phúc, còn màn hình QR/kết quả thanh toán khách thuộc Thành.
- Mô tả task triển khai API cũ còn VNPay; áp dụng cập nhật chuyển SePay đã chốt, không yêu cầu tạo thêm tài khoản/khóa VNPay. Không sửa task hoặc tài liệu cá nhân của thành viên khác trong lượt kiểm tra này.

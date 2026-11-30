# Bàn giao tài khoản ngoài — SETUP-ACCOUNTS-PM

Cập nhật 01/12/2026. Người phụ trách: Liêm. Tình trạng tài khoản và kho bí mật: [RUNBOOK](RUNBOOK.md#tài-khoản-ngoài--theo-dõi-pm). Không đưa khóa vào tài liệu, issue, ảnh hoặc commit.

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

Không yêu cầu tất cả task lập trình hoàn thành để bàn giao tài khoản. Tình trạng 01/12/2026: Ngọc/Kiệt vào kho; Phúc xác nhận đủ thông tin; Hoàn nhận Supabase và Gemini. Web Vercel, API Render và hai trang chính sách đã được kiểm tra; Site URL/redirect gốc Supabase và hai URL Meta đã tải lại để đối chiếu. Giá trị đầy đủ ở RUNBOOK, mục URL đã đối chiếu để QA nghiệm thu. OAuth chưa kiểm thử, /login/callback chưa thêm vì chờ route tích hợp P6. Theo xác nhận Liêm ngày 01/12/2026, Ngọc đã đồng ý phần thiết lập và Minh đã chấp nhận phạm vi demo nội bộ bằng Tester ở P6. Có thể chốt nghiệm thu phần thiết lập theo phạm vi này; OAuth chưa kiểm thử/Facebook chưa Live giữ nguyên, chưa cấp Tester mới và chưa đóng issue thay người phụ trách. Nếu cần người ngoài tự đăng nhập, hỏi thầy trước khi nghiệm thu phạm vi mở rộng.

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

## Xác nhận bàn giao mới nhất — 30/11/2026

| Người | Kết quả đã ghi nhận | Nguồn minh chứng |
|---|---|---|
| Ngọc | Đã truy cập DAYORA - Kho chung, thấy ba mục và mở được Facebook OAuth | Ảnh Liêm cung cấp cho thấy phiên Ngọc, sau đó Liêm xác nhận bằng tin nhắn; không sao chép ảnh có khóa vào repo |
| Hoàn | Đã nhận URL/publishable key Supabase và Gemini key; đã tham gia DAYORA - Backend theo xác nhận mới của Liêm. Model, SePay, URL API và lỗi chứng chỉ DB còn chờ; OAuth chưa kiểm thử | Liêm báo Hoàn đã join thành công và nhận khóa; ghi nhận bàn giao Gemini, không suy ra API Gemini hoặc toàn bộ tích hợp đã chạy |
| Phúc | Đã xác nhận đủ thông tin để làm | Liêm báo trực tiếp trong cuộc trao đổi; không suy ra đã tích hợp OAuth hoặc hoàn thành task P6 |
| Kiệt | Đã vào kho chung, thấy Google OAuth/Facebook OAuth/Gemini; xác nhận Liêm và Kiệt Owner Supabase; Kiệt quản lý Render Hobby/Free. API public đã có; frontend Vercel và URL chính sách còn chờ | Phản hồi Kiệt do Liêm cung cấp; AI kiểm tra API health HTTP 200. Quyền Supabase ghi theo nguồn Kiệt, chưa kiểm tra UI quyền trong lượt này |

Phản hồi trên thay thế phần chưa có xác nhận của Ngọc/Hoàn/Phúc ở các ghi chú kiểm tra trước. Chưa xác nhận URL web/API triển khai, quyền quản lý thực tế còn chờ, cấu hình URL công khai và các yêu cầu Meta đã hoàn tất. Chưa đóng SETUP-ACCOUNTS-PM. Review/merge PR và triển khai vẫn theo quy trình riêng.

## Phản hồi chi tiết mới của Hoàn — 30/11/2026

- Đã nhận URL và publishable key Supabase. Hoàn báo các biến kết nối DB trên máy có project ref DAYORA; phép thử chỉ đọc lỗi SELF_SIGNED_CERT_IN_CHAIN nên chưa xác nhận kết nối thành công. Không ghi chuỗi kết nối vào repo, không yêu cầu tắt xác minh chứng chỉ để vượt lỗi; Kiệt phối hợp kiểm tra chứng chỉ/kết nối. Đây là phản hồi từ Hoàn, chưa được AI chạy lại hoặc chẩn đoán nguyên nhân.
- Google/Facebook Enabled theo thông tin PM cung cấp, chưa kiểm thử OAuth từ DAYORA.
- Hoàn chưa nhận GEMINI_API_KEY; GEMINI_MODEL chưa được chốt. PM/Kiệt bàn giao key đã chuẩn bị qua kênh riêng, model thống nhất khi chuẩn bị tích hợp P6; không đọc khóa ra chat/repo để hoàn tất hình thức.
- Hoàn chưa nhận tài khoản nhận tiền và khóa webhook SePay, đang chờ URL API công khai; phần này thuộc phối hợp PRJ-P3-DO-SEPAY và PRJ-P3-DO-FIX2. Hoàn báo tài liệu SePay chưa có trên main tại lần kiểm tra của mình và chờ merge để tiếp tục backend; không tự suy ra trạng thái PR hiện tại từ lời báo đó.
- URL web/API triển khai chưa được Hoàn xác minh. API local không được ghi là webhook công khai.
- Trạng thái hiện hành của Hoàn là đã nhận một phần, chưa đủ để xác nhận toàn bộ cấu hình. Không đổi lại mục AI log cũ: phần bổ sung này thay thế ghi nhận tổng quát trước đó. Ngọc/Phúc không bị đổi trạng thái vì phản hồi này.
- Bàn giao key còn thiếu và cấu hình URL là phần cần theo dõi của task tài khoản. Xử lý lỗi DB, chạy OAuth và kiểm thử SePay theo task tích hợp/DO/QA riêng; không thêm điều kiện phải hoàn thành toàn bộ các task này để chốt việc bàn giao.

## Chuẩn bị bàn giao riêng Gemini cho Hoàn — 30/11/2026

Liêm yêu cầu đại diện bàn giao bổ sung, sau đó tự mở khóa Proton và cung cấp riêng email Proton của Hoàn. Không ghi email này vào repo. Kiểm tra giao diện: chia sẻ một mục trực tiếp và tạo kho thêm đều yêu cầu nâng gói. Kho Personal hiện không có mục, đã được đổi tên thành DAYORA - Backend; không thay đổi kho chung hoặc quyền hiện có của Kiệt/Ngọc.

Đã mở Duplicate của Gemini API - DAYORA và chọn đích DAYORA - Backend. Bước Create note bị kiểm tra tự động từ chối vì chưa có phê duyệt cụ thể sao chép khóa sang kho mới. Chưa lưu bản sao, chưa gửi lời mời, chưa coi Hoàn đã nhận khóa. Đang chờ Liêm xác nhận cụ thể việc lưu bản sao và chia sẻ kho backend cho đúng email Hoàn với quyền chỉ xem. Kho dự kiến chỉ chứa Gemini; người được chia sẻ kho sẽ xem được cả các mục có thể thêm vào kho đó sau này.

Không chọn gói trả phí, đọc/xuất giá trị khóa, lấy clipboard hoặc dùng cách khác để vượt bước bị từ chối. SePay, model và URL triển khai vẫn theo trạng thái đang chờ trước đó.

## Đã gửi lời mời bàn giao Gemini riêng — 30/11/2026

Sau khi được giải thích phạm vi, Liêm đồng ý sao chép Gemini vào DAYORA - Backend và mời đúng email Proton Hoàn đã cung cấp với quyền chỉ xem toàn kho, kể cả mục có thể thêm sau. AI bấm Create note thành công; bản lưu có tên Gemini API - DAYORA (copy). Kho backend có 1 mục; kho chung giữ nguyên 3 mục. Không xuất hoặc ghi giá trị khóa.

AI chuẩn bị lời mời đúng người nhận, xác minh Viewer trong Set access level và Review and share rồi bấm Share vault. Proton hiển thị Invitation sent và người nhận chưa chấp nhận; Members chỉ có Liêm Owner. Hoàn cần mở email, Accept invitation, tìm kho DAYORA - Backend và xác nhận đọc được mục Gemini. Nếu hệ thống yêu cầu chủ kho xác nhận tiếp thì kiểm tra đúng yêu cầu; không tự coi đã bàn giao xong khi mới gửi lời mời. Không yêu cầu gửi lại khóa/ảnh khóa để chứng minh.

Mục trước về Create note bị từ chối là lịch sử chuẩn bị; kết quả mới này có xác nhận cụ thể của Liêm trước khi thực hiện, không vượt hoặc lách bước từ chối. Không đổi quyền kho chung, mua gói trả phí, cấu hình model/SePay hoặc URL trong lượt này.

## Hoàn xác nhận nhận Gemini — 30/11/2026

Liêm báo Hoàn đã tham gia DAYORA - Backend thành công và nhận được khóa Gemini. Ghi nhận phần bàn giao Gemini đã hoàn tất theo phản hồi này, thay thế tình trạng chờ chấp nhận/đọc được mục ở ghi chú trước. Không yêu cầu Hoàn gửi lại khóa hoặc ảnh chứa khóa. Chưa có kết quả gọi Gemini, quyết định model, khắc phục chứng chỉ DB, bàn giao SePay hoặc URL triển khai mới trong phản hồi này; các phần đó giữ trạng thái đang chờ và theo task tương ứng.

## Cập nhật từ Kiệt và chuẩn bị Vercel — 30/11/2026

- Kiệt xác nhận truy cập kho chung đủ ba mục, quyền Owner Supabase cho Liêm và Kiệt, quản lý Render bằng tài khoản Kiệt theo Hobby/Free. Các quyền này ghi theo phản hồi Kiệt; không cấp thêm quyền hoặc yêu cầu chia sẻ mật khẩu.
- API: https://ecommerce-dayora-project.onrender.com; AI kiểm tra GET /api/health nhận HTTP 200 với status ok, service dayora-api. Không suy ra DB/OAuth/SePay đã được nghiệm thu từ health.
- GitHub CLI xác minh PR 737 và 738 đã merge ngày 30/11/2026. Main chưa có vercel.json ở gốc hoặc apps/web. Các bản ghi cũ chưa merge/chưa có xác nhận được thay thế bằng cập nhật này, lịch sử AI log giữ nguyên.
- Đã chuẩn bị nhánh setup/vercel-frontend từ main mới nhất trong worktree riêng, giữ nguyên thay đổi ngoài phạm vi ở bản VS Code cũ. Bổ sung vercel.json cho build frontend, API proxy Render, trang chính sách và fallback React Router; production API mặc định /api, local dev giữ localhost.
- Xem [VERCEL-DEPLOY.md](VERCEL-DEPLOY.md) để import cấu hình đúng Root Directory. Vercel hiện yêu cầu đăng nhập; chưa xác minh đã có project DAYORA, chưa import repo hoặc deploy.
- Frontend domain và hai URL chính sách chưa có kết quả công khai; chỉ sau khi xác minh mới cập nhật Supabase/Meta. Webhook SePay và Gemini P6 theo task riêng, không chờ mọi tính năng hoàn thành mới bàn giao tài khoản.


## Frontend Vercel đã triển khai — 01/12/2026

- Project ecommerce-dayora-project, workspace DAYORA (dayora4), Hobby; chủ tài khoản Liêm. Production branch main, tự triển khai khi push/merge main theo dashboard Vercel.
- Web: https://ecommerce-dayora-project.vercel.app
- Privacy Policy: https://ecommerce-dayora-project.vercel.app/privacy-policy/
- Data Deletion Instructions: https://ecommerce-dayora-project.vercel.app/data-deletion/
- API qua web: https://ecommerce-dayora-project.vercel.app/api/health — HTTP 200 JSON status ok/service dayora-api. API gốc Render do Kiệt quản lý giữ nguyên.
- PR 740 đã merge, commit eda4d7ace2c5fdc79ea9363781da7426b068c7ec. Vercel hiển thị Ready/Production, deployment ecommerce-dayora-project-ktcz1ixm5-dayora4.vercel.app.
- HTTP GET không đăng nhập: trang chủ, /san-pham và hai trang chính sách đều 200; JS/CSS trả đúng loại nội dung. Trình duyệt tải catalog 26 sản phẩm, chi tiết một sản phẩm có giá/biến thể/tồn; chưa kiểm thử đặt hàng, đăng nhập, cookie, OAuth hoặc thanh toán.
- Các ghi chú trước về chưa có frontend/domain là lịch sử. URL công khai đã được xác minh nhưng chưa lưu Site URL/redirect mới vào Supabase hoặc policy URL vào Meta; chưa phát hành Meta hoặc đóng SETUP-ACCOUNTS-PM.


## URL Supabase và Meta đã lưu — 01/12/2026

- Sau xác nhận cụ thể của Liêm, Site URL Supabase DAYORA đã đổi thành https://ecommerce-dayora-project.vercel.app. Redirect allowlist có đúng hai URL: http://localhost:5173 và https://ecommerce-dayora-project.vercel.app. UI báo Successfully updated site URL và Successfully added 1 URL. Phiên dashboard hiện TuanKiet-coder1; không thay quyền hoặc người đứng tên.
- Chưa thêm /login/callback hoặc wildcard; khi tích hợp OAuth P6 cần đối chiếu route thực tế và bổ sung theo phạm vi được duyệt. Callback provider Google/Facebook tiếp tục dùng callback Supabase đã cấu hình.
- Meta app DAYORA: đã lưu Privacy Policy URL https://ecommerce-dayora-project.vercel.app/privacy-policy/ và Data Deletion Instructions URL https://ecommerce-dayora-project.vercel.app/data-deletion/, hạng mục Mua sắm. UI xác nhận Đã lưu thay đổi; không chọn callback xóa dữ liệu.
- Banner thông tin cơ bản Meta chỉ còn thiếu biểu tượng ứng dụng 1024 x 1024. Logo PNG hiện có ở assets/images/logo.png và apps/web/public/brand/logo-badge-480.png là 480 x 481; chưa upload hoặc sửa ảnh. Chưa nộp xét duyệt/chuyển Live, chưa thử đăng nhập Google/Facebook, chưa đóng SETUP-ACCOUNTS-PM.


## Meta app icon đã lưu — 01/12/2026

- Liêm đã đồng ý chuẩn bị logo vuông và tải lên Meta. Bản cuối: apps/web/public/brand/meta-app-icon-1024-transparent.png (1024 x 1024 PNG, 1.950.289 byte, có alpha trong suốt). Logo gốc của repo giữ nguyên.
- AI dùng công cụ chỉnh ảnh để tăng kích thước/căn logo và tách nền, sau đó chuẩn hóa kích thước PNG. Đây là biến thể từ logo hiện có, không phải bản sao pixel nguyên trạng của nguồn 480 x 481.
- Bản nền trắng bị Meta từ chối với thông báo Hình ảnh có nền trắng. Đã chuyển sang bản trong suốt; khung crop bao toàn bộ ảnh, không cắt chữ/viền. UI Meta hiện Replace app icon, đúng tên file và Đã lưu thay đổi; banner thiếu App icon không còn.
- Ứng dụng vẫn Chưa đăng. Trang Đăng có nút Đăng bị vô hiệu hóa và yêu cầu Xác minh doanh nghiệp. Mở Bắt đầu xác minh cho thấy cần Kết nối với Meta Business Suite, xác minh trang quản lý tài sản doanh nghiệp để truy cập dữ liệu của người ngoài; màn này chỉ có Tạo tài khoản mới/Hủy. Chưa tạo business account, cung cấp thông tin/giấy tờ, gửi xét duyệt hoặc bật Live.
- SETUP-ACCOUNTS-PM chưa đóng. Phần Meta phát hành cần Liêm quyết định và hoàn tất quy trình với thông tin thật; không coi tạo app/khóa, logo và URL là đã được duyệt Facebook Login công khai.


## Hồ sơ Meta Business Suite Dayora đã tồn tại — 01/12/2026

- Sau lỗi tên, AI đọc thông báo thực tế là Trùng tên: tên cung cấp đang được dùng, không phải kết luận tên sai vì viết hoa. Không tiếp tục đổi tên hoặc tạo thêm hồ sơ.
- Trong danh sách Business Suite của tài khoản, đã có Dayora với 0 tài sản doanh nghiệp. Trang People hiển thị Liêm Nguyễn (bạn), Quyền truy cập đầy đủ/Mọi thứ. Thời điểm/thao tác tạo thành công trước đó chưa được AI quan sát; chỉ ghi nhận hồ sơ hiện tồn tại.
- Nạp lại trang Meta Developers rồi mở xác minh: Dayora hiện trong Select a business, trạng thái Unverified. AI chọn radio Dayora để chuẩn bị; chưa bấm Select & verify later hoặc Bắt đầu xác minh doanh nghiệp, chưa xác nhận kết nối app.
- Cần Liêm phê duyệt kết nối ứng dụng DAYORA với hồ sơ này trước bước tiếp theo. Không cấp thêm quyền thành viên hoặc đọc/ghi tài sản ngoài DAYORA. Chưa xác minh, phát hành app hoặc đóng task.


## Ứng dụng DAYORA đã kết nối hồ sơ Dayora — 01/12/2026

- Liêm phê duyệt cụ thể kết nối ứng dụng DAYORA với hồ sơ Dayora và mở xác minh. Sau thao tác, Meta Developers hiển thị liên kết Dayora, trạng thái Chưa xác minh, có nút Gỡ; kết nối được xác nhận qua UI.
- Trung tâm bảo mật hiển thị Đủ điều kiện xác minh cho trường hợp ứng dụng cần quyền Meta for Developers. Hướng dẫn yêu cầu chứng minh tổ chức tồn tại và quan hệ hợp pháp, cung cấp tên, địa chỉ, điện thoại, email, website và có thể cần giấy tờ nếu không tìm thấy tổ chức.
- Đã mở xem tới Chọn quốc gia; chưa chọn quốc gia hoặc điền/gửi thông tin xác minh. Quốc gia mặc định của biểu mẫu không được coi là thông tin của DAYORA. Cần Liêm xác nhận DAYORA là đồ án hay có tổ chức/hộ kinh doanh thật làm căn cứ trước khi tiếp tục.
- Kết nối không đồng nghĩa đã xác minh, nộp hồ sơ, được duyệt Facebook Login hoặc Live. Chưa đổi quyền bảo mật, thêm quản trị viên, gửi giấy tờ, phát hành hoặc đóng SETUP-ACCOUNTS-PM.


## DAYORA là đồ án sinh viên; hướng Facebook thử nghiệm — 01/12/2026

- Liêm xác nhận DAYORA chỉ là đồ án sinh viên, chưa có doanh nghiệp/hộ kinh doanh đăng ký thật. Đã thoát luồng xác minh doanh nghiệp ở bước chọn quốc gia; chưa nhập hoặc gửi thông tin/giấy tờ. Liên kết app với hồ sơ Dayora giữ nguyên, trạng thái Chưa đăng/Chưa xác minh.
- Trang Vai trò của ứng dụng xác nhận Dayora quản lý app, hiện có Liêm với vai trò Quản trị viên. Chưa thêm hoặc mời thành viên khác.
- Hướng đề xuất cho P6: phát triển/kiểm thử Facebook Login bằng người có vai trò app (admin/developer/tester), theo tài liệu Meta Managing Development Cycles. Sau khi code OAuth sẵn sàng, nhóm thống nhất danh sách người thử, xin xác nhận quyền riêng và chạy luồng thật; không mặc nhiên coi khách truy cập bất kỳ đăng nhập được. Nguồn: https://developers.facebook.com/docs/apps/managing-development-cycle.
- Đối chiếu task SETUP-ACCOUNTS-PM: tiêu chí Xong khi là bảng owner/nơi lưu, tài khoản/provider/key đã tạo, Kiệt/Hoàn/Phúc nhận đủ thông tin, không lộ khóa; phần mô tả Facebook có nhu cầu Live và bắt đầu duyệt. Phần thiết lập/bàn giao đã có bằng chứng, nhưng Live hiện chưa đạt. Cần nhóm/reviewer chốt cách nghiệm thu hoặc ghi rõ hạng mục chờ; AI chưa tự đổi yêu cầu, tuyên bố task Done hay đóng issue.
- Kết quả web/API/URL chính sách đã kiểm tra ở các mục trước vẫn giữ. Chưa có kết quả chạy OAuth DAYORA, không gộp việc lập trình P6 vào tiêu chí tạo tài khoản.


## Minh xác nhận phạm vi demo nội bộ — 01/12/2026

Nguồn: Liêm báo Minh đã đồng ý với đề nghị nghiệm thu phần thiết lập SETUP-ACCOUNTS-PM trong phạm vi demo Facebook Login bằng tài khoản có vai trò Tester khi làm P6; chấp nhận giới hạn Facebook chưa Live và OAuth hiện chưa kiểm thử. Liêm trước đó cũng báo Ngọc đã đồng ý phần thiết lập/URL sau khi PR 741 và 742 merge. Đây là xác nhận do Liêm chuyển, không ghi như một bình luận GitHub hoặc phê duyệt trực tiếp mà AI đã đọc.

Phần thiếu xác nhận Minh ở các ghi chú cũ đã được thay thế bởi cập nhật này. Không tự chuyển trạng thái Meta, cấp vai trò Tester, thêm callback frontend, chạy OAuth hoặc đánh dấu các việc đó hoàn thành. Chỉ đề nghị chốt nghiệm thu phần tạo/cấu hình/bàn giao tài khoản; việc đóng issue được thực hiện khi người phụ trách ghi minh chứng và chốt nghiệm thu theo quy trình. Tại thời điểm cập nhật, issue vẫn OPEN.

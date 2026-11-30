## Cấu hình cổng thanh toán VNPay Sandbox

| Nội dung | Return URL | IPN URL |
| --- | --- | --- |
| Ai gọi | Trình duyệt của khách | Máy chủ VNPay |
| Local | `http://localhost:5173/thanh-toan/ket-qua` | Cần địa chỉ public để VNPay gọi được |
| Deploy | `https://<mien-vercel>/thanh-toan/ket-qua` | `https://<mien-render>/api/payments/vnpay/ipn` |
| Mục đích | Hiển thị kết quả thanh toán cho khách | Xác minh kết quả và cập nhật thanh toán trong DB |
| Cấu hình ở đâu | Biến `VNP_RETURN_URL` của API | Cấu hình IPN trên cổng VNPay Sandbox |

Các miền trong dấu `<...>` là giá trị mẫu, cần thay bằng địa chỉ triển khai của nhóm trước khi cấu hình Sandbox.

### Return URL

Sau khi thanh toán, trình duyệt chuyển khách về trang `/thanh-toan/ket-qua`. Trang web hiển thị kết quả dựa trên thông tin đã được API kiểm tra.

API có route `GET /api/payments/vnpay/return` để kiểm tra và trả kết quả. Route này chỉ đọc dữ liệu. Trạng thái thanh toán được cập nhật qua IPN vì khách có thể đóng tab trước khi quay về web và tham số trên URL có thể bị sửa.

### IPN URL

VNPay gọi `GET /api/payments/vnpay/ipn` qua địa chỉ public của API. API kiểm tra chữ ký HMAC-SHA512, đơn hàng và số tiền trước khi cập nhật kết quả thanh toán.

IPN hợp lệ được xử lý thành công trả mã `00`. Giao dịch đã xử lý nhận lại IPN trả mã `02`, đồng thời bảo đảm trừ tồn một lần.

VNPay cần truy cập được IPN từ Internet. Khi thử trên máy cá nhân, nhóm cần tunnel public hoặc API đã deploy để nhận callback.

## Kiểm tra thanh toán VNPay Sandbox

### Chuẩn bị

- API đã có cấu hình Sandbox trong `.env` cục bộ hoặc biến môi trường trên server.
- IPN URL public đã được cấu hình trên cổng VNPay Sandbox.
- Xác nhận đúng DB thử nghiệm. Đối chiếu migration trước khi demo và báo Liêm nếu có migration chưa áp.
- Chuẩn bị tài khoản khách và đơn còn hạn thanh toán, tổng tiền từ 5.000 VNĐ theo hướng dẫn bài tập.

### Thử giao dịch thành công

Thông tin thẻ thử nghiệm theo hướng dẫn task:

| Thông tin | Giá trị |
| --- | --- |
| Ngân hàng | NCB |
| Số thẻ | 9704198526191432198 |
| Chủ thẻ | NGUYEN VAN A |
| Ngày phát hành | 07/15 |
| OTP | 123456 |

1. Đăng nhập DAYORA, chọn sản phẩm còn hàng và thêm vào giỏ.
2. Tạo đơn, chọn VNPay và mở trang thanh toán Sandbox.
3. Chọn ngân hàng NCB, nhập thông tin thẻ thử nghiệm và OTP.
4. Sau thanh toán, kiểm tra trình duyệt trở về `/thanh-toan/ket-qua`.
5. Kiểm tra API đã nhận IPN hợp lệ, phản hồi `RspCode` là `00`.
6. Với đơn thông thường còn hạn, đối chiếu DB có trạng thái đơn `CONFIRMED`, thanh toán `PAID` và tồn kho được cập nhật đúng số lượng mua.
7. Lưu kết quả thực tế. Nếu thiếu cấu hình hoặc callback chưa tới, ghi rõ bước đang vướng.

### Thử IPN có chữ ký sai

Khi API local đang chạy, thực hiện:

```bash
curl -i -G "http://localhost:3000/api/payments/vnpay/ipn" \
  --data-urlencode "vnp_TxnRef=TEST" \
  --data-urlencode "vnp_SecureHash=sai"
```

Kết quả mong đợi trong JSON:

```json
{"RspCode":"97","Message":"Invalid signature"}
```

Theo phần xử lý hiện tại, thiếu `VNP_HASH_SECRET` cũng trả mã `97`. Cần kiểm tra cấu hình để xác định đúng điều kiện thử.

### Thử gửi lại IPN hợp lệ

1. Lấy URL IPN đầy đủ từ lần Sandbox thanh toán thành công đã được API xử lý.
2. Ghi lại trạng thái đơn, trạng thái thanh toán, tồn kho và tồn đang giữ của các SKU liên quan.
3. Dùng Postman gửi GET tới đúng URL đó, giữ nguyên toàn bộ query string và chữ ký.
4. Kiểm tra phản hồi:

```json
{"RspCode":"02","Message":"Order already confirmed"}
```

5. Đối chiếu DB sau lần gửi lại. Tồn kho và tồn đang giữ giữ nguyên so với trước lần gửi lại, đồng thời không có thêm cập nhật thanh toán hoặc nhật ký trạng thái do IPN lặp.

URL IPN dùng để gửi lại phải được lưu cục bộ phục vụ kiểm tra. Tài liệu chỉ ghi quy trình và kết quả đã che thông tin giao dịch. Khóa thật được lưu trong cấu hình bí mật.

### Ghi kết quả thực hiện

Sau khi chạy, ghi ngày kiểm tra, môi trường, commit, mã đơn thử, phản hồi thực tế và kết quả đối chiếu DB. Các bước chưa thực hiện để trạng thái “Chưa kiểm tra”.

## Tài khoản ngoài — theo dõi PM

Task: `SETUP-ACCOUNTS-PM`. Liêm xác nhận ngày 29/11/2026: Liêm (PM) đứng tên chính, Kiệt và Ngọc cùng quản lý. Email đứng tên đã được Liêm xác nhận: liemnguyen.workspace@gmail.com; tài khoản GitHub: liemnguyen-work. Quyền thực tế trên từng dịch vụ và tình trạng tạo các tài khoản vẫn cần xác minh. Chỉ ghi tên dịch vụ, người phụ trách và mô tả nơi lưu chung; không ghi khóa, mật khẩu, mã khôi phục hoặc liên kết chứa thông tin bí mật.

SePay Test mode thay việc đăng ký VNPay Sandbox theo quyết định nhóm ngày 26/11/2026. Hướng dẫn thanh toán ở phần trước của RUNBOOK thuộc phần DO cần cập nhật; không dùng phần cũ làm hướng dẫn SePay.

| Dịch vụ / tài khoản | Người đứng tên | Người phối hợp | Nơi lưu thông tin truy cập / khóa chung | Tình trạng xác nhận |
|---|---|---|---|---|
| Google Cloud — OAuth client | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn, Phúc phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 29/11/2026: đã tạo dự án DAYORA (dayora-516215) trong tài khoản đứng tên. Đã lưu cấu hình Google Auth sau khi Liêm xác nhận; web client DAYORA Web - Supabase đã được Liêm tạo; Google hiển thị OAuth client created và client Enabled. Liêm xác nhận đã nhập thông tin và lưu Google provider; AI kiểm tra Google ENABLED, hai tùy chọn bảo mật tắt. Chưa thử đăng nhập thực tế |
| Facebook Developers — ứng dụng đăng nhập | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn, Phúc phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 30/11/2026: đã tạo DAYORA, App ID 2338507426729763, trạng thái Chưa đăng; callback Supabase đã lưu, email/public_profile sẵn sàng thử nghiệm. Supabase Facebook Enabled, không cho phép người dùng thiếu email. Liêm xác nhận đã lưu Facebook OAuth - DAYORA trong kho chung; AI xác minh tên mục/trạng thái lưu, không kiểm tra giá trị khóa. Chưa thử đăng nhập hoặc có xác nhận bàn giao |
| Supabase — dự án và provider Google/Facebook | Liêm và Kiệt (Owner, theo xác nhận Kiệt) | Kiệt, Ngọc quản lý cùng; Hoàn phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 29/11/2026: dự án DAYORA (rpxssdjhcfemkjtmekpn), tổ chức DAYORA Team, phiên đang đăng nhập là TuanKiet-coder1. Google đã bật; cập nhật 30/11/2026: Facebook đã bật sau khi Liêm tự nhập và lưu thông tin ứng dụng, AI xác minh Enabled và Allow users without an email tắt. Đã xác minh Site URL và một Redirect URL đều lưu là http://localhost:5173, nút Save changes bị vô hiệu hóa. Đây là cấu hình phát triển trên máy; URL web công khai chưa chốt. Kiệt xác nhận Liêm và Kiệt đều có Owner tại DAYORA Team; AI chưa kiểm tra lại danh sách quyền |
| Google AI Studio — Gemini | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 29/11/2026: đã hoàn tất onboarding theo xác nhận Liêm; AI Studio hiển thị dự án DAYORA ở Free tier. Đã chuẩn bị tên DAYORA Gemini API trong biểu mẫu Create a new key, chọn DAYORA; Liêm xác nhận đã tạo khóa; AI thấy hộp API key details với tên DAYORA Gemini API. Cập nhật 30/11/2026: Liêm xác nhận đã lưu khóa vào mục Gemini API - DAYORA trong kho chung; AI xác minh tên mục và trạng thái đã lưu, không kiểm tra giá trị khóa. Chưa có xác nhận bàn giao của người nhận |
| Render — API | Kiệt (DO), tài khoản riêng theo phương án Hobby/Free | Liêm (PM) theo dõi bàn giao | Biến môi trường trên Render do Kiệt quản lý; bí mật bàn giao qua kênh riêng/kho đã chốt, không ghi trong repo | 30/11/2026: Kiệt xác nhận quản lý Render; API https://ecommerce-dayora-project.onrender.com đã Live. AI kiểm tra lại GET /api/health nhận HTTP 200, status ok, service dayora-api. Webhook SePay chờ backend merge/deploy; không coi health là nghiệm thu thanh toán |
| Vercel — web | Liêm (PM) | Kiệt, Ngọc quản lý cùng | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | Chưa xác minh người quản lý và quyền truy cập |
| SePay — Test mode | Liêm (PM) | Kiệt triển khai, Ngọc quản lý cùng và thử; Hoàn phối hợp tích hợp | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 29/11/2026: đã tạo tài khoản, chọn mục đích Bán hàng online, kích hoạt gói Free và bật được Test mode. Đã tạo tài khoản ngân hàng giả lập DAYORA TEST. Chưa cấu hình khóa hoặc webhook; Liêm xác nhận nhóm chưa có URL API công khai |

Ưu tiên mời từng thành viên bằng tài khoản riêng và cấp quyền theo nhiệm vụ khi dịch vụ hỗ trợ. Chưa xác nhận đã cấp quyền thực tế; không công khai thông tin truy cập trong repo.

### Các thông tin cần chốt để bàn giao

- [ ] Chốt người đứng tên và người phối hợp cho từng dịch vụ; xác định nơi lưu chung và quyền truy cập.
- [ ] Google OAuth client có redirect URL của Supabase phù hợp môi trường nhóm.
- [ ] Facebook app có URL chính sách quyền riêng tư, cấu hình đăng nhập và tình trạng xét duyệt được ghi nhận.
- [ ] Supabase bật đúng provider và khai Site URL, redirect URL phù hợp web đã deploy.
- [ ] Gemini đã có khóa, Kiệt nhận qua kênh riêng và cấu hình ở môi trường API.
- [ ] Kiệt xác nhận phần tài khoản SePay Test mode và việc bàn giao cho Hoàn, Ngọc theo task SePay của DO.
- [ ] Kiệt, Hoàn và Phúc xác nhận đã có thông tin cần thiết để thực hiện công việc.

Bảng được cập nhật bằng phản hồi hoặc kết quả thực tế. Chưa đánh dấu hoàn thành chỉ từ việc tạo khung tài liệu.

### SePay Test mode — phần đã chuẩn bị ngày 29/11/2026

- Liêm tự hoàn tất đăng ký và xác nhận gói SePay Free; trang quản trị hiển thị Gói: Free và Đặt hàng thành công. Trang chọn gói ghi 0đ/tháng, 50 giao dịch/tháng và có thể tính phí phần vượt; không coi gói Free là miễn mọi khoản phí.
- Đã vào được trang Test mode. SePay ghi rõ dữ liệu thử nghiệm tách biệt, không ảnh hưởng tài khoản thật.
- Tài khoản ngân hàng giả lập: Vietcombank, loại Hộ kinh doanh, tên DAYORA TEST, số giả lập `0000000001`, nhãn DAYORA - chi dung Test mode. Các thông tin này do môi trường Test mode tạo; không phải tài khoản ngân hàng thật của Liêm.
- Chưa tạo webhook, API key hoặc giao dịch mô phỏng. Chưa xác nhận đơn DAYORA chuyển trạng thái thanh toán thành công.
- Liêm xác nhận nhóm chưa có URL API công khai sau khi đổi sang SePay. Kiệt chuẩn bị URL API nhận webhook và phối hợp Hoàn kiểm tra endpoint SePay trước khi khai báo; không điền URL mẫu hoặc URL của hệ thống khác.
- Chưa bàn giao khóa, chưa cấp quyền cho Kiệt/Ngọc và kho bí mật chung đã tạo; lời mời Editor cho Kiệt/Ngọc đang chờ chấp nhận. Phần tích hợp vẫn cần DO/backend/QA xác nhận bằng kết quả thực tế.
### Google Cloud OAuth — phần chuẩn bị ngày 29/11/2026

- Đã xác minh đăng nhập bằng email đứng tên và tạo dự án DAYORA, Project ID `dayora-516215`.
- Đã điền biểu mẫu Google Auth Platform: tên DAYORA, email hỗ trợ/liên hệ là email đứng tên, đối tượng External ở chế độ thử nghiệm. Liêm đã xác nhận và tạo cấu hình; AI quan sát OAuth Overview không còn bước khởi tạo. Liêm đã bấm Create; AI quan sát thông báo OAuth client created và trạng thái Enabled của client.
- Đã tạo OAuth client và Google cung cấp Client ID/Client Secret. Không ghi giá trị bí mật ở đây; Liêm xác nhận đã tự lưu riêng, nhập vào Supabase và bấm Save; Liêm xác nhận đã lưu thông tin vào Google OAuth - DAYORA trong kho Proton; AI xác minh tên mục, có Edit và không còn biểu mẫu Create note. Người nhận chưa xác nhận truy cập. Đã xác minh một test user là email đứng tên. Chưa cấp quyền quản trị thành viên hoặc đăng ký free trial trong phiên này.
- Đã đối chiếu Callback URL trực tiếp trong Google provider của dự án Supabase hiện có: `https://rpxssdjhcfemkjtmekpn.supabase.co/auth/v1/callback`. Đã điền callback này và origin phát triển `http://localhost:5173` vào biểu mẫu Google client trước khi Liêm tạo thành công. Phiên Supabase hiện dùng TuanKiet-coder1; chưa xác minh vai trò hoặc chuyển quyền đứng tên cho Liêm.
- Liêm đã trực tiếp lưu Site URL. AI xác minh Site URL và đúng một Redirect URL đều là http://localhost:5173; nút Save changes bị vô hiệu hóa. Đây là cấu hình phát triển trên máy; URL web công khai còn cần chốt với nhóm.
- Liêm xác nhận đã lưu và nhập thông tin client, bật Google provider rồi Save. AI kiểm tra Google ENABLED, Enable Sign in with Google bật, Skip nonce checks và Allow users without an email đều tắt; nút Save bị vô hiệu hóa sau khi lưu. Chưa kiểm thử đăng nhập hoàn chỉnh.
- Đối chiếu hướng dẫn chính thức: [Google sign-in của Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

- Liêm đã Update và Save; AI xác minh Google Data Access hiển thị đúng ba scope cơ bản openid, userinfo.email, userinfo.profile và thông báo Data access changes saved. Danh sách sensitive/restricted scopes trống. Ứng dụng vẫn Testing/External. Liêm đã Save; AI xác minh đúng một test user là liemnguyen.workspace@gmail.com. Chưa publish ứng dụng hoặc thử đăng nhập hoàn chỉnh.

### Google AI Studio / Gemini — phần chuẩn bị ngày 29/11/2026

- AI Studio đã hiển thị đúng email đứng tên. Chưa dùng tài khoản UEH cho bước này.
- Liêm báo đã Continue phần xác nhận điều kiện và điều khoản; AI quan sát onboarding chuyển sang chọn mục đích. AI chọn Develop with Gemini API và tiếp tục vào AI Studio. Chưa nhập prompt hoặc gọi mô hình.
- Đã tạo khóa Gemini theo xác nhận Liêm và quan sát tên khóa trong API key details. Chưa chọn gói trả phí, bàn giao hoặc thử gọi API. Liêm xác nhận đã lưu khóa vào ghi chú Gemini API - DAYORA trong kho Proton; AI kiểm tra tên mục và không còn biểu mẫu Create note. Kiệt/Ngọc chưa xác nhận truy cập khóa; chưa thử gọi API.
- AI Studio đã nhận diện DAYORA (dayora-516215), hiển thị Imported / Free tier. Khóa DAYORA Gemini API đã tạo từ biểu mẫu dự án DAYORA; AI chỉ kiểm tra tên/trạng thái, không sao chép giá trị khóa. Không tạo thêm Cloud project hoặc đăng ký billing trong lượt này.

### Kho bí mật dùng chung — phương án đã chọn ngày 29/11/2026

Liêm giao AI chọn phương án phù hợp và triển khai. Chọn Proton Pass Free, kho `DAYORA - Kho chung` đã tạo, Liêm là người tạo và đứng tên; Kiệt và Ngọc dùng tài khoản Proton Pass riêng. Liêm đã cung cấp riêng email của Kiệt và Ngọc để chuẩn bị mời; không công khai hai email cá nhân trong RUNBOOK. Liêm đã xác nhận gửi cả hai lời mời quyền Editor. AI quan sát 2 invites successfully sent và Invitation sent cho cả hai; người nhận chưa chấp nhận. Liêm là Owner. Quyền Editor cho phép người nhận xem/chỉnh sửa mọi mục trong kho, kể cả mục thêm sau này.

- Theo [hướng dẫn chính thức Proton](https://proton.me/support/pass-browser-share), gói Free hỗ trợ chia sẻ kho tối đa ba người kể cả chủ kho, phù hợp Liêm, Kiệt, Ngọc. [Bảng giá](https://proton.me/pass/pricing) hiển thị Proton Free 0 USD/tháng và không cần thẻ. Phải đối chiếu lại giao diện thực tế khi tạo; không đăng ký gói trả phí.
- Mỗi người đăng nhập bằng tài khoản riêng. Chỉ đưa bí mật thuộc đồ án vào kho: ví dụ OAuth client secret, Gemini API key và khóa webhook SePay khi có. Tài khoản Gmail/GitHub cá nhân tiếp tục do chủ tài khoản tự quản lý; ưu tiên mời quyền trên từng dịch vụ.
- Liêm tự nhập bí mật trực tiếp vào kho, không gửi giá trị khóa qua chat AI hoặc repo. Trong RUNBOOK chỉ ghi tên kho, người phụ trách và trạng thái bàn giao.
- Kiệt/Ngọc xác nhận nhận đúng quyền và đọc được mục cần dùng trước khi báo đã bàn giao. Hoàn/Phúc nhận thông tin cần thiết qua cơ chế được nhóm thống nhất; chưa có xác nhận đã cấp quyền hoặc nhận khóa.
- Kho đã có hai mục Gemini API - DAYORA và Google OAuth - DAYORA được lưu theo xác nhận Liêm và metadata AI quan sát. Chưa có phản hồi Kiệt/Ngọc chấp nhận lời mời hoặc đọc được khóa. Cần hoàn tất nhập bí mật, bảo vệ tài khoản và bàn giao trước khi đóng task tài khoản ngoài.
- Liêm đã tự xác minh Proton. AI quan sát đúng email đứng tên và Proton Free trong tài khoản, tạo thành công DAYORA - Kho chung rồi gửi hai lời mời Editor sau xác nhận riêng của Liêm. Không cài extension hoặc đăng ký gói trả phí.

- Liêm báo đã lưu ghi chú Gemini API - DAYORA. AI xác minh tên mục có trong kho, có điều khiển Edit và không còn biểu mẫu Create note; chỉ xuất metadata, không sao chép giá trị khóa vào repo/chat. Người nhận có thể truy cập theo quyền đã được Liêm duyệt khi chấp nhận lời mời.

- Cập nhật 30/11/2026: Liêm báo đã lưu Google OAuth - DAYORA. AI xác minh tên mục có trong trang, có Edit, không còn Create note; chỉ xuất metadata, không kiểm tra giá trị Client Secret. Chưa có xác nhận người nhận đọc được thông tin hoặc đăng nhập ứng dụng hoàn chỉnh.

### Facebook app — phần chuẩn bị ngày 30/11/2026

- Liêm báo đã đăng nhập Facebook. AI quan sát nút Bắt đầu và mở đăng ký Meta for Developers; quy trình gồm Register, Verify account, Contact info, About you. Bước Register yêu cầu chấp nhận Điều khoản nền tảng và Chính sách nhà phát triển; AI chưa bấm Tiếp tục. Liêm tự đọc, xác nhận và hoàn tất các bước thông tin/xác minh bằng thông tin thật của mình.
- Email liên hệ ứng dụng dự kiến dùng email đứng tên đã chốt. AI chưa chấp nhận điều khoản thay Liêm; kết quả tự đăng ký của Liêm chưa xác minh. Chưa tạo ứng dụng, khai khóa/callback, cấp quyền quản lý, gửi xét duyệt hoặc chuyển Live.
- Theo phạm vi task, cần có URL website và trang chính sách quyền riêng tư phù hợp trước khi chốt cấu hình nộp xét duyệt. Các URL công khai này chưa được xác minh; không khai URL mẫu hoặc tuyên bố đã xét duyệt.
- Liêm báo Meta nhắc thiết bị không thường dùng; chưa có nguyên văn để xác định nguyên nhân. AI đã hỏi nội dung thông báo và bước gặp lỗi. Đề xuất thử quy trình trên thiết bị/trình duyệt Liêm thường dùng Facebook là hướng kiểm tra, chưa xác minh khắc phục. Không nêu thời gian mở khóa cố định hoặc thay đổi cơ chế bảo vệ. Nguồn đối chiếu chung: [Bảo vệ tài khoản Meta](https://www.meta.com/safety/topics/safety-basics/tools/security/).

- Ảnh Liêm cung cấp ngày 30/11 xác minh thông báo hạn chế tại Contact info / nhập mã email. Register có dấu hoàn tất. Hướng xử lý: Liêm tự tiếp tục trên thiết bị hoặc profile trình duyệt thường dùng Facebook; nếu Meta vẫn hạn chế thì theo hướng dẫn chờ của Meta. Chưa có thời hạn cố định hoặc kết quả khắc phục. Không cần sửa code DAYORA cho thông báo này; AI không điều khiển trình duyệt trong lúc chờ Liêm tự xác minh.

### Facebook app — cập nhật sau khi tạo thành công ngày 30/11/2026

Ghi chú này thay thế tình trạng đang bị chặn ở phần chuẩn bị phía trên.

- Liêm tự hoàn tất đăng ký developer và bấm Tạo ứng dụng ở bước điều khoản. AI xác minh dashboard DAYORA, App ID `2338507426729763`, email liên hệ là email đứng tên đã chốt, trạng thái Chưa đăng; trường hợp sử dụng Đăng nhập bằng Facebook, chưa kết nối hồ sơ doanh nghiệp.
- Liêm xác nhận riêng: Đồng ý lưu callback và thêm quyền email. AI lưu URI `https://rpxssdjhcfemkjtmekpn.supabase.co/auth/v1/callback`, quan sát thông báo Đã lưu thay đổi. Sau đó thêm email, quan sát email và public_profile ở trạng thái Sẵn sàng thử nghiệm; không thêm các quyền khác.
- OAuth ứng dụng và OAuth trên web đang bật; HTTPS và khớp URI nghiêm ngặt bật. Đăng nhập nhúng, thiết bị và JavaScript SDK tắt; chưa thay đổi các công tắc này.
- Chưa đọc/lưu App Secret, chưa bật Facebook provider trong Supabase, chưa cấp quyền quản lý thành viên và chưa thử đăng nhập thực tế. Không ghi khóa thật vào repo.
- Meta liệt kê xác minh doanh nghiệp và xét duyệt ứng dụng trong yêu cầu phát hành. URL website/chính sách quyền riêng tư/xóa dữ liệu công khai chưa xác minh; chưa nộp xét duyệt hoặc tuyên bố Live.

### Facebook provider — xác minh sau khi Liêm lưu ngày 30/11/2026

- Liêm tự lấy App Secret từ Meta, nhập vào Supabase và bấm Save theo phản hồi đã lưu. AI chỉ xác minh metadata: danh sách hiển thị Facebook Enabled; mở lại biểu mẫu thấy Facebook enabled bật, Allow users without an email tắt, Save bị vô hiệu hóa. Không xuất hoặc ghi giá trị khóa.
- Kết quả này cập nhật các ghi chú trước về provider chưa bật. Chưa có thử đăng nhập Facebook từ DAYORA, bàn giao cho thành viên, lưu Facebook OAuth vào kho chung hoặc phát hành Meta công khai. Các yêu cầu xét duyệt/URL công khai còn chờ.

### Kho chung — bổ sung Facebook OAuth ngày 30/11/2026

- Liêm tự mở khóa Proton Pass. AI chuẩn bị ghi chú Facebook OAuth - DAYORA trong DAYORA - Kho chung, chỉ điền App ID, callback, người phụ trách và chỗ giữ khóa. Liêm tự thay chỗ giữ bằng App Secret và bấm Create note, sau đó xác nhận đã lưu.
- AI xác minh tên Facebook OAuth - DAYORA, có nút Edit, không còn biểu mẫu Create note và đúng kho chung; không đọc/xuất giá trị khóa để đối chiếu. Kết quả này cập nhật ghi chú trước về khóa Facebook chưa lưu.
- Kho hiện có ba mục đã được xác minh theo tên/trạng thái: Gemini API - DAYORA, Google OAuth - DAYORA, Facebook OAuth - DAYORA. Lần kiểm tra lời mời gần nhất vẫn chờ Kiệt/Ngọc chấp nhận; chưa có xác nhận người nhận truy cập thông tin hoặc đăng nhập Google/Facebook thành công trên DAYORA.

### Lời mời kho chung — kiểm tra lại ngày 30/11/2026

Liêm chuyển phản hồi Ngọc đang chờ xác nhận quyền truy cập và sau đó đồng ý xác nhận Ngọc quyền Editor. Khi kiểm tra lại Manage access, cả hai lời mời vẫn hiển thị Invitation sent và The user did not accept the invitation yet; danh sách Members chỉ có Liêm Owner. Nút Confirm access từng xuất hiện dưới Ngọc nhưng không còn khi quay lại và sau khi mở lại Manage access. Menu của đúng lời mời Ngọc chỉ có Resend invitation và Remove access. AI chưa xác nhận được truy cập, không gửi lại hoặc xóa lời mời. Cần Ngọc kiểm tra lời mời trong đúng tài khoản được mời; chưa coi việc đăng nhập Proton là đã nhận kho.

### Phần độc lập đã chuẩn bị — trang chính sách và bàn giao ngày 30/11/2026

- Đã bổ sung hai trang tĩnh: [quyền riêng tư](../apps/web/public/privacy-policy/index.html) và [hướng dẫn yêu cầu xóa dữ liệu](../apps/web/public/data-deletion/index.html), cùng CSS và liên kết ở chân trang React. Đọc được khi chưa đăng nhập và không cần API; chưa triển khai công khai hoặc nhập URL localhost vào Meta.
- Xem [ACCOUNTS-HANDOFF.md](ACCOUNTS-HANDOFF.md) để bàn giao cho Kiệt/Ngọc/Hoàn/Phúc, xử lý yêu cầu dữ liệu thủ công và khai URL chính sách sau khi deploy. Liêm/Ngọc cần rà soát nội dung, Liêm xác nhận tiếp nhận yêu cầu qua email; chưa tự chốt thời hạn lưu/xóa hoặc tuyên bố tuân thủ pháp luật.
- Kiểm tra: build web và lint đạt; trình duyệt xác minh hai trang tại 1366×768/390×844, không tràn ngang, có CSS; liên kết qua lại và từ footer hoạt động, tải lại trực tiếp trang quyền riêng tư vẫn có nội dung. Không chạy OAuth, webhook SePay, gửi email hoặc xóa dữ liệu.
- Còn chờ: URL HTTPS web/API thực tế và deploy trang; lời mời/quyền truy cập được người nhận xác nhận; quyền đứng tên trên dịch vụ; kiểm thử tích hợp; Meta hoàn tất yêu cầu phát hành thực tế. SETUP-ACCOUNTS-PM chưa đóng.

### Đính chính phạm vi phối hợp — ngày 30/11/2026

Sau khi Liêm yêu cầu kiểm tra lại phân công, đã đối chiếu issue SETUP-ACCOUNTS-PM và các task riêng. Tiêu chí tài khoản yêu cầu Kiệt/Hoàn/Phúc xác nhận có thông tin để làm; không yêu cầu bốn người hoàn tất toàn bộ tích hợp hoặc QA mới bàn giao. Ngọc đồng quản lý theo quyết định của Liêm, không có tên trong ba người xác nhận bắt buộc của tiêu chí gốc. OAuth/Gemini của Hoàn, OAuth frontend của Phúc và cấu hình Gemini của Kiệt thuộc P6; SePay hiện tại có task riêng cho Hoàn/Kiệt/Ngọc/Phúc. Bảng ở ACCOUNTS-HANDOFF.md đã sửa để phân biệt thông tin cần nhận ngay và công việc lập trình theo phase. Chưa có xác nhận người nhận đủ thông tin hoặc quyết định đóng task.

### Xác nhận bàn giao bổ sung — ngày 30/11/2026

Liêm xác nhận Ngọc đã truy cập kho chung thành công, Hoàn và Phúc đã xác nhận đủ thông tin. Ảnh do Liêm cung cấp cho thấy Ngọc mở được kho ba mục và ghi chú Facebook OAuth; ảnh có dữ liệu bí mật nên không sao chép vào repo. Kết quả Hoàn/Phúc được ghi theo phản hồi Liêm, không coi là bằng chứng đã tích hợp hoặc chạy test. Bảng tài khoản cập nhật tình trạng Ngọc; Kiệt chưa có xác nhận mới trong lượt này. Xem mục xác nhận mới nhất trong ACCOUNTS-HANDOFF.md. Chưa có URL web/API thật hoặc xác nhận hoàn tất cấu hình công khai/quyền quản lý còn chờ; chưa đóng task.

### Đính chính xác nhận Hoàn theo phản hồi chi tiết — 30/11/2026

Liêm chuyển phản hồi mới của Hoàn: đã nhận URL/publishable key Supabase, nhưng chưa nhận GEMINI_API_KEY; GEMINI_MODEL chưa chốt; chưa nhận cấu hình tài khoản nhận tiền/khóa webhook SePay hoặc URL triển khai đã xác minh. Phép thử DB chỉ đọc lỗi SELF_SIGNED_CERT_IN_CHAIN, OAuth chưa kiểm thử; chưa xác nhận tích hợp thành công. Ghi Hoàn đã nhận một phần thay cho đủ thông tin ở xác nhận tổng quát trước. Xem bảng hiện hành trong ACCOUNTS-HANDOFF.md. Kiệt phối hợp kiểm tra chứng chỉ, cấu hình SePay/API theo task riêng; PM/Kiệt bàn giao Gemini qua kênh riêng và hoàn thiện URL web/redirect khi có. Ngọc/Phúc giữ trạng thái đã xác nhận theo nguồn trước; chưa đóng task.

### Bàn giao Gemini cho Hoàn — lời mời đã gửi ngày 30/11/2026

Liêm đã xác nhận cụ thể lưu bản Gemini trong kho DAYORA - Backend và mời Hoàn quyền Viewer (chỉ xem toàn kho, gồm mục thêm sau). Kho backend hiện chỉ có Gemini API - DAYORA (copy); bản Gemini trong DAYORA - Kho chung và quyền Kiệt/Ngọc giữ nguyên. Proton xác minh Invitation sent cho đúng người nhận; Hoàn chưa chấp nhận tại lần kiểm tra cuối, nên chưa ghi đã nhận khóa. Email Hoàn và giá trị khóa không đưa vào repo. Model Gemini, cấu hình SePay/URL triển khai và kiểm thử còn theo trạng thái đang chờ.

### Hoàn đã nhận khóa Gemini — 30/11/2026

Theo xác nhận Liêm, Hoàn đã join kho DAYORA - Backend thành công và nhận khóa Gemini. Phần bàn giao Gemini cho Hoàn đã có phản hồi nhận; thay thế trạng thái chờ trong ghi chú trước. Không ghi giá trị khóa hoặc email riêng. Chưa suy ra tích hợp Gemini thành công, model đã chốt hoặc các phần SePay/URL/chứng chỉ DB đã được xử lý.

## Cập nhật từ Kiệt và chuẩn bị Vercel — 30/11/2026

- Kiệt xác nhận truy cập kho chung đủ ba mục, quyền Owner Supabase cho Liêm và Kiệt, quản lý Render bằng tài khoản Kiệt theo Hobby/Free. Các quyền này ghi theo phản hồi Kiệt; không cấp thêm quyền hoặc yêu cầu chia sẻ mật khẩu.
- API: https://ecommerce-dayora-project.onrender.com; AI kiểm tra GET /api/health nhận HTTP 200 với status ok, service dayora-api. Không suy ra DB/OAuth/SePay đã được nghiệm thu từ health.
- GitHub CLI xác minh PR 737 và 738 đã merge ngày 30/11/2026. Main chưa có vercel.json ở gốc hoặc apps/web. Các bản ghi cũ chưa merge/chưa có xác nhận được thay thế bằng cập nhật này, lịch sử AI log giữ nguyên.
- Đã chuẩn bị nhánh setup/vercel-frontend từ main mới nhất trong worktree riêng, giữ nguyên thay đổi ngoài phạm vi ở bản VS Code cũ. Bổ sung vercel.json cho build frontend, API proxy Render, trang chính sách và fallback React Router; production API mặc định /api, local dev giữ localhost.
- Xem [VERCEL-DEPLOY.md](VERCEL-DEPLOY.md) để import cấu hình đúng Root Directory. Vercel hiện yêu cầu đăng nhập; chưa xác minh đã có project DAYORA, chưa import repo hoặc deploy.
- Frontend domain và hai URL chính sách chưa có kết quả công khai; chỉ sau khi xác minh mới cập nhật Supabase/Meta. Webhook SePay và Gemini P6 theo task riêng, không chờ mọi tính năng hoàn thành mới bàn giao tài khoản.

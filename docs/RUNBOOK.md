## Checklist dữ liệu demo P2

Dùng database thử riêng đã thống nhất với BD2 Châu và QA. Ghi tên môi trường, SHA backend và thời điểm kiểm tra trước khi chuẩn bị dữ liệu. Tài khoản, địa chỉ và đơn mẫu dùng thông tin giả.

### Dữ liệu cần có

| Dữ liệu | Điều kiện trước demo |
| --- | --- |
| Sản phẩm và SKU | Seed mẫu có 26 sản phẩm và 30 SKU cho picnic, hẹn hò và đi biển. SKU dùng để trình diễn phải đang bán, có giá và ảnh, với ít nhất 10 đơn vị khả dụng (`stock - reserved`). Mức 50 đơn vị của seed chỉ áp dụng khi tạo SKU lần đầu. |
| `DAYORA10` | Giảm 10%, tối đa 50.000 đồng, tiền hàng tối thiểu 300.000 đồng. |
| `PICNIC50K` | Giảm cố định 50.000 đồng, tiền hàng tối thiểu 500.000 đồng. |
| Voucher lỗi và khuyến mãi | Chuẩn bị một voucher QA đã hết hạn hoặc hết lượt. Kiểm tra khuyến mãi **Ưu đãi mùa picnic** còn hiệu lực và xuất hiện trên web nếu dùng trong demo. |
| Tài khoản và đơn mẫu | Có một tài khoản khách thử đăng nhập được và một đơn mẫu tạo qua checkout bằng địa chỉ giả. Dùng tài khoản chưa dùng voucher tương ứng để chạy ca thành công. |

Đối chiếu hiệu lực, trạng thái, lượt còn lại và giới hạn mỗi người của voucher trên DB demo. Seed giữ số lượt đã dùng và lịch hiệu lực của voucher đã có. Dùng [mã seed](../apps/api/prisma/seed.ts) để đối chiếu giá trị khi tạo mới.

### Chuẩn bị và kiểm tra chạy lại seed

1. Xác nhận `DATABASE_URL` và `DIRECT_URL` đều trỏ tới database thử riêng. Kiểm tra migration theo [SETUP](SETUP.md#4-kiểm-tra-schema-migration-và-seed), sau đó chạy `npm run db:seed -w api`.
2. Kiểm tra log seed và dữ liệu của cả hai voucher, khuyến mãi và SKU. Nếu cần trình diễn Kit Builder, chuẩn bị thêm biến seed admin theo SETUP và kiểm tra có RuleSet `PUBLISHED`.
3. Trên database thử riêng, thay đổi tồn kho của một SKU thử rồi ghi lại mã SKU, `stock`, `reserved` và số SKU. Chạy seed lần hai và đối chiếu các giá trị. Ca đạt khi tồn, số giữ và số SKU giữ nguyên. Nhánh cập nhật của seed giữ các trường tồn của SKU đã có. Xem [tình huống B4](learning/PITFALLS.md#b4).
4. Tạo tài khoản và đơn mẫu qua luồng web. Thống nhất danh sách bản ghi thử cần dọn với Châu. Nếu cần cố định thời gian sống của đơn khi chạy kiểm thử cục bộ, dùng `DISABLE_ORDER_EXPIRY=1` trong phiên kiểm thử và bỏ biến sau khi chạy.

### Xác nhận trước giờ demo

| Ca | Thao tác và kết quả mong đợi |
| --- | --- |
| API và tồn | `GET /api/health` trả `status: ok`. Đăng nhập, mở sản phẩm mẫu, kiểm tra đủ tồn khả dụng rồi thêm vào giỏ. |
| Giảm phần trăm | Áp `DAYORA10` với tiền hàng đủ ngưỡng. Ví dụ 300.000 đồng giảm 30.000 đồng và 600.000 đồng chỉ giảm 50.000 đồng. |
| Giảm cố định | Dùng giỏ riêng hoặc bỏ voucher trước, áp `PICNIC50K` với tiền hàng từ 500.000 đồng và đối chiếu mức giảm 50.000 đồng. |
| Từ chối voucher | Thử voucher QA đã hết hạn hoặc hết lượt. Web báo lỗi và tổng tiền giữ nguyên phần giảm trước lần thử. |
| Checkout | Dùng dữ liệu giả. Đối chiếu tiền hàng, giảm giá, phí giao theo địa chỉ và tổng thực trả với chi tiết đơn. Ghi mã đơn mẫu và trạng thái thanh toán thực tế. |

Khi xác nhận, ghi ngày giờ, URL hoặc tên môi trường, SHA, mã SKU hoặc mã đơn, giá trị mong đợi, giá trị quan sát và người kiểm tra. Đối chiếu luồng checkout và voucher với [yêu cầu nghiệp vụ](../REQUIREMENTS.md) và [quyết định nhóm](DECISIONS.md). Các mục chưa chạy giữ trạng thái **Chờ kiểm tra**.

## Cấu hình thanh toán SePay Test mode

Backend SePay đã vào `main` qua [PR #747](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/747), tại commit `b731e61`. Đối chiếu SHA đang Live trên Render trước khi cấu hình webhook công khai theo PRJ-P3-DO-SEPAY.

### Chuẩn bị API trên Render

1. Xác nhận commit backend được review và đúng database đích của nhóm. Nếu có migration mới, áp dụng bằng `npm exec -w api -- prisma migrate deploy` trước khi khởi động bản mới. Trên Windows PowerShell có thể dùng `npm.cmd`.
2. Trong Render → Environment, thêm `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_BANK` theo tài khoản giả lập và `SEPAY_WEBHOOK_KEY` lấy từ kho được cấp quyền. Dùng cùng khóa cho Render và SePay, rồi deploy commit đã kiểm tra.
3. Ghi SHA đang Live và kiểm tra [API health](https://ecommerce-dayora-project.onrender.com/api/health). HTTP 200 ở endpoint này xác nhận dịch vụ chạy.

### Khai webhook trong SePay

1. Mở **Test mode → Tích hợp Webhook → Thêm webhook**. Chọn tài khoản giả lập **DAYORA TEST**, loại giao dịch **Tất cả**, định dạng **JSON** và xác thực **API Key**.
2. Đặt URL nhận POST là `https://ecommerce-dayora-project.onrender.com/api/payments/sepay/webhook`. Nhập cùng khóa đã cấu hình trên Render.
3. Bật **Tự động gửi lại khi server trả lỗi**, lưu và mở lại để xác nhận công tắc. Theo dõi mã HTTP và số lần gửi trong nhật ký Test mode.

### Chạy thử cùng QA

Phối hợp với Ngọc theo PRJ-P3-QA-SEPAY. Sau bước **Gửi thử**, tạo một đơn còn hạn và một giao dịch mô phỏng **tiền vào** có đúng mã đơn, tài khoản và số tiền.

| Ca | Kết quả mong đợi |
| --- | --- |
| Giao dịch hợp lệ | Webhook được ghi nhận, đơn `CONFIRMED`, thanh toán `PAID`, tồn và số lượng giữ giảm đúng số lượng mua |
| Thiếu hoặc sai API Key | API trả 401, dữ liệu nghiệp vụ giữ nguyên |
| Số tiền lệch | Đơn giữ trạng thái chưa xác nhận, giao dịch được ghi nhận để đối soát |
| Gửi lại cùng mã giao dịch | API ghi nhận đã xử lý, tồn chỉ giảm ở lần đầu |

Ghi giờ chạy, môi trường, SHA, mã đơn, mã giao dịch thử, mã HTTP và dữ liệu trước–sau. Che khóa và header xác thực trong minh chứng. Lưu kết quả test mock riêng với kết quả SePay Test mode.

## Tài khoản ngoài — theo dõi PM

Task: `SETUP-ACCOUNTS-PM`. Liêm xác nhận ngày 29/11/2026: Liêm (PM) đứng tên chính, Kiệt và Ngọc cùng quản lý. Email đứng tên đã được Liêm xác nhận: liemnguyen.workspace@gmail.com; tài khoản GitHub: liemnguyen-work. Quyền thực tế trên từng dịch vụ và tình trạng tạo các tài khoản vẫn cần xác minh. Chỉ ghi tên dịch vụ, người phụ trách và mô tả nơi lưu chung; không ghi khóa, mật khẩu, mã khôi phục hoặc liên kết chứa thông tin bí mật.

SePay Test mode là môi trường thanh toán thử nghiệm theo quyết định K12 ngày 26/11/2026. Xem quy trình cấu hình và kiểm thử ở đầu RUNBOOK.

### URL đã đối chiếu để QA nghiệm thu — 01/12/2026

| Cấu hình | Giá trị đã lưu | Minh chứng / phạm vi |
|---|---|---|
| Web Production | https://ecommerce-dayora-project.vercel.app | Vercel Ready, nguồn main; domain đã kiểm tra công khai |
| Supabase Site URL | https://ecommerce-dayora-project.vercel.app | Tải lại URL Configuration và đọc đúng giá trị; Save changes vô hiệu hóa |
| Supabase Redirect URLs | http://localhost:5173 và https://ecommerce-dayora-project.vercel.app | Tải lại trang, Total URLs: 2; giữ localhost |
| Callback provider Google/Facebook | https://rpxssdjhcfemkjtmekpn.supabase.co/auth/v1/callback | Callback Supabase đã cấu hình; không thay bằng domain web |
| Meta Privacy Policy URL | https://ecommerce-dayora-project.vercel.app/privacy-policy/ | Tải lại App settings / Basic, đúng giá trị đã lưu |
| Meta User Data Deletion | https://ecommerce-dayora-project.vercel.app/data-deletion/ | Loại URL hướng dẫn xóa dữ liệu, không phải callback xóa; đọc lại giá trị đã lưu |

OAuth từ DAYORA chưa kiểm thử ở thời điểm đối chiếu này. Allowlist hiện chỉ có URL gốc nêu trên; chưa thêm /login/callback hoặc wildcard. Khi tích hợp P6, Hoàn/Phúc phải chốt route callback frontend thật rồi phối hợp bổ sung và kiểm thử redirect trước khi nghiệm thu OAuth; không coi hai URL gốc là bằng chứng mọi route đăng nhập đã đủ.

Facebook app DAYORA đã có logo/URL/hạng mục và kết nối hồ sơ Dayora, nhưng vẫn Chưa đăng, hồ sơ Chưa xác minh. Liêm xác nhận chỉ là đồ án sinh viên, chưa có doanh nghiệp/hộ kinh doanh đăng ký thật; chưa gửi hồ sơ xác minh. Theo cập nhật Liêm ngày 01/12/2026, phạm vi demo nội bộ dùng tài khoản có vai trò Tester ở P6 theo đề xuất Ngọc. Chưa cấp vai trò Tester mới hoặc chạy OAuth; không bảo đảm người ngoài nhóm tự đăng nhập được.

Ngọc đã đồng ý phần thiết lập theo xác nhận Liêm; URL đã đối chiếu và tài liệu đã lên main qua PR 742. Đã có căn cứ để Ngọc chốt nghiệm thu phần thiết lập SETUP-ACCOUNTS-PM theo phạm vi này; trạng thái issue vẫn OPEN tại lần kiểm tra, AI chưa đóng thay. OAuth triển khai/kiểm thử ở P6, Facebook Live và đăng nhập người ngoài không được ghi là đã đạt. Nếu tiêu chí chấm yêu cầu người ngoài tự đăng nhập, nhóm hỏi thầy trước khi nghiệm thu theo phạm vi mở rộng.

| Dịch vụ / tài khoản | Người đứng tên | Người phối hợp | Nơi lưu thông tin truy cập / khóa chung | Tình trạng xác nhận |
|---|---|---|---|---|
| Google Cloud — OAuth client | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn, Phúc phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 29/11/2026: đã tạo dự án DAYORA (dayora-516215) trong tài khoản đứng tên. Đã lưu cấu hình Google Auth sau khi Liêm xác nhận; web client DAYORA Web - Supabase đã được Liêm tạo; Google hiển thị OAuth client created và client Enabled. Liêm xác nhận đã nhập thông tin và lưu Google provider; AI kiểm tra Google ENABLED, hai tùy chọn bảo mật tắt. Chưa thử đăng nhập thực tế |
| Facebook Developers — ứng dụng đăng nhập | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn, Phúc phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 01/12/2026: DAYORA đã tạo, logo nền trong suốt 1024x1024, hạng mục Mua sắm; hai URL chính sách đúng bảng trên đã lưu. Callback Supabase, email/public_profile và Facebook provider đã cấu hình. App kết nối hồ sơ Dayora, vẫn Chưa đăng/Chưa xác minh; OAuth DAYORA chưa kiểm thử. Kiệt/Ngọc xác nhận vào kho chung; Hoàn/Phúc xác nhận nhận thông tin theo ghi chú bàn giao. Phạm vi demo Tester nội bộ ở P6 theo cập nhật Liêm ngày 01/12/2026; chưa có kết quả OAuth hoặc Facebook Live. |
| Supabase — dự án và provider Google/Facebook | Liêm và Kiệt (Owner, theo xác nhận Kiệt) | Kiệt, Ngọc quản lý cùng; Hoàn phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | 01/12/2026: dự án DAYORA, Google/Facebook đã bật theo các lần xác minh trước. Tải lại URL Configuration: Site URL là https://ecommerce-dayora-project.vercel.app; allowlist có đúng URL gốc này và http://localhost:5173. Chưa có /login/callback, chưa kiểm thử OAuth. Quyền Owner Liêm/Kiệt theo phản hồi Kiệt; phiên kiểm tra URL hiện TuanKiet-coder1. |
| Google AI Studio — Gemini | Liêm (PM) | Kiệt, Ngọc quản lý cùng; Hoàn phối hợp tích hợp (quyền chưa xác nhận) | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | Đã tạo khóa DAYORA Gemini API, lưu trong kho chung. Kiệt/Ngọc xác nhận truy cập; Hoàn đã tham gia kho DAYORA - Backend và nhận khóa theo xác nhận Liêm. Model chưa chốt; cấu hình Render/gọi Gemini chờ task P6, không coi bàn giao khóa là đã tích hợp. |
| Render — API | Kiệt (DO), tài khoản riêng theo phương án Hobby/Free | Liêm (PM) theo dõi bàn giao | Biến môi trường trên Render do Kiệt quản lý; bí mật bàn giao qua kênh riêng/kho đã chốt, không ghi trong repo | 01/12/2026, theo Kiệt qua Liêm: Render Live ở commit 60b7066; GET /api/health trả 200. Backend SePay chưa deploy, bốn biến SEPAY_* chưa có trong service. AI chưa đối chiếu trực tiếp dashboard Render trong lượt này; health không chứng minh thanh toán. Chờ backend/migration được review, cấu hình và deploy để kiểm thử |
| Vercel — web | Liêm (PM) | Kiệt, Ngọc phối hợp; chưa cấp quyền Vercel | Tài khoản riêng Liêm kết nối GitHub repo nhóm; không chia sẻ mật khẩu tài khoản cá nhân | 01/12/2026: Liêm quản lý workspace DAYORA (dayora4), Hobby, project ecommerce-dayora-project. Production https://ecommerce-dayora-project.vercel.app từ main sau PR 740; tự triển khai khi push main. Hai URL chính sách đã kiểm tra công khai; chưa cấp quyền quản lý Vercel cho Kiệt/Ngọc. |
| SePay — Test mode | Liêm (PM) | Kiệt triển khai, Ngọc quản lý cùng và thử; Hoàn phối hợp tích hợp | Proton Pass Free / DAYORA - Kho chung (đã tạo; Kiệt và Ngọc đã xác nhận truy cập; quyền kho chung Editor theo phạm vi Liêm đã duyệt. Hoàn nhận riêng Gemini trong kho DAYORA - Backend quyền Viewer) | Tài khoản Liêm, Free/Test mode và ngân hàng giả lập DAYORA TEST đã tạo. Theo Kiệt ngày 01/12/2026 qua Liêm: chưa khai webhook Test mode, service Render chưa có bốn biến SEPAY_*, chưa có giao dịch thử. URL POST dự kiến /api/payments/sepay/webhook chưa được xác nhận hoạt động; bí mật bàn giao riêng, không ghi giá trị trong repo. |

Ưu tiên mời từng thành viên bằng tài khoản riêng và cấp quyền theo nhiệm vụ khi dịch vụ hỗ trợ. Chưa xác nhận đã cấp quyền thực tế; không công khai thông tin truy cập trong repo.

### Các thông tin cần chốt để bàn giao

- [ ] Chốt người đứng tên và người phối hợp cho từng dịch vụ; xác định nơi lưu chung và quyền truy cập.
- [x] Google OAuth client có redirect URL của Supabase phù hợp môi trường nhóm.
- [x] Facebook app có URL chính sách quyền riêng tư, cấu hình đăng nhập và tình trạng xét duyệt được ghi nhận.
- [x] Supabase bật đúng provider và khai Site URL, redirect URL phù hợp web đã deploy.
- [x] Gemini đã có khóa, Kiệt xác nhận đã truy cập mục khóa trong kho chung.
- [ ] Cấu hình Gemini ở môi trường API khi task P6 sẵn sàng; không phải bằng chứng bàn giao khóa còn thiếu.
- [ ] Kiệt xác nhận phần tài khoản SePay Test mode và việc bàn giao cho Hoàn, Ngọc theo task SePay của DO.
- [x] Kiệt, Hoàn và Phúc xác nhận đã có thông tin cần thiết để thực hiện công việc.

Bảng được cập nhật bằng phản hồi hoặc kết quả thực tế. Chưa đánh dấu hoàn thành chỉ từ việc tạo khung tài liệu.

Các phần ghi ngày bên dưới lưu lịch sử từng lần thiết lập. Khi đối chiếu hiện trạng, dùng bảng tài khoản và URL ở trên cùng các cập nhật mới nhất; trạng thái đang chờ trong ghi chú cũ không thay thế kết quả mới đã xác minh.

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


## Phạm vi demo nội bộ — 01/12/2026

Theo cập nhật Liêm, phạm vi thiết lập SETUP-ACCOUNTS-PM phục vụ demo Facebook Login bằng tài khoản có vai trò Tester khi làm P6; Facebook chưa Live và OAuth hiện chưa kiểm thử. Liêm trước đó cũng báo Ngọc đã đồng ý phần thiết lập/URL sau khi PR 741 và 742 merge. Đây là xác nhận do Liêm chuyển, không ghi như một bình luận GitHub hoặc phê duyệt trực tiếp mà AI đã đọc.

Cập nhật này ghi nhận phạm vi demo và các giới hạn hiện có. Không tự chuyển trạng thái Meta, cấp vai trò Tester, thêm callback frontend, chạy OAuth hoặc đánh dấu các việc đó hoàn thành. Chỉ đề nghị chốt nghiệm thu phần tạo/cấu hình/bàn giao tài khoản; việc đóng issue được thực hiện khi người phụ trách ghi minh chứng và chốt nghiệm thu theo quy trình. Tại thời điểm cập nhật, issue vẫn OPEN.


## SePay — cập nhật môi trường ngày 01/12/2026

Nguồn: Kiệt kiểm tra GitHub/Render và gửi cập nhật, Liêm chuyển lại trong hội thoại. Đây là thông tin được bàn giao; AI chưa đăng nhập Render hoặc xem giá trị biến môi trường trong lượt này.

- Theo Kiệt, API Render đang Live tại commit `60b7066`; `GET /api/health` trả HTTP 200 ngày 01/12. Kết quả chỉ xác nhận API hoạt động.
- Backend SePay chưa có trên main/chưa deploy theo Kiệt. Đối chiếu GitHub trong lượt này: main `9a0c51ca3648110a4d348311d153c2069a44976a`, PR mở gồm 744 (PM) và 745 (QA), chưa thấy PR backend SePay mở. Không suy ra Hoàn chưa làm cục bộ.
- URL webhook **dự kiến**, chưa khai trong SePay Test mode và chưa xác nhận hoạt động: `POST https://ecommerce-dayora-project.onrender.com/api/payments/sepay/webhook`. Không dùng URL này làm bằng chứng nhận webhook thành công.
- Kiệt báo cả bốn biến `SEPAY_*` chưa có trong cấu hình service. Hoàn/Kiệt thống nhất tên biến theo code và tệp mẫu khi bàn giao; không suy tên hoặc giá trị từ thông tin hiện tại. Khóa chuyển qua kho/kênh riêng đã cấp quyền.
- Chưa có giao dịch SePay Test mode hoặc kết quả xử lý để nghiệm thu. Chưa xác nhận tùy chọn retry HTTP ngoài 2xx đã bật.

Trình tự phối hợp: Hoàn triển khai backend theo D12, Châu review model/migration/hợp đồng; Ngọc có thể kiểm thử mock trên đúng SHA nhánh backend. Kiệt chuẩn bị cấu hình, áp dụng migration đã review và deploy bản backend sau merge; khai webhook Test mode và kiểm retry; phối hợp Ngọc thử giao dịch. Kiệt gửi lại SHA deploy, thời gian, mã đơn/mã giao dịch thử và kết quả đã che bí mật. Kết quả mock, DB và Test mode phải ghi riêng; chưa có bằng chứng thì giữ Chưa chạy.

## Quy trình triển khai Production

### API trên Render

1. Mở dịch vụ `ecommerce-dayora-project` và chọn commit đã được duyệt trên `main`. Nếu thiết lập lần đầu, tạo Web Service từ repo nhóm, chọn Node và vùng Singapore. Lấy lệnh build, lệnh start và health check `/api/health` từ `render.yaml`.
2. Trong Environment, kiểm tra `NODE_ENV=production`, `DATABASE_URL` và `DIRECT_URL` đều trỏ tới DB Production, `WEB_ORIGIN` là `https://ecommerce-dayora-project.vercel.app`, và `JWT_SECRET` đã được cấu hình. Nếu bản phát hành dùng Supabase hoặc SePay, kiểm tra các biến tương ứng theo `render.yaml` và mục SePay bên dưới. Lưu giá trị bí mật trong dashboard.
3. Trước khi khởi động bản mới, đối chiếu `apps/api/prisma/migrations` với bảng `_prisma_migrations` trên đúng DB đích và chạy `npm exec -w api -- prisma migrate deploy` trong môi trường deploy. Tiếp tục khởi động khi migration thành công. Nếu migration lỗi hoặc báo drift, ghi lại lỗi và báo Liêm.
4. Khi Render báo Live, ghi SHA đang chạy. Dùng `curl -i https://ecommerce-dayora-project.onrender.com/api/health` để xác nhận HTTP 200 và JSON `{"status":"ok","service":"dayora-api"}`.

### Web trên Vercel

1. Mở project hiện tại của nhóm. Nếu thiết lập lần đầu, import repo, chọn framework Vite và để Root Directory ở gốc repo. `vercel.json` khai báo lệnh cài đặt, lệnh build với `VITE_API_URL=/api` và thư mục đầu ra `apps/web/dist`.
2. Trước khi deploy, kiểm tra rewrite `/api/:path*` trong `vercel.json` trỏ đúng tên miền API Production trên Render. Đợi bản deploy của `main` báo Ready.
3. Mở `https://ecommerce-dayora-project.vercel.app` và kiểm tra trang chủ. Dùng `curl -i https://ecommerce-dayora-project.vercel.app/api/health` để xác nhận API qua miền Vercel trả HTTP 200 và JSON.
4. Với đăng nhập Google/Facebook, URL chuyển hướng `/dang-nhap/callback` của từng môi trường phải có trong danh sách **Authentication → URL Configuration → Redirect URLs** của dự án Supabase tương ứng. Khi kiểm tra, đối chiếu URL `redirect_to` thực tế, gồm tham số `next` do web gửi.

Dịch vụ `dayora-api-qa` và DB `DAYORA-QA` dành cho ca kiểm thử. Chạy giao dịch SePay mô phỏng trên QA.

### Biên bản kiểm tra sau deploy

| Thời điểm (GMT+7) | Môi trường | URL web | URL API | Kết quả `/api/health` | IP qua proxy | CORS | Người kiểm tra |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 09/12/2026, 23:08–23:09 | Production | https://ecommerce-dayora-project.vercel.app | https://ecommerce-dayora-project.onrender.com | Gọi trực tiếp Render và qua Vercel đều trả HTTP 200 với `{"status":"ok","service":"dayora-api"}`. | Render đang Live ở SHA `60b7066`. Chờ triển khai bản có `trust proxy` và đo lại `req.ip` trên Production. | Rewrite qua Vercel trả JSON khi kiểm tra bằng `curl`. Khi gọi trực tiếp Render với origin Vercel, phản hồi khai báo `Access-Control-Allow-Origin: http://localhost:5173`. Chưa kiểm tra Network và Console trên trình duyệt. | Codex đo HTTP, Kiệt đối chiếu SHA trên Render. Chờ Châu xác nhận. |
| 09/12/2026, 23:25:58–23:26:38 | QA | Chưa có URL web QA riêng | https://dayora-api-qa.onrender.com | HTTP 200 với `{"status":"ok","service":"dayora-api"}`. Request ID: `56925784-5deb-41c5`. | Kiệt kiểm tra log ứng dụng và xác nhận `req.ip` ghi nhận IP công khai. Commit chọn để deploy: `437ecc7`. | Phản hồi có `Access-Control-Allow-Origin: http://localhost:5173`. Chưa kiểm tra trên trình duyệt. | Kiệt kiểm tra health và log ứng dụng. Chờ Châu xác nhận. |

### PRJ-P6-DO-2.1 — Kiểm tra và deploy lại main trên Render Production

- Cấu hình tại thời điểm kiểm tra: Branch `main`, Auto-Deploy đã bật.
- Nguyên nhân trực tiếp của HTTP `404`: Production đang chạy `437ecc7`, bản chưa có route `POST /api/kits/ai-parse`. Render Events cho thấy bản kế tiếp `7fd2228` đã Live lúc 23:19 ngày 10/12/2026 (GMT+7) và có route này.
- Deploy thủ công từ `main` ngày 11/12/2026. Render Events ghi nhận bắt đầu lúc 22:57 và Live lúc 22:58 (GMT+7), SHA `6dd41dc`.
- Kiểm tra sau deploy: `POST /api/kits/ai-parse` qua Vercel với body `{}` trả HTTP `400 Bad Request` vì thiếu trường `text`.
- Minh chứng: ảnh Render Events đính kèm trong issue nhóm #840.

### Sau mỗi lần merge API

1. Lấy SHA của commit sẽ triển khai trên `main`. Trong Render, chọn đúng service và mở **Deploys → Live → Source** để đối chiếu. Nếu commit chưa lên Live, xem **Events** và log deploy để xác định vướng ở bước nào.
2. Mở `/api/health` trên cùng môi trường. Xác nhận HTTP `200`, `status: ok` và `sha` khớp 7 ký tự đầu của **Source**. Nếu chưa có `sha` hoặc SHA lệch, ghi tình trạng và kiểm tra lại deploy trước khi xác nhận kết quả.
3. Từ thư mục gốc repo, chạy `npm run smoke:live` để kiểm tra Production qua web Vercel. Với QA, chạy `npm run smoke:live -- https://dayora-api-qa.onrender.com`. Script dùng body `{}` cho các request POST. Kết quả `404`, `5xx` hoặc lỗi kết nối là không đạt.
4. Dán bảng kết quả và dòng SHA vào PR hoặc issue. Ghi thời gian theo GMT+7, môi trường, SHA Render và kết quả đối chiếu. Tách mã HTTP của smoke test khỏi kết quả kiểm thử nghiệp vụ với dữ liệu hợp lệ.

#### Biên bản lần chạy đầu của PRJ-P6-DO-2.3

- Ngày: 12/12/2026 (GMT+7).
- Script: `scripts/smoke-live.mjs` tại commit `9a82457`.
- QA và Production đều đạt 10/10 route. Mỗi môi trường có 3 phản hồi `200`, 5 phản hồi `400` và 2 phản hồi `401` theo tiêu chí smoke test.
- `/api/health` ở cả hai môi trường trả `200` nhưng chưa có trường `sha`. Chờ triển khai bản có thay đổi 2.2 và chạy lại để đối chiếu với Source trên Render.


## Bàn giao trang chi tiết ưu đãi — 16/12/2026

Bản đang chờ PM duyệt localhost, chưa được tự coi là lệnh deploy. Sau duyệt, áp migration 20261216003000_promotion_details trên đúng DB trước API mới, rồi frontend. Chương trình cũ có thể thiếu description/terms/voucherId, điền qua quản trị sau khi schema/API đã sẵn sàng. Không seed lại để ghi đè nội dung cũ.

Giá giảm catalog có kế hoạch riêng, [xem hướng dẫn và điều kiện apply](testing/PROMOTION-DETAIL.md). Script mặc định chỉ đọc, giữ giá quản trị đã có. Không dùng migration/seed làm thao tác tự thay giá production. Lượt này chưa áp database hay giá trên môi trường thật.


## Hai chương trình bổ sung, chờ duyệt local — 16/12/2026

Không chạy seed lại để ghi đè nội dung quản trị. Sau khi PM duyệt, có thể xem kế hoạch qua script create-additional-promotions.mts mặc định read-only, chỉ --apply trên DB được xác nhận và sau migration chi tiết ưu đãi. Script giữ chương trình đã có và bỏ qua voucher/nhóm hàng không khả dụng. [Điều kiện và minh chứng](testing/PROMOTION-CATALOG-REFINEMENT.md).


## Preview portable và bàn giao storefront — 16/12/2026

Sau khi cài dependencies/build API, chạy node scripts/preview-storefront.cjs từ repo. Chỉ mở 127.0.0.1:4181 và dữ liệu bộ nhớ, envDir=false. Có admin/cart mẫu, không checkout/DB/payment thật. Bản gom có migration và hai script dữ liệu chỉ chạy riêng theo chỉ đạo, mặc định dry-run. [Hướng dẫn/kiểm tra](testing/STOREFRONT-DELIVERY.md).

# AI Usage Log - DAYORA

Tổng hợp cách tám thành viên sử dụng AI, phần đã kiểm tra hoặc điều chỉnh và minh chứng từ nhật ký cá nhân. Chọn tên trong bảng để đến phần tương ứng.

## Tổng quan

| Thành viên | Phạm vi có AI hỗ trợ được ghi trong nhật ký | Phần thành viên trực tiếp kiểm tra hoặc điều chỉnh | Nguồn |
|---|---|---|---|
| [Liêm](#liêm) | Yêu cầu, luồng nghiệp vụ, điều phối, cải thiện sản phẩm và báo cáo | Chốt phạm vi, phản hồi giao diện, chấp nhận các phần bổ sung và rà tài liệu nghiệp vụ | [liem.md](liem.md) |
| [Đạt](#đạt) | Hệ thiết kế, About, CSS, đánh giá giao diện và tài nguyên | Sửa CSS, kiểm tra font, tương phản, bố cục và chụp ảnh minh chứng | [dat.md](dat.md) |
| [Thành](#thành) | API client và frontend khách hàng, checkout, đánh giá, Kit Builder | Thử giao diện, phản hồi lỗi hiển thị, kiểm tra request và điều chỉnh tương tác | [thanh.md](thanh.md) |
| [Phúc](#phúc) | Xác thực frontend, quản trị, tài khoản và phiên bản quy tắc | Xác nhận phạm vi, thử một số luồng trên trình duyệt và rà vòng đời bản nháp | [phuc.md](phuc.md) |
| [Hoàn](#hoàn) | API khách hàng, tính tiền, checkout, SePay, Kit Engine và AI | Cung cấp yêu cầu, hỏi lại nghiệp vụ, yêu cầu xử lý lỗi theo QA và giải thích các cơ chế quan trọng | [hoan.md](hoan.md) |
| [Châu](#châu) | Schema, migration, seed, preview, Kit API và hợp đồng dữ liệu | Cung cấp mã và kết quả chạy, tự điều chỉnh theo phản biện, lựa chọn phương án trong phạm vi task | [chau.md](chau.md) |
| [Ngọc](#ngọc) | Thiết kế ca kiểm thử, Expected, test viết trước và đọc kết quả | Tự soạn và chỉnh ca, giữ phạm vi yêu cầu, chạy lệnh và đối chiếu kết quả | [ngoc.md](ngoc.md) |
| [Kiệt](#kiệt) | Workspace, database, CI, môi trường và triển khai | Sửa cấu hình, chạy lệnh, đọc log, tạo PR thử và kiểm tra dịch vụ | [kiet.md](kiet.md) |

## Liêm

**Công cụ được ghi nhận:** Codex. Các hoạt động AI bên ngoài được sử dụng theo nguồn có trong từng mục nhật ký.

**AI được dùng ở đâu, để làm gì:** Hỗ trợ hệ thống hóa yêu cầu, phân quyền, luồng mua lẻ và tạo bộ, truy vết FR với mã nguồn và kiểm thử. Hỗ trợ quản lý roadmap, tài liệu triển khai, README và biên soạn báo cáo. Trong các đợt bổ sung sản phẩm, Codex còn hỗ trợ phân tích, viết hoặc sửa mã cho catalog, giỏ, ưu đãi và trải nghiệm Kit AI theo chỉ đạo của PM.

**Phần Liêm kiểm tra hoặc điều chỉnh:** Cung cấp quy định và phạm vi cần thực hiện, xác nhận chính sách phí giao, yêu cầu các bước duyệt localhost và phản hồi bố cục, câu chữ, thao tác. Nhật ký ghi PM tự kiểm tra và chấp nhận ba phần bổ sung catalog/giỏ theo K14. Đối với tài liệu, Liêm yêu cầu bám đúng phạm vi, phân biệt kết quả kiểm tra với kết luận chưa đủ minh chứng và cập nhật kịch bản demo theo mã đã tích hợp.

**Cách đối chiếu kết quả:** Các kiểm tra kỹ thuật do Codex thực hiện được ghi riêng với phản hồi hoặc xác nhận của Liêm. Kết quả kiểm thử không được tự chuyển thành PM đã thao tác mọi trường hợp. Những điều chỉnh về AI tập trung giữ ngữ cảnh, dữ liệu đã khai và lý do giới hạn số lượng, đồng thời duy trì backend tính nghiệp vụ.

**Minh chứng tiêu biểu:** [liem.md](liem.md), các mục `LIEM-20261125-CHECKOUT-F52-001` đến `004`, `LIEM-20261215-CATALOG-ACCEPT-F815-001`, `LIEM-20261215-AI-UX-7B31-002`, `006` và `LIEM-20261211-P6DEMO-K9P-001`.

## Đạt

**Công cụ được ghi nhận:** ChatGPT và Codex.

**AI được dùng ở đâu, để làm gì:** Giải thích design token, font, tương phản và responsive. Hỗ trợ cấu trúc trang Về chúng tôi, phân tích CSS, đối chiếu ảnh, nhận xét câu chữ thông báo và lập báo cáo trải nghiệm. Hỗ trợ kiểm kê nguồn tài nguyên, chuẩn hóa hồ sơ và hướng dẫn kiểm tra trên trình duyệt.

**Phần Đạt kiểm tra hoặc điều chỉnh:** Đạt trực tiếp chỉnh file, chạy dự án, kiểm tra Firefox/DevTools và chụp ảnh. Khi About thiếu khung thẻ và có CSS trùng, Đạt yêu cầu đối chiếu rồi chỉnh lại. Trong đợt tách CSS, Đạt phát hiện thiếu import `cart.css` qua thay đổi dung lượng build và bổ sung lại. Các màu chữ ở giỏ hàng được điều chỉnh sau đối chiếu tương phản. Với bố cục SePay, Đạt thử lại breakpoint và đo chiều rộng ở 390 px.

**Cách đối chiếu kết quả:** Nhật ký ghi build, lint, ảnh trước/sau, phép tính tương phản và số đo trình duyệt. Các nguồn này được phân biệt với nhận xét chỉ dựa trên mã hoặc ảnh. Hồ sơ tài nguyên giữ thông tin nguồn theo từng bản ghi.

**Minh chứng tiêu biểu:** [dat.md](dat.md), các mục `DAT-20261108-C7A42F19-002`, `DAT-20261116-7F3C91A2-002`, `DAT-20261118-P2-001` và phần `P6 - Tương phản giỏ hàng, bố cục 390 px và quy ước bàn phím` trong nhật ký.

## Thành

**Công cụ được ghi nhận:** Codex.

**AI được dùng ở đâu, để làm gì:** Hỗ trợ phân tích, viết và sửa API client, trang chủ, catalog, chi tiết sản phẩm, giỏ, checkout, đơn hàng, đánh giá và Kit Builder. Hỗ trợ kết nối AI vào biểu mẫu, giữ lỗi theo từng món, cập nhật chi phí, responsive và thao tác bàn phím.

**Phần Thành kiểm tra hoặc điều chỉnh:** Thành xem giao diện và gửi ảnh phản hồi. Nhật ký ghi các lần phát hiện chữ chìm trên nền tối, thử hộp đối chiếu 409, kiểm tra lịch sử xem, trường màu SKU và thao tác sao chép thông tin SePay bằng dữ liệu mô phỏng. Khi thử khách và admin trong cùng trình duyệt gây thay cookie, Thành kiểm tra lại bằng hai phiên riêng. Với Kit, Thành đối chiếu lỗi 422, trạng thái lỗi từng món và kết quả sau thao tác nâng ngân sách.

**Cách đối chiếu kết quả:** Lint/build và kiểm tra tự động của Codex được tách khỏi ảnh, thao tác hoặc câu trả lời của Thành. Thành cũng cung cấp phần tự giải thích về tải dữ liệu đánh giá, vai trò Kit Engine, accessibility và các khối trang chủ. Các kết luận được giới hạn theo ảnh hoặc lượt thử đã ghi.

**Minh chứng tiêu biểu:** [thanh.md](thanh.md), các mục `THANH-20261118-PRJ-P2-FD1-2-1-001`, `THANH-20261118-PRJ-P2-FD1-2-4-007`, `thanh-20261206-accessibility-04`, `thanh-20261210-kit-inline-error-02` và `thanh-20261211-cart-integrate-fd2-02`.

## Phúc

**Công cụ được ghi nhận:** Codex. Một số phần tự thuật trong nhật ký ghi việc tham khảo ChatGPT.

**AI được dùng ở đâu, để làm gì:** Hỗ trợ tổ chức trang quản trị, kết nối API sản phẩm, SKU, tài khoản, voucher và khuyến mãi. Codex hỗ trợ triển khai danh sách, chi tiết và chuyển trạng thái đơn, bốn tab tài khoản và giao diện quản trị phiên bản quy tắc. Các mục học tập còn dùng AI để giải thích state, hook, request và validation.

**Phần Phúc kiểm tra hoặc điều chỉnh:** Phúc cung cấp yêu cầu từng bước và xác nhận phạm vi nghiệp vụ. Nhật ký đính chính ghi Phúc đã báo thử trình duyệt ổn cho danh sách và chuyển trạng thái đơn quản trị, cùng khung tab tài khoản. Phần RuleSet thể hiện các điều chỉnh về nhãn DRAFT/PUBLISHED/ARCHIVED, chỉ sửa bản nháp, cập nhật mảng `rules` mà không mất phần tử khác, lưu `perPerson` và đặt lỗi validation vào đúng trường.

**Cách đối chiếu kết quả:** Nhật ký dẫn commit, diff và kết quả lint/build, preview hoặc kiểm tra dịch vụ theo từng bước. Phần `phuc-20261122-p3-review-01` phân biệt nội dung tự thuật với hoạt động Codex thực hiện được xác minh. Mã đã có từ `main` khi tích hợp không được quy toàn bộ thành phần mới của Phúc.

**Minh chứng tiêu biểu:** [phuc.md](phuc.md), các mục `PHUC-P2-FD2-1-01` đến `05`, `phuc-20261122-p3-review-01` và `P4-FD2-1-LOG-01` đến `04`.

## Hoàn

**Công cụ được ghi nhận:** Codex.

**AI được dùng ở đâu, để làm gì:** Hỗ trợ chuẩn bị test trước, triển khai và giải thích xác thực, catalog, hồ sơ, tính giá, checkout, giữ hoặc trả tồn, lượt voucher, thanh toán SePay và đánh giá sau mua. Với Kit Builder, Codex hỗ trợ engine khấu trừ, quy đổi sức chứa, đóng gói, chọn SKU và điều chỉnh bộ. Phần AI gồm gọi Gemini, lọc dữ liệu trả về, giới hạn lượt gọi và xử lý lỗi.

**Phần Hoàn kiểm tra hoặc điều chỉnh:** Hoàn cung cấp yêu cầu và hỏi lại ý nghĩa của các cơ chế, như kiểm tra định dạng email khác xác nhận chủ email, đăng nhập khác guard và cách xử lý tài khoản bị khóa. Hoàn yêu cầu sửa theo phản hồi QA về số lượng đồ mang sẵn, số người chưa xác định, lỗi ngoài giới hạn, checkout thiếu tồn và nhận xét chứa script. Nhật ký có phần Hoàn tự trả lời về OAuth và các test liên quan.

**Cách đối chiếu kết quả:** Codex chạy các bộ test, lint/build và một số yêu cầu trên QA theo phạm vi được ghi. Các ca mock không được dùng thay bằng chứng đồng thời hoặc nhà cung cấp thật. Ví dụ, bản sửa checkout được kiểm tra để trả `OUT_OF_STOCK` thay vì `CONFIRM_REQUIRED` khi đã thiếu hàng. Việc chặn script giữ hành vi của các trường hợp nhận xét khác theo yêu cầu.

**Minh chứng tiêu biểu:** [hoan.md](hoan.md), các mục `hoan-20261114-tdd1-05`, `hoan-20261202-kit-adjust-01`, `hoan-20261209-oauth-knowledge-01`, `hoan-20261213-checkout-stock-conflict` và `hoan-review-tc-p3-28`.

## Châu

**Công cụ được ghi nhận:** Codex.

**AI được dùng ở đâu, để làm gì:** Giải thích và review Prisma schema, migration, seed, preview đơn hàng, Kit service và HTTP API. Hỗ trợ đối chiếu hợp đồng API với model, controller, DTO và service. Các mục tích hợp còn ghi việc lọc CUSTOMER trong danh sách quản trị và dashboard, cùng dữ liệu SKU/quy tắc khởi tạo.

**Phần Châu kiểm tra hoặc điều chỉnh:** Châu cung cấp mã, output và câu trả lời về khóa duy nhất, dữ liệu giỏ và bằng chứng migration. Khi service đặt nhầm trong tệp test, quá trình hỗ trợ tách mã service và khôi phục test để chạy đúng. Preview được nối với `calculatePricing` để tính cả trần giảm voucher và phí giao. Châu cung cấp kết quả seed lặp, lựa chọn giữ hoặc sửa theo phạm vi task và bổ sung đặc tả để phân biệt model lưu trữ với request/response API.

**Cách đối chiếu kết quả:** Nhật ký ghi unit test tải RuleSet, HTTP test, DTO, contract-check và output Châu cung cấp. Các kiểm tra tĩnh hoặc Prisma mock được ghi đúng chế độ. Phản hồi Châu đã sửa được đối chiếu lại với tệp đã lưu, không chỉ dựa vào lời xác nhận.

**Minh chứng tiêu biểu:** [chau.md](chau.md), các mục `chau-20261109-q7m2-04`, `chau-20261118-k4r8-21`, `chau-20261209-kit-r05-quantity-01`, `chau-20261209-customer-only-01` và `chau-20261211-r7k2-004`.

## Ngọc

**Công cụ được ghi nhận:** ChatGPT và Codex.

**AI được dùng ở đâu, để làm gì:** Rà yêu cầu, mã FR, tiền điều kiện, dữ liệu, Expected và ma trận chuyển trạng thái. Hỗ trợ các ca giỏ, voucher, phí giao, tranh tồn, SePay, đánh giá, Kit Builder, bảo mật và AI. Hỗ trợ đọc kết quả lệnh, soạn tài liệu và luyện giải thích phương pháp kiểm thử.

**Phần Ngọc kiểm tra hoặc điều chỉnh:** Ngọc tự soạn, áp dụng góp ý và gửi bản chỉnh lại để rà. Khi AI rút gọn cả các ca ngoài phạm vi, Ngọc yêu cầu khôi phục và chỉ sửa đúng cột FR. Ngọc tách ba trục trạng thái đơn, làm rõ sức chứa với số lượng, bổ sung giá trị biên và phép tính Expected. Trong bộ AI viết trước, kỳ vọng POST được sửa từ 200 thành 201 theo controller. Ngọc chạy test và cung cấp đầu ra để đối chiếu.

**Cách đối chiếu kết quả:** Nhật ký phân biệt thiết kế ca với thực thi. Kết quả `No test files found` hoặc các ca dừng ở 404 không được ghi thành Pass. Bảy ca đỏ khi route chưa có được ghi đúng là bước Red. Kết quả QA đã bàn giao và lịch sử retest xem tại [TEST-CASES.md](../testing/TEST-CASES.md), không suy trạng thái hiện tại từ ghi chú chuẩn bị ca ở lượt cũ.

**Minh chứng tiêu biểu:** [ngoc.md](ngoc.md), các mục `ngoc-20261118-b6f2-01`, `ngoc-20261119-7c2e-01`, `ngoc-20261205-6b2f-01`, `ngoc-20261207-8c4f-01` và `ngoc-20261208-fa55-02`.

## Kiệt

**Công cụ được ghi nhận:** ChatGPT và Codex.

**AI được dùng ở đâu, để làm gì:** Hỗ trợ dựng workspace API/web, Prisma service, cấu hình môi trường, kết nối Supabase, CI và tài liệu vận hành. Các đợt sau tập trung rewrite Vercel, cấu hình Render, proxy, SePay, Gemini, migration trước khởi động và kiểm tra hợp đồng API.

**Phần Kiệt kiểm tra hoặc điều chỉnh:** Kiệt trực tiếp sửa cấu hình, chạy lệnh và cung cấp ảnh hoặc log. Kiệt giữ các rewrite riêng khi điều chỉnh API proxy, đối chiếu thư mục build, chuyển hai biến `VITE_SUPABASE_*` khỏi cấu hình mẫu API sang web và dùng script Prisma của workspace khi `npx` chọn sai phiên bản. Kiệt tạo PR thử với schema lỗi và route ngoài hợp đồng để xác nhận CI báo lỗi đúng bước.

**Cách đối chiếu kết quả:** Nhật ký dẫn build, test, health, log Render và GitHub Actions. Lệnh migration được đặt trước start và nối bằng `&&` để chặn khởi động nếu migration lỗi. Các kết quả health, mã phiên bản và smoke test được đối chiếu theo môi trường. Kiểm tra tự động do Codex thực hiện được ghi riêng với thao tác của Kiệt.

**Minh chứng tiêu biểu:** [kiet.md](kiet.md), các mục `KIET-20261108-CI7F2A-001`, `PRJ-P4-DO-1`, `PRJ-P5-DO-1`, `KIET-20261212-P6DO3-001` và `KIET-20261212-P6DO3-002`.

## Nguồn và cách ghi nhận

* Nguồn: tám nhật ký cá nhân đã có trên repository, đối chiếu `main` tại `d613bd1`. Phần tổng hợp do Liêm (PM) yêu cầu, Codex hỗ trợ biên soạn từ nguồn đã có.
* Thao tác, phản hồi của thành viên được phân biệt với mã và kiểm tra do Codex thực hiện. Các trạng thái trong mục gốc được đọc theo bối cảnh từng lượt.
* Kết quả QA đã bàn giao: [TEST-CASES](../testing/TEST-CASES.md). Thông tin triển khai: [FINAL-WEBSITE-BASELINE](../FINAL-WEBSITE-BASELINE.md).
* Quy ước: [quy tắc nhật ký](ai-logging-rules.md) và [mẫu ghi log](TEMPLATE.md).
* Phần khởi tạo và các ghi chú tổng hợp cũ: [lịch sử AI Usage Log](AI_USAGE_LOG_HISTORY.md).

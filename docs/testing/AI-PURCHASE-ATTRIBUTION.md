# Theo dõi từ tư vấn AI đến mua hàng

## Phạm vi

PM Liêm giao bổ sung theo nhận xét bảo vệ: ngoài lưu câu hỏi và kết quả AI, cần đối chiếu khách có tiếp tục mua hàng hay không. Bổ sung ba mốc thêm giỏ thành công, tạo đơn và thanh toán đã xác nhận. Giữ nguyên giá, tồn kho, voucher, phí giao, quy tắc Kit Builder và điểm thưởng. PM Liêm đã duyệt bản localhost và đồng ý tạo PR. [Biên bản kiểm tra](evidence/ai-purchase-attribution/verification.json) ghi lại trạng thái tại thời điểm chạy thử, trước khi PM duyệt. Phạm vi bàn giao chưa bao gồm triển khai production.

## Luồng dữ liệu

| Bước | Dữ liệu và nguồn xác nhận |
|---|---|
| AI trả kết quả | Interceptor lưu AiInteraction SUCCESS, trả thêm aiInteractionId. Lỗi vẫn ghi FAILED và không được dùng làm nguồn mua. |
| Đưa bộ vào giỏ | Frontend gửi mã nguồn đã chấp nhận. Backend kiểm tra đúng tài khoản hoặc cookie Guest, lưu nguồn từng dòng và cartAddedAt trong transaction. |
| Đăng nhập sau khi hỏi | Pending kit trong sessionStorage giữ mã nguồn. Cookie Guest HttpOnly được backend đối chiếu sau khi đăng nhập. Chưa thêm giỏ thành công thì chưa ghi cartAddedAt. |
| Tạo đơn | Checkout sao chép nguồn từ dòng giỏ DB sang OrderItem trước khi xóa giỏ. Mua thủ công cùng SKU được giữ dòng riêng. |
| Thanh toán | Lịch sử AI đọc trạng thái đơn và mốc PAID từ log backend. Không có API cho trình duyệt tự đánh dấu đã mua/đã trả tiền. |

Một lượt AI có thể dẫn đến nhiều đơn và một đơn có thể có nhiều lượt AI. Mỗi đơn chỉ hiển thị một lần trong một lượt tư vấn. Đơn hủy/hết hạn và thanh toán đến muộn vẫn hiển thị trạng thái thực, không biến việc tạo đơn thành thanh toán thành công. Đơn tổng 0đ dùng trạng thái và log xác nhận sẵn có, không phát sinh cơ chế trả tiền mới.

Nguồn được hiểu là bộ có hỗ trợ bởi phản hồi AI gần nhất đã chấp nhận. Chỉnh món, số lượng và bổ sung trường bằng nút giữ nguồn. Làm mới xóa nguồn. Không tự gán AI cho dữ liệu cũ, giao dịch mua riêng hoặc các câu hỏi không được dùng.

## Tệp liên quan

| Thành phần | Tệp |
|---|---|
| Quan hệ, khóa nguồn, mốc đầu tiên | apps/api/prisma/schema.prisma và migrations/20261222010000_ai_purchase_attribution/migration.sql |
| Trả mã lượt tư vấn | apps/api/src/customer-activity/ai-history.interceptor.ts |
| Kiểm tra và lưu nguồn giỏ | apps/api/src/cart/cart.dto.ts, cart.controller.ts, cart.service.ts |
| Sao chép nguồn đơn | apps/api/src/orders/checkout.service.ts |
| Truy vấn quyền và các mốc | apps/api/src/customer-activity/ai-purchase-history.ts cùng hai controller lịch sử |
| Giữ nguồn và tiếp tục sau đăng nhập | apps/web/src/components/KitAiPrompt.tsx, pages/KitBuilderPage.tsx, lib/kit-ai-state.ts |
| Hiển thị kết quả | apps/web/src/components/CustomerActivity.tsx |

## An toàn dữ liệu và tương thích

- Không lưu khóa Gemini, JWT hoặc khóa webhook vào bảng/ảnh minh chứng.
- Guest không có API đọc lịch sử công khai. Không nhận mã phiên Guest trong body/query. Tài khoản không thể gắn lượt tư vấn của tài khoản khác.
- Nguồn không hợp lệ bị trả HTTP 400 trước khi ghi giỏ. Toàn bộ thêm giỏ và mốc nguồn nằm trong transaction, lỗi rollback cùng nhau.
- CartItem.aiSourceKey có mặc định chuỗi rỗng và CHECK bằng COALESCE(aiInteractionId,''). Dòng thủ công cũ giữ mặc định, nguồn được phân biệt trong unique mới. Không thêm bảng công khai hoặc thay RLS.
- OrderItem chỉ lưu quan hệ nguồn, không nhận bản chụp thanh toán từ frontend. Lịch sử chỉ trả mã và trạng thái đơn, không kéo thêm thông tin giao hàng.
- Triển khai migration và backend trước frontend gửi trường mới. Không reset/seed lại database đang sử dụng. Việc chuyển index unique phải được triển khai khi không chạy đồng thời backend cũ sử dụng upsert theo khóa composite cũ. Mã cart hiện tại dùng find/create/update và đã được kiểm tra hồi quy.

## Kết quả đã kiểm tra

| Nhóm | Kết quả |
|---|---|
| API toàn bộ | 705/705 qua, gồm 13 ca bổ sung |
| UI desktop 1366/mobile 390 | 56/56 qua, gồm 10 ca bổ sung và 46 ca hồi quy Kit AI, lịch sử/điểm, trang chủ/menu |
| Frontend unit | 35/35 qua |
| ESLint hai app, build API/Web | Qua |
| PostgreSQL local + Gemini thật | Hai lượt Guest/đăng nhập thành công, nguồn qua giỏ/đơn và lịch sử có thể đối chiếu |
| Quyền và giao dịch lỗi | Nguồn của tài khoản khác bị chặn. Hết tồn không tạo mốc. Ràng buộc nguồn DB từ chối dữ liệu không nhất quán. |
| Thanh toán giả lập tại local | Khóa sai bị 401, số tiền sai không ghi PAID, đúng tiền/khóa mới PAID, webhook lặp không ghi trùng. Đơn hủy giữ UNPAID. |
| Giao diện với DB thật | Đã xem lịch sử Admin trên desktop 1440/mobile 390, đủ mốc và không tràn ngang |

Minh chứng: [PostgreSQL/Gemini](evidence/ai-purchase-attribution/postgres-local.json), [ảnh desktop](evidence/ai-purchase-attribution/admin-real-1440.png), [ảnh mobile](evidence/ai-purchase-attribution/admin-real-390.png). Ca tự động Playwright dùng API giả lập, không trình bày thành Gemini hoặc SePay thật. Payload SePay được gửi tới API local bằng khóa thử riêng, không phải giao dịch từ mạng SePay và không chuyển tiền.

Database demo là PostgreSQL 17 riêng tại 127.0.0.1:55432/dayora_ai_local, có seed 26 sản phẩm/30 SKU. Công cụ PostgreSQL cục bộ được chuẩn bị riêng trong thư mục bỏ qua Git bằng [embedded-postgres Windows](https://www.npmjs.com/package/@embedded-postgres/windows-x64), bản 17.12.0-beta.19, mã gói MIT. Không thêm dependency ứng dụng hoặc sửa package-lock. Database Supabase và website production không bị thay đổi.

## PM kiểm tra localhost

1. Mở http://localhost:5173/tao-bo, hỏi “3 người đi picnic, ngân sách 700k”.
2. Nhấn Đưa bộ vào giỏ. Nếu đang Guest, đăng nhập bằng tài khoản demo local để tiếp tục. Xác nhận giỏ có bộ đã chọn.
3. Mở tab Admin ở phiên trình duyệt khác hoặc đăng xuất rồi vào Admin > Lịch sử AI. Lượt tư vấn phải có mốc thêm giỏ và chưa có đơn trước bước checkout.
4. Tạo đơn từ giỏ. Tải lại lịch sử Admin để thấy mã đơn và Chưa thanh toán.
5. Giả lập webhook thanh toán bằng script chỉ cho phép local bên dưới. Tải lại lịch sử để thấy Đã thanh toán và thời gian.
6. Thử Làm mới rồi tạo bộ thủ công để xác nhận không gán nguồn AI cũ. Có thể hủy một đơn chưa trả để xem trạng thái Đơn đã hủy.

Tại thư mục repo, mô phỏng thanh toán cho một đơn mới của database local:

    node scripts/demo-ai-payment-local.cjs --order <ORDER_ID>

ORDER_ID là UUID cuối URL /don-hang/..., khác mã code hiển thị. Script đọc cấu hình demo cục bộ không đưa vào Git và chặn database ngoài localhost. Không có nút bỏ qua xác thực/thanh toán trên website.

Tài khoản demo được bàn giao riêng qua chat, không ghi mật khẩu trong repo. Dữ liệu minh họa PAID và CANCELLED được giữ ở database local để PM đối chiếu. Kết quả QA cũ không bị sửa hoặc gán lại cho đợt kiểm tra này.

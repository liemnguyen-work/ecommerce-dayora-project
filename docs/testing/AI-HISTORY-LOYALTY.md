# Lịch sử AI và khách hàng thân thiết

## Phạm vi đã thống nhất

| Nội dung | Quy tắc |
|---|---|
| Lưu AI | Câu khách nhập, kết quả đã kiểm tra, thời gian, trạng thái. User gắn tài khoản đã xác thực, Guest gắn phiên ngẫu nhiên HttpOnly. |
| Đọc lịch sử | Khách chỉ đọc của mình. Admin đọc User và Guest. Không có API đọc lịch sử Guest ẩn danh. |
| Tích điểm | floor((subtotal - discount - pointsDiscount) / 100000), chỉ đơn tạo bằng backend mới, PAID và chuyển DELIVERED. Không tính phí giao. |
| Đổi điểm | 1 điểm = 1.000đ. Không vượt số dư hoặc tiền hàng sau voucher. Mặc định không dùng điểm. |
| Trừ/hoàn | Trừ cùng giao dịch tạo đơn. Hủy/hết hạn hoàn một lần cùng giao dịch trạng thái/tồn/voucher. |
| Phí giao | Giữ cách tính và ngưỡng miễn phí trước đổi điểm như luồng hiện có. Điểm chỉ trừ tiền hàng. |
| Chống lặp | Unique(orderId, kind), cập nhật số dư có điều kiện, ràng buộc số dư không âm. |
| Đơn 0đ | Đổi hết tiền hàng và phí giao bằng 0: PAID/CONFIRMED ngay trong giao dịch, trừ tồn đúng, không tạo yêu cầu SePay 0đ. |
| Tiền đến muộn | Đơn đã hoàn điểm giữ hủy và ghi PAID/REFUND_REQUIRED để hoàn tiền thủ công, không tự phục hồi ưu đãi đã hoàn. Đơn không dùng điểm giữ chính sách cũ. |

## Bổ sung theo dõi mua hàng từ AI

Lịch sử AI được nối thêm với giỏ và đơn theo [AI-PURCHASE-ATTRIBUTION](AI-PURCHASE-ATTRIBUTION.md). Mốc thêm giỏ chỉ được ghi khi giao dịch thêm hàng thành công. Trạng thái thanh toán được lấy từ đơn/backend, không nhận cờ đã mua từ trình duyệt. Quy tắc và mã xử lý điểm thưởng giữ nguyên.

## Tệp và dữ liệu

| Thành phần | Tệp |
|---|---|
| Schema | apps/api/prisma/schema.prisma: User.loyaltyPoints, AiInteraction, LoyaltyEntry và các trường điểm trên Order |
| Migration | apps/api/prisma/migrations/20261217083000_ai_history_loyalty/migration.sql |
| Ghi AI | apps/api/src/customer-activity/ai-history.interceptor.ts |
| Đọc cá nhân/quản trị | customer-activity.controller.ts, admin-ai-history.controller.ts cùng thư mục |
| Quy tắc điểm | apps/api/src/loyalty/loyalty.ts |
| Tạo/hủy/hết hạn | orders/orders.service.ts, orders/checkout.service.ts |
| Giao đơn | admin-orders/admin-orders.service.ts |
| Thanh toán muộn | payments/sepay-webhook.service.ts |
| Giao diện | CustomerActivity.tsx/CSS, AccountPage.tsx, AdminPage.tsx, CheckoutPage.tsx, OrderPage.tsx và lib/cart.ts |

Hai bảng AiInteraction/LoyaltyEntry bật Row Level Security qua migration 20261217084500_activity_rls, không có policy truy cập trực tiếp cho Supabase anon/authenticated. Backend kết nối bằng vai trò máy chủ và kiểm tra quyền ở API.

Không lưu khóa Gemini, token hoặc header vào bảng AI. Câu hỏi và phản hồi được React hiển thị bằng văn bản, không chèn HTML. Không sửa hoặc thay kết quả kiểm thử QA trước đó bằng kết quả của đợt này.

## Áp dụng và chạy

1. Tại apps/api, đặt DATABASE_URL, DIRECT_URL, JWT_SECRET và GEMINI_API_KEY trong .env riêng. Giữ .env ngoài Git.
2. Dừng API trước khi sinh Prisma Client trên Windows để tránh khóa query_engine DLL.
3. Chạy npm run prisma:generate -w api và npx prisma migrate deploy tại apps/api. Migration chỉ thêm bảng/cột và ràng buộc, không reset hoặc seed dữ liệu.
4. Chạy API localhost:3000 và frontend localhost:5173 theo hướng dẫn README. Nếu thêm hoặc đổi khóa .env, khởi động lại API.
5. Triển khai backend hỗ trợ điểm trước frontend gửi pointsToUse. Đơn tạo bằng backend cũ tiếp tục mặc định loyaltyEligible=false, không tự tích bù.

## Kịch bản trình diễn

1. Vào /tao-bo khi chưa đăng nhập, nhập “3 người đi picnic, ngân sách 600k”. Sau phản hồi, Admin vào /admin?muc=lich-su-ai để thấy lượt Guest.
2. Đăng nhập khách, hỏi “4 người đi biển, ngân sách 800k”. Vào /tai-khoan?tab=hoi-thoai-ai để xem câu hỏi và mở Kết quả AI.
3. Vào /tai-khoan?tab=diem-thuong. Tài khoản chưa có đơn mới đủ điều kiện hiển thị 0 điểm, không tự cộng từ lịch sử đơn cũ.
4. Tạo đơn mới, thanh toán theo luồng SePay thử nghiệm đã cấu hình. Admin lần lượt chuyển PREPARING, SHIPPING, DELIVERED. Tiền hàng thực trả 300.000đ được 3 điểm. Tải lại Tài khoản để thấy số dư và bút toán.
5. Đặt đơn tiếp theo và nhập 2 điểm ở checkout. Tổng giảm 2.000đ, phí giao giữ nguyên. Đơn lưu pointsUsed=2, pointsDiscount=2000 và sổ điểm có REDEEM=-2.
6. Hủy đơn chưa trả tiền: số dư tăng lại 2, sổ có REFUND=2. Gửi lặp thao tác không hoàn thêm.

Nếu môi trường local chưa cấu hình SePay, không ghi rằng đã kiểm thử thanh toán thật. Kiểm tra nghiệp vụ PostgreSQL có thể chạy bằng script hoàn tác bên dưới, tách biệt với giao dịch SePay.

## Kết quả kiểm tra đã thực hiện

- API: 692/692 ca qua ở 70 tệp, gồm 22 ca mới kiểm tra lịch sử/quyền, quy đổi, chống lặp, tranh số dư, nối checkout, giao đơn, tổng 0đ và thanh toán muộn.
- Frontend unit: 35/35 ca qua.
- Giao diện React thật với API giả lập: 10/10 ca qua trên desktop 1366px và mobile 390px. Bao gồm số dư/lịch sử, đổi điểm checkout, retry lỗi, lịch sử Guest cho Admin, hiển thị thẻ script như văn bản và không tràn ngang.
- ESLint hai ứng dụng qua. Hợp đồng schema/route kiểm tra strict: 0 lỗi, 0 ghi chú.
- Migration đã áp dụng thành công trên PostgreSQL được cấu hình ở bản demo.
- Gemini thật ở API local: 3 người picnic/600k và tài khoản khách 4 người đi biển/800k trả đúng số người, ngân sách. DB có bản ghi SUCCESS và phản hồi tương ứng. Lượt tài khoản xuất hiện qua API lịch sử riêng.
- PostgreSQL thật: tích 3, đổi 2, hoàn 2, gọi lặp không tăng số lần ghi, tổng sổ khớp số dư 3. Toàn bộ dữ liệu kiểm tra điểm đã rollback và xác nhận không còn user/đơn thử.
- Lần kiểm tra giao diện đầu phát hiện tràn nội dung lịch sử trên mobile, đã sửa min-width/overflow-wrap và chạy lại cả 10 ca thành công. Một lần gọi API cũ trả 500 trước khi khởi động lại tiến trình chính, tiến trình cập nhật đã được xác nhận gọi Gemini thành công.

Kiểm tra PostgreSQL có hoàn tác, sau khi đã build API:

```text
node scripts/check-loyalty-postgres.cjs --run
```

Script chỉ tạo dữ liệu kiểm tra trong một transaction rồi cố ý rollback, không cộng điểm cho tài khoản thật hoặc sửa đơn cũ. Các ca Playwright dùng API giả lập riêng, không được trình bày thành kiểm thử Gemini thật. Đây là kiểm tra của Codex cho phần bổ sung được giao, không gán cho thành viên QA.

Bảo vệ số dư tài khoản: migration `20261217085000_loyalty_account_rls` bật RLS và thu hồi quyền truy cập trực tiếp bảng User từ anon/authenticated. Backend dùng kết nối máy chủ. Luồng Supabase Auth/OAuth tiếp tục đi qua dịch vụ Auth riêng và API của ứng dụng, không truy cập public.User từ trình duyệt.

## Kiểm tra sau bảo vệ số dư

PM Liêm đã chấp thuận riêng thay đổi quyền bảng User. Migration bảo vệ đã áp dụng thành công. Xác minh: RLS bật ở User/AiInteraction/LoyaltyEntry, anon/authenticated không có quyền cập nhật trực tiếp User và không đọc được lịch sử AI/sổ điểm. Đăng nhập khách và Admin sau thay đổi đều thành công, API điểm và lịch sử Admin trả HTTP 200. Guest đọc điểm trả 401. Chưa thử luồng đăng nhập OAuth thật tại local vì môi trường demo không có cấu hình OAuth, các tệp và endpoint Supabase Auth không bị thay đổi.

Bản dựng NestJS và React/Vite đã thành công. Kết quả có cấu trúc: [verification.json](evidence/ai-history-loyalty/verification.json). Mã chức năng đã được commit và push tại b7a9821, PR [#1022](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1022). Chưa tự merge hoặc xác nhận mã đã triển khai production.

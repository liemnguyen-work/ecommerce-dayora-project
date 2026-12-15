---
tags: [phase, routes, ownership]
---
# Route hiện hành và phân công sửa file

Cập nhật 11/12/2026 cho PRJ-P6-PM-2.4, đối chiếu [708addd](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/708addd1f72d34354534980b7b0024698825071a). Đây là hướng dẫn dùng code và ranh giới sửa; không phải kết quả nghiệm thu của môi trường triển khai.

## API dùng trong hướng dẫn phase

API dưới đây viết tương đối với tiền tố `/api` do [main.ts](../apps/api/src/main.ts) khai báo. Khi gọi từ ngoài, ghép đúng URL API của môi trường QA/Production, không ghép vào URL web nếu chưa có proxy tương ứng.

| Việc | Method và route | Nguồn trong repo |
|---|---|---|
| Kiểm voucher, tính phí và tổng, đối chiếu thay đổi | `POST /orders/preview`; gửi voucherCode/địa chỉ theo DTO | [OrdersController](../apps/api/src/orders/orders.controller.ts), [OrdersService](../apps/api/src/orders/orders.service.ts), [DTO](../apps/api/src/orders/orders.dto.ts) |
| Tạo đơn, server tính và kiểm lại | `POST /orders` | [CheckoutService](../apps/api/src/orders/checkout.service.ts) |
| Đọc trạng thái đơn thuộc tài khoản | `GET /orders/:id` | [OrdersController](../apps/api/src/orders/orders.controller.ts) |
| Xóa toàn bộ giỏ | `DELETE /cart` | [CartController](../apps/api/src/cart/cart.controller.ts) |
| Tạo/điều chỉnh bộ | `POST /kits/build`, `POST /kits/adjust` | [KitController](../apps/api/src/kit/kit.controller.ts) |
| Danh sách lựa chọn cho bộ | `GET /kits/options` | [KitController](../apps/api/src/kit/kit.controller.ts) |
| AI đọc mô tả/hội thoại | `POST /kits/ai-parse`, `POST /kits/ai-chat` | [KitController](../apps/api/src/kit/kit.controller.ts) |
| Đăng nhập bằng token Supabase | `POST /auth/oauth` | [AuthController](../apps/api/src/auth/auth.controller.ts) |
| Chủ đơn lấy QR SePay | `POST /payments/sepay/:orderId` | [SepayQrController](../apps/api/src/payments/sepay-qr.controller.ts) |
| SePay gửi giao dịch | `POST /payments/sepay/webhook` | [SepayWebhookController](../apps/api/src/payments/sepay-webhook.controller.ts) |

Voucher/phí giao được xử lý trong preview và kiểm lại khi tạo đơn. Khách không gửi giá/phí tự tính làm căn cứ thanh toán. Web hiển thị QR, hỏi lại trạng thái đơn; chỉ webhook đã xác thực mới ghi nghiệp vụ thanh toán. HTTP 200 của webhook không tự chứng minh đơn đã PAID.

## Route web và đường dẫn tài liệu

- Callback OAuth: `/dang-nhap/callback`; trang chính sách của router: `/chinh-sach-bao-mat`. Nguồn: [App.tsx](../apps/web/src/App.tsx) và [LoginPage.tsx](../apps/web/src/pages/LoginPage.tsx). Hai đường dẫn này được dùng trong ROADMAP.
- Các trang tĩnh [privacy-policy](../apps/web/public/privacy-policy/index.html) và [data-deletion](../apps/web/public/data-deletion/index.html) là các URL chính sách riêng còn trong public; không nhầm chúng với callback OAuth hoặc route SPA ở trên.
- Kết quả thanh toán: `/thanh-toan/ket-qua`, đọc đơn qua API; quản trị ở `/admin` với [AdminPage.tsx](../apps/web/src/pages/AdminPage.tsx).
- Ca kiểm thử chung: [docs/testing/TEST-CASES.md](../docs/testing/TEST-CASES.md). Guide QA ở mọi phase bổ sung vào file đang có, không tạo bản thứ hai.

## Phân công P2

Bám công việc trong [P2-OVERVIEW](P2-cart-checkout/P2-OVERVIEW.md), sửa lại danh sách file trước đây bị đảo giữa hai vai backend. Mục chỉ đọc/review không cấp quyền sửa cùng file.

| Người giữ đầu mối | Phần sửa theo task | Phần phối hợp/chỉ đọc |
|---|---|---|
| FD1 Thành | CartPage, CheckoutPage, lib/cart.ts, cart.css | API của backend; admin.css/index.css không cùng sửa |
| FD2 Phúc | AdminPage.tsx phần voucher/khuyến mãi, admin.css | API admin do BD2 giữ |
| PD Đạt | DESIGN-SYSTEM.md, màu/token index.css | Review UI; góp ý cho FD1/FD2 sửa CSS riêng |
| BD1 Hoàn | cart/, orders.service.ts, orders.controller.ts, orders.dto.ts, pricing/ | Đọc checkout.service.ts và API admin của BD2 |
| BD2 Châu | checkout.service.ts/test tương ứng, admin-vouchers/, admin-promotions.*, prisma/ | Gửi yêu cầu thay đổi DTO/preview cho BD1 |
| DO Kiệt | Cấu hình/chạy quy trình đã được duyệt, README phần dữ liệu mẫu | Seed do BD2 giữ; không cùng sửa hoặc tự áp DB chung |
| QA Ngọc | TEST-CASES.md trong docs/testing | Đọc test/source để nghiệm thu; không nhận quyền sửa module chỉ vì chạy test |

## Phân công P6

Bám task được giao trong ROADMAP và [P6-OVERVIEW](P6-testing-innovation/P6-OVERVIEW.md); không giao toàn bộ src cho cả hai vai.

| Người giữ đầu mối | Phần sửa theo task | Phần phối hợp/chỉ đọc |
|---|---|---|
| FD1 Thành | KitBuilder/Catalog/Home, giỏ/checkout, components/home và catalog, KitAiPrompt, SiteHeader, App router, lib/api-cart-catalog, cart.css | Auth/Login/Privacy/Admin và admin.css do FD2; màu/token chung do PD |
| FD2 Phúc | AdminPage.tsx, admin.css; LoginPage.tsx, PrivacyPage.tsx, lib/auth.tsx | Đề nghị FD1 tích hợp thay đổi App/router/header |
| PD Đạt | DESIGN-SYSTEM.md, màu/token index.css | Review CSS của FD1/FD2, không cùng sửa file |
| BD1 Hoàn | auth/cart/orders/pricing/payments/reviews; Kit AI, engine, DTO/controller/module và test tương ứng | KitService/admin/catalog/schema/seed do BD2 |
| BD2 Châu | Các admin module, catalog, admin-promotions.*, KitService tích hợp, prisma/ | Không sửa engine/AI/DTO/controller Kit của BD1 khi chưa phối hợp |
| QA Ngọc | Ca kiểm thử và báo lỗi; chạy đúng SHA/môi trường | Code của hai backend/frontend chỉ đọc khi nghiệm thu |
| DO Kiệt | SETUP.md, RUNBOOK.md; cấu hình và triển khai theo task | Nhận khóa qua kho riêng, không cùng sửa seed hoặc tự đổi dữ liệu chung |

Mục 2 của guide từng vai chỉ rõ đường dẫn. Nếu bug nằm ngoài phần sở hữu, gửi phát hiện/patch đề xuất để người giữ file tích hợp, hoặc thống nhất bàn giao một người sửa trước. Những tệp dùng chung như App/router, DTO và KitService cần kiểm tra tích hợp sau khi đổi; không tự sửa đồng thời rồi ghi đè nhau.

FR18 checklist/email vẫn là phương án có điều kiện theo D11, không tự giao file/module chưa tồn tại như đầu ra bắt buộc. Hướng dẫn hiện hành ưu tiên các task AI/OAuth/Kit đã có trong ROADMAP; không suy ra task đã xong từ phân công.

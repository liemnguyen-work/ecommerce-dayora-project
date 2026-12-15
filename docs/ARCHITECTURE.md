---
tags: [architecture]
---
# Kiến trúc hệ thống DAYORA

> Phần mở rộng Kit AI về ngữ cảnh, hỏi bổ sung và tóm tắt đang được bàn giao riêng tại [PR #1013](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1013). Các mô tả/lệnh riêng cho phần này áp dụng khi dùng nhánh đó hoặc sau khi tích hợp. PR tài liệu không đưa mã tính năng vào main và không xác nhận website đã triển khai tính năng mới.


Tài liệu đối chiếu mã nguồn của nhánh đang xem, cập nhật ngày 16/12/2026. Cấu hình đang chạy trên mỗi môi trường được đối chiếu qua SHA tại `/api/health` theo [RUNBOOK](RUNBOOK.md). Các sơ đồ dưới đây mô tả tổ chức và xử lý trong mã nguồn, không thay cho biên bản kiểm thử môi trường triển khai.

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
    B["Trình duyệt<br/>React, TypeScript, React Router"] --> V["Vercel<br/>Frontend và proxy /api"]
    V --> A["Render<br/>NestJS REST API"]
    A --> D[("Supabase<br/>PostgreSQL")]
    A --> O["Supabase Auth<br/>Xác minh OAuth"]
    A --> G["Gemini API<br/>Phân tích nhu cầu"]
    S["SePay Test mode"] -->|"Webhook"| A
    A -->|"QR và trạng thái đơn"| V
```

| Lớp | Trách nhiệm | Nguồn |
| --- | --- | --- |
| Giao diện | Hiển thị dữ liệu, biểu mẫu, điều hướng, trạng thái tải/lỗi và tương tác khách hàng/quản trị | [App.tsx](../apps/web/src/App.tsx), [pages](../apps/web/src/pages), [components](../apps/web/src/components) |
| Kết nối API | Chọn API base, gửi cookie và xử lý phản hồi HTTP | [api.ts](../apps/web/src/lib/api.ts) |
| Điều khiển API | Nhận request, kiểm tra DTO, phiên đăng nhập và quyền | Các controller trong [apps/api/src](../apps/api/src) |
| Nghiệp vụ | Tính giá, tồn, voucher, Kit Builder, đơn, webhook và cập nhật quản trị | Các service, [pricing](../apps/api/src/pricing), [kit](../apps/api/src/kit) |
| Dữ liệu | Prisma Client, transaction và ràng buộc quan hệ PostgreSQL | [PrismaService](../apps/api/src/prisma/prisma.service.ts), [schema](../apps/api/prisma/schema.prisma) |

Mọi route API có tiền tố `/api`. Khi chạy local, Vite thường dùng cổng `5173` và API dùng cổng `3000`. Trên Vercel, `/api` được chuyển tiếp tới Render theo [vercel.json](../vercel.json).

## 2. Thành phần mã nguồn

| Khu vực | Thành phần chính |
| --- | --- |
| `apps/web/src/pages` | Trang chủ, catalog, chi tiết, tài khoản, giỏ, checkout, đơn, Kit Builder và Admin |
| `apps/web/src/components` | Header/footer, thành phần sản phẩm, biểu mẫu và trình chỉnh sửa quản trị, trợ lý AI |
| `apps/web/src/lib` | API, xác thực, giỏ và trạng thái nhu cầu Kit AI |
| `apps/api/src/auth`, `me` | Xác thực, OAuth, guard, hồ sơ và dữ liệu cá nhân |
| `catalog`, `cart`, `pricing`, `promotions` | Tra cứu, giỏ, giá, voucher, phí giao và nội dung khuyến mãi |
| `orders`, `payments`, `reviews` | Preview, checkout, giữ hàng, thanh toán, đơn và đánh giá |
| `kit`, `admin-rulesets` | Tính bộ, phân tích AI và quản lý phiên bản quy tắc |
| `admin-catalog`, `admin-users`, `admin-vouchers`, `admin-orders`, `admin-dashboard` | Nghiệp vụ quản trị |
| `common` | Cấu hình bảo mật, giới hạn yêu cầu và xử lý lỗi |
| `apps/api/prisma` | Schema, migration và seed |

## 3. Dữ liệu và trạng thái

### 3.1. Quan hệ dữ liệu chính

```mermaid
erDiagram
    User ||--o| Cart : owns
    Cart ||--o{ CartItem : contains
    Sku ||--o{ CartItem : selected
    Category ||--o{ Product : groups
    Product ||--o{ Sku : variants
    User ||--o{ Order : places
    Order ||--o{ OrderItem : contains
    Sku ||--o{ OrderItem : references
    Order ||--o{ Payment : records
    Order ||--o{ OrderStatusLog : tracks
    Voucher ||--o{ VoucherUsage : used
    User ||--o{ VoucherUsage : uses
    Order ||--o| VoucherUsage : applies
    User ||--o{ Review : writes
    Product ||--o{ Review : receives
    Order ||--o{ Review : qualifies
    User ||--o{ ViewedProduct : views
    Product ||--o{ ViewedProduct : viewed
    RuleSet ||--o{ RuleChangeLog : tracks
    ShippingRate {
        string zone UK
        int fee
    }
    Promotion {
        string id PK
        string title
    }
    PaymentWebhookEvent {
        string id PK
        string provider
        string txnNo
        string result
    }
```

Nguồn: [Prisma schema](../apps/api/prisma/schema.prisma). Sơ đồ lược bớt thuộc tính để trình bày quan hệ. `ShippingRate`, `Promotion` và `PaymentWebhookEvent` không có quan hệ khóa ngoại với các thực thể còn lại trong schema hiện tại. `RuleSet.createdById`, `RuleChangeLog.actorId` và `OrderStatusLog.actorId` là giá trị định danh, không được vẽ thành quan hệ Prisma tới User.

Các ràng buộc quan trọng gồm một giỏ trên mỗi User, duy nhất dòng giỏ theo `(cartId, skuId, kitGroupId)`, duy nhất giao dịch theo `(provider, txnNo)` và duy nhất đánh giá theo `(userId, productId, orderId)`. `OrderItem` giữ snapshot tên, mã SKU, màu, đơn giá và số lượng lúc mua. Các dòng Kit có trường `ruleSetVersion` và `kitSnapshot`, không có khóa ngoại bắt buộc tới RuleSet.

### 3.2. Tách trạng thái đơn, tiền và giao hàng

| Trường | Giá trị trong schema | Nguồn cập nhật chính |
| --- | --- | --- |
| `Order.status` | `PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`, `COMPLETED` | Checkout, webhook, xử lý hết hạn và quản trị |
| `Order.paymentStatus` | `UNPAID`, `PAID`, `FAILED`, `EXPIRED` | Luồng thanh toán và xử lý hết hạn |
| `Order.shippingStatus` | `NOT_SHIPPED`, `PREPARING`, `SHIPPING`, `DELIVERED`, `RETURNED` | API quản trị đơn |
| `RuleSet.status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` | API quản trị quy tắc |

API quản trị đơn hiện nhận cập nhật `status` hoặc `shippingStatus`, không phải API đánh dấu trực tiếp `paymentStatus = PAID`. Khi giao hàng chuyển sang `DELIVERED`, service đồng thời đặt đơn thành `COMPLETED` và ghi nhật ký.

## 4. Các luồng xử lý chính

### 4.1. Đăng ký, đăng nhập và OAuth

Đăng ký kiểm tra dữ liệu và lưu mật khẩu băm bằng scrypt với salt riêng. Đăng nhập kiểm tra tài khoản và mật khẩu rồi đặt cookie `access_token`. `JwtAuthGuard` đọc cookie, xác thực token và tải tài khoản trước khi cho phép truy cập dữ liệu riêng.

Với OAuth, frontend thực hiện luồng provider qua Supabase Auth. Callback frontend gửi access token tới `POST /api/auth/oauth`. Backend xác minh token với Supabase, đối chiếu danh tính và tạo phiên DAYORA. Xem [AuthService](../apps/api/src/auth/auth.service.ts), [AuthController](../apps/api/src/auth/auth.controller.ts), [auth.guard.ts](../apps/api/src/auth/auth.guard.ts).

### 4.2. Tra cứu sản phẩm

Frontend gửi bộ lọc tới `GET /api/products`. [CatalogQueryPipe](../apps/api/src/catalog/catalog-query.pipe.ts) kiểm tra truy vấn, [CatalogService](../apps/api/src/catalog/catalog.service.ts) lấy sản phẩm/SKU và tính các giá trị công khai. `GET /api/products/:slug` trả chi tiết cho trang sản phẩm. Sắp xếp bán chạy sử dụng dữ liệu đơn theo xử lý trong service, không lấy thứ tự tùy ý từ trình duyệt.

### 4.3. Giỏ hàng và giữ lựa chọn qua đăng nhập

Các API giỏ yêu cầu đăng nhập. Backend xác định giỏ từ User của phiên, kiểm tra quyền sở hữu dòng giỏ, số lượng cộng dồn và tồn khả dụng `stock - reserved`. Thêm bộ sử dụng API bulk và thông tin Kit đi kèm. Với Guest, frontend lưu lựa chọn tạm trong `sessionStorage`, chuyển tới đăng nhập rồi gửi lại để backend kiểm tra trước khi thêm.

Nguồn: [CartController](../apps/api/src/cart/cart.controller.ts), [CartService](../apps/api/src/cart/cart.service.ts), [KitBuilderPage](../apps/web/src/pages/KitBuilderPage.tsx), [ProductPage](../apps/web/src/pages/ProductPage.tsx).

### 4.4. Preview, checkout và giữ hàng

```mermaid
sequenceDiagram
    participant W as Frontend
    participant A as Orders API
    participant P as Pricing
    participant D as PostgreSQL
    W->>A: POST /api/orders/preview
    A->>D: Đọc giỏ, SKU, voucher và phí giao
    A->>P: Tính lại chi phí và điều kiện
    A-->>W: Preview và cảnh báo
    W->>A: POST /api/orders với dữ liệu đã xác nhận
    A->>A: So sánh giá, tổng và dữ liệu Kit
    A->>D: Transaction giữ tồn, tạo đơn và snapshot
    A->>D: Ghi lượt voucher, nhật ký, bỏ dòng giỏ đã chốt
    A-->>W: Đơn PENDING_PAYMENT
```

Khi tạo đơn, backend tính lại dữ liệu và có thể trả `409 CONFIRM_REQUIRED`, `OUT_OF_STOCK`, `RULESET_CHANGED` hoặc `KIT_SNAPSHOT_REQUIRED` theo tình huống. Giữ tồn sử dụng cập nhật có điều kiện `stock - reserved >= quantity` trong transaction. Hạn giữ hàng hiện tại là **15 phút**.

Tiến trình hết hạn trong CheckoutService chạy định kỳ, chuyển đơn chờ chưa thanh toán quá hạn sang `CANCELLED/EXPIRED`, giải phóng tồn đã giữ, lượt voucher và ghi log. Khách tự hủy được đơn của mình khi còn `PENDING_PAYMENT/UNPAID`. Nguồn: [OrdersService](../apps/api/src/orders/orders.service.ts), [CheckoutService](../apps/api/src/orders/checkout.service.ts).

### 4.5. Thanh toán và đối soát SePay

```mermaid
sequenceDiagram
    participant W as Frontend
    participant A as API
    participant S as SePay Test mode
    participant D as PostgreSQL
    W->>A: POST /api/payments/sepay/:orderId
    A-->>W: QR, số tiền, mã đơn và hạn thanh toán
    S->>A: POST /api/payments/sepay/webhook
    A->>A: Xác thực Apikey, tài khoản và giao dịch
    A->>D: Transaction, ghi sự kiện và khóa đơn
    alt Giao dịch đủ điều kiện xác nhận
        A->>D: Cập nhật tiền, đơn, tồn và nhật ký
    else Chưa khớp đơn hoặc cần đối soát
        A->>D: Lưu kết quả xử lý tương ứng
    end
    A-->>S: Kết quả xử lý webhook
    W->>A: GET /api/orders/:id
    A-->>W: Trạng thái đơn và thanh toán
```

Webhook kiểm tra khóa bằng `timingSafeEqual`, chiều tiền vào, tài khoản, mã đơn và số tiền. Sự kiện xác thực hợp lệ được lưu trong `PaymentWebhookEvent`, gồm kết quả như `UNMATCHED`, `RECONCILE`, `CONFIRMED` hoặc `REFUND_REQUIRED`. Khóa duy nhất theo nhà cung cấp và mã giao dịch chống ghi nhận lặp.

Thanh toán muộn được xử lý riêng: đơn hết hạn chỉ được tiếp tục xác nhận khi còn đủ điều kiện tồn và lượt voucher. Nếu không thể thực hiện đơn hoặc khách đã tự hủy, hệ thống ghi nhận tiền cùng yêu cầu hoàn thủ công, không tự phục hồi đơn để giao. Trình duyệt không có quyền tự đánh dấu đã thanh toán.

Nguồn: [SepayQrService](../apps/api/src/payments/sepay-qr.service.ts), [SepayWebhookService](../apps/api/src/payments/sepay-webhook.service.ts). Quyết định nghiệp vụ liên quan xem [DECISIONS](DECISIONS.md), cấu hình xem [RUNBOOK](RUNBOOK.md).

### 4.6. Kit Builder, AI và quy tắc

Frontend gửi tình huống, số người, ngân sách và đồ có sẵn tới `/api/kits/build` hoặc `/adjust`. Service lấy RuleSet `PUBLISHED` mới nhất và SKU đang bán, sau đó engine tính nhu cầu, phần còn thiếu, sản phẩm và chi phí. `/options` cung cấp lựa chọn thay thế.

`/api/kits/ai-parse` nhận mô tả và ngữ cảnh tùy chọn. Gemini đề xuất thay đổi nhu cầu, backend kiểm tra và hợp nhất dữ liệu. AI không quyết định SKU, giá hoặc tồn. Thông tin thiếu được hỏi bổ sung trên giao diện, người dùng có thể sửa biểu mẫu. Route `/ai-chat` được giữ cho luồng hội thoại đã có.

Admin tạo/sửa bản nháp và phát hành qua `/api/admin/rulesets/:id/publish`. Giao dịch đã lưu sử dụng snapshot, không đổi theo các quy tắc phát hành sau đó. Nguồn: [KitService](../apps/api/src/kit/kit.service.ts), [kit-engine](../apps/api/src/kit/kit-engine.ts), [KitAiService](../apps/api/src/kit/kit-ai.service.ts), [AdminRuleSetsService](../apps/api/src/admin-rulesets/admin-rulesets.service.ts).

### 4.7. Quản trị đơn và đánh giá

Admin API sử dụng cả `JwtAuthGuard` và `RolesGuard`. Service kiểm tra trạng thái hiện tại trước khi cập nhật, ghi log và từ chối xung đột cập nhật. Hủy đơn đã trả tiền được ghi kèm yêu cầu hoàn thủ công.

Khách gửi đánh giá qua `/api/reviews` khi đơn thuộc tài khoản, `paymentStatus = PAID`, `shippingStatus = DELIVERED` và có sản phẩm tương ứng. Một khách chỉ có một đánh giá trên mỗi cặp đơn–sản phẩm. Admin có API xem và xóa đánh giá. Nguồn: [AdminOrdersService](../apps/api/src/admin-orders/admin-orders.service.ts), [ReviewsService](../apps/api/src/reviews/reviews.service.ts), [ReviewsController](../apps/api/src/reviews/reviews.controller.ts).

## 5. Nhóm API và quyền

| Nhóm | Route tiêu biểu, đã gồm `/api` | Quyền |
| --- | --- | --- |
| Sức khỏe dịch vụ | `GET /api/health` | Công khai |
| Xác thực | `/api/auth/register`, `/login`, `/oauth`, `/logout`, `/me` | Theo thao tác, `/me` cần phiên |
| Catalog | `GET /api/products`, `/products/:slug`, `/categories` | Công khai |
| Kit Builder | `/api/kits/build`, `/adjust`, `/options`, `/ai-parse`, `/ai-chat` | Công khai, AI có giới hạn tần suất |
| Giỏ | `/api/cart`, `/items`, `/items/bulk` theo CartController | Đăng nhập, dữ liệu của mình |
| Đơn | `/api/orders/preview`, `/orders`, `/orders/:id`, `/orders/:id/cancel` | Đăng nhập, dữ liệu của mình |
| QR | `POST /api/payments/sepay/:orderId` | Đăng nhập, đơn của mình |
| Webhook | `POST /api/payments/sepay/webhook` | Khóa Apikey SePay |
| Đánh giá | `GET /api/products/:slug/reviews`, `/api/reviews`, `/api/reviews/reviewable` | Xem công khai, gửi/xem đủ điều kiện cần đăng nhập |
| Quản trị | `/api/admin/*` | `ADMIN` |

Bảng là định hướng nhóm route, không thay hợp đồng request/response. Khi nối URL, dùng đường dẫn đầy đủ trong controller. Chi tiết tại [API-CONTRACT](API-CONTRACT.md).

## 6. Bảo mật trong mã nguồn

- Mật khẩu băm bằng scrypt, có salt riêng và so sánh phù hợp trong [password.ts](../apps/api/src/auth/password.ts).
- Cookie `access_token` có HttpOnly, SameSite=Lax và Secure khi chạy production. Backend kiểm tra tài khoản và quyền, không chỉ dựa vào menu frontend.
- CORS dùng danh sách origin cấu hình, cho phép credentials. Request được kiểm tra bằng DTO/ValidationPipe và giới hạn kích thước body.
- Cấu hình header và thông báo lỗi an toàn tại [security.ts](../apps/api/src/common/security.ts), [SafeExceptionFilter](../apps/api/src/common/safe-exception.filter.ts).
- Đăng nhập và AI có cơ chế giới hạn tần suất. Các thao tác giỏ/đơn kiểm tra quyền sở hữu.
- Transaction, cập nhật có điều kiện và unique constraint bảo vệ các thao tác tồn, voucher, thanh toán và đánh giá.
- Khóa JWT, DB, SePay và Gemini chỉ nằm ở backend/cấu hình bí mật. Các biến `VITE_*` là cấu hình phía trình duyệt.

Các biện pháp trên là mô tả triển khai, không phải kết luận đã loại bỏ toàn bộ rủi ro bảo mật. Kết quả theo từng môi trường được lưu trong [docs/testing](testing).

## 7. Triển khai và cấu hình

| Nơi chạy | Cấu hình chính | Tham chiếu |
| --- | --- | --- |
| Web local | `VITE_API_URL`, cấu hình Supabase công khai nếu dùng OAuth | [web .env.example](../apps/web/.env.example) |
| API local/Render | `JWT_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `WEB_ORIGIN`, SePay, Gemini và Supabase Auth | [api .env.example](../apps/api/.env.example), [render.yaml](../render.yaml) |
| Vercel | Build `VITE_API_URL=/api`, output `apps/web/dist`, rewrite tới API | [vercel.json](../vercel.json) |
| Database | Migration trước khi khởi động phiên bản mới, seed riêng khi chuẩn bị dữ liệu thử | [prisma](../apps/api/prisma), [SETUP](SETUP.md) |

Node.js và CI hiện dùng dòng 24, bản cấu hình `24.16.0`. Môi trường có API thay đổi cần được triển khai tương thích trước frontend phụ thuộc API đó. Hướng dẫn và lệnh đầy đủ: [README](../README.md), [SETUP](SETUP.md), [RUNBOOK](RUNBOOK.md).

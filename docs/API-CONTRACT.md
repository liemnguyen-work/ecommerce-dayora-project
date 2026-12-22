# API-CONTRACT — hợp đồng dữ liệu và route

Đây là đặc tả schema Prisma và các route API mà cả nhóm phải theo. Khi code chưa khớp, sửa code cho khớp; nếu bạn thấy hợp đồng chưa hợp lý, hỏi PM trước khi tự đổi. Kiểm tra tự động bằng `node tools/contract-check.mjs apps/api`.

## Enum

- `Role`: CUSTOMER, ADMIN
- `ProductStatus`: ACTIVE, INACTIVE
- `Scenario`: PICNIC, DATE, BEACH
- `OrderStatus`: PENDING_PAYMENT, CONFIRMED, CANCELLED, COMPLETED
- `PaymentStatus`: UNPAID, PAID, FAILED, EXPIRED
- `ShippingStatus`: NOT_SHIPPED, PREPARING, SHIPPING, DELIVERED, RETURNED
- `RuleSetStatus`: DRAFT, PUBLISHED, ARCHIVED

## Model
Các bảng dưới đây mô tả cấu trúc lưu trữ Prisma,
không phải toàn bộ request hoặc response của từng API.
### User

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `email` | `String` | không |
| `passwordHash` | `String` | không |
| `fullName` | `String` | không |
| `phone` | `String` | có |
| `role` | `Role` | không |
| `isActive` | `Boolean` | không |
| `createdAt` | `DateTime` | không |
| `viewedProducts` | `ViewedProduct[]` (quan hệ) | không |
| `cart` | `Cart` (quan hệ) | có |
| `voucherUsages` | `VoucherUsage[]` (quan hệ) | không |
| `orders` | `Order[]` (quan hệ) | không |
| `reviews` | `Review[]` (quan hệ) | không |

### Category

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `code` | `String` | không |
| `name` | `String` | không |
| `sortOrder` | `Int` | không |
| `products` | `Product[]` (quan hệ) | không |

### Product

> **PRJ-P6-BD2-2.6 (#714) — Product.createdAt**
>
> `createdAt` là trường bắt buộc, mặc định `now()` khi tạo
> Product mới. API công khai trả về thời gian ISO 8601.
>
> Với Product tồn tại trước migration bổ sung trường này,
> nếu không có nguồn ngày tạo lịch sử đáng tin cậy, tất cả
> được backfill bằng cùng một mốc thời gian migration.
> Đây là mốc kỹ thuật, không phải ngày tạo lịch sử.
>
> Chạy lại seed và cập nhật Product không thay đổi `createdAt`.

#### Bestseller — PRJ-P6-BD2-2.6 (#714)

Endpoint:

`GET /api/products?sort=bestseller&limit=8`

- `sort=bestseller`: sắp xếp theo tổng số lượng bán giảm dần.
- `limit`: số nguyên từ 1 đến 100; áp dụng sau khi sắp xếp.
- Chỉ tính OrderItem của đơn có `paymentStatus = PAID`
  và `status != CANCELLED`.
- Cửa sổ doanh số: 30 ngày liên tục (30 × 24 giờ),
  tính theo `Order.createdAt`, bao gồm hai đầu mút
  `[now - 30 ngày, now]`.
- Không sử dụng `Payment.paidAt` làm mốc thời gian lọc.
  Đơn được tạo ngoài cửa sổ 30 ngày không được tính,
  kể cả khi mới được thanh toán trong cửa sổ này.
- Tổng số lượng được cộng theo Product từ các SKU
  thuộc Product đó, kể cả SKU hiện không còn ACTIVE
  nhưng có doanh số lịch sử hợp lệ.
- Giữ các bộ lọc catalog hiện có.
- Chỉ trả về Product và SKU đủ điều kiện hiển thị công khai.

Thứ tự xếp hạng:

1. Tổng số lượng bán DESC.
2. `isFeatured` DESC.
3. `createdAt` DESC.
4. `id` ASC.

Khi không có doanh số hợp lệ, tất cả số lượng bán bằng 0
và áp dụng thứ tự từ tiêu chí 2 đến 4.

Response:

- `items`: danh sách Product đã được Backend sắp xếp,
  có trường `createdAt`.
- `total`: tổng số Product phù hợp trước khi áp dụng `limit`.

Frontend sử dụng thứ tự `items` do Backend trả về,
không tự sắp xếp lại danh sách bestseller.

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `slug` | `String` | không |
| `name` | `String` | không |
| `description` | `String` | có |
| `guide` | `String` | có |
| `categoryId` | `String` | không |
| `scenarios` | `Scenario[]` | không |
| `material` | `String` | có |
| `status` | `ProductStatus` | không |
| `isFeatured` | `Boolean` | không |
| `createdAt` | `DateTime` | không |
| `category` | `Category` (quan hệ) | không |
| `skus` | `Sku[]` (quan hệ) | không |
| `viewedProducts` | `ViewedProduct[]` (quan hệ) | không |
| `reviews` | `Review[]` (quan hệ) | không |

### Sku

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `code` | `String` | không |
| `productId` | `String` | không |
| `product` | `Product` (quan hệ) | không |
| `color` | `String` | không |
| `price` | `Int` | không |
| `salePrice` | `Int` | có |
| `stock` | `Int` | không |
| `reserved` | `Int` | không |
| `unit` | `String` | không |
| `unitQty` | `Int` | không |
| `lengthCm` | `Decimal` | có |
| `widthCm` | `Decimal` | có |
| `heightCm` | `Decimal` | có |
| `volumeMl` | `Int` | có |
| `capacityPeople` | `Int` | có |
| `useType` | `String` | không |
| `imageUrl` | `String` | có |
| `imageSource` | `String` | có |
| `status` | `ProductStatus` | không |
| `cartItems` | `CartItem[]` (quan hệ) | không |
| `orderItems` | `OrderItem[]` (quan hệ) | không |

### ViewedProduct

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `userId` | `String` | không |
| `productId` | `String` | không |
| `viewedAt` | `DateTime` | không |
| `user` | `User` (quan hệ) | không |
| `product` | `Product` (quan hệ) | không |

### Cart

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `userId` | `String` | không |
| `createdAt` | `DateTime` | không |
| `updatedAt` | `DateTime` | không |
| `user` | `User` (quan hệ) | không |
| `items` | `CartItem[]` (quan hệ) | không |

### CartItem

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `aiSourceKey` | `String` | không |
| `aiInteractionId` | `String` | có |
| `aiInteraction` | `AiInteraction (quan hệ)` | có |
| `id` | `String` | không |
| `cartId` | `String` | không |
| `skuId` | `String` | không |
| `quantity` | `Int` | không |
| `kitGroupId` | `String` | không |
| `ruleSetVersion` | `Int` | có |
| `kitSnapshot` | `Json` | có |
| `cart` | `Cart` (quan hệ) | không |
| `sku` | `Sku` (quan hệ) | không |

### Voucher

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `code` | `String` | không |
| `description` | `String` | có |
| `percentOff` | `Int` | có |
| `amountOff` | `Int` | có |
| `maxDiscount` | `Int` | có |
| `minOrderValue` | `Int` | có |
| `usageLimit` | `Int` | có |
| `perUserLimit` | `Int` | có |
| `startsAt` | `DateTime` | không |
| `endsAt` | `DateTime` | không |
| `isActive` | `Boolean` | không |
| `usages` | `VoucherUsage[]` (quan hệ) | không |
| `promotions` | `Promotion[]` (quan hệ) | không |

### VoucherUsage

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `voucherId` | `String` | không |
| `userId` | `String` | không |
| `orderId` | `String` | không |
| `usedAt` | `DateTime` | không |
| `voucher` | `Voucher` (quan hệ) | không |
| `user` | `User` (quan hệ) | không |
| `order` | `Order` (quan hệ) | không |

### Promotion

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `title` | `String` | không |
| `subtitle` | `String` | có |
| `description` | `String` | có |
| `terms` | `String` | có |
| `voucherId` | `String` | có |
| `voucher` | `Voucher` (quan hệ) | có |
| `imageUrl` | `String` | có |
| `linkUrl` | `String` | có |
| `sortOrder` | `Int` | không |
| `isActive` | `Boolean` | không |
| `startsAt` | `DateTime` | có |
| `endsAt` | `DateTime` | có |

### ShippingRate

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `zone` | `String` | không |
| `fee` | `Int` | không |
| `freeFromValue` | `Int` | có |

### Order

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `code` | `String` | không |
| `userId` | `String` | không |
| `status` | `OrderStatus` | không |
| `paymentStatus` | `PaymentStatus` | không |
| `shippingStatus` | `ShippingStatus` | không |
| `recipientName` | `String` | không |
| `recipientPhone` | `String` | không |
| `province` | `String` | có |
| `district` | `String` | có |
| `address` | `String` | không |
| `subtotal` | `Int` | không |
| `discount` | `Int` | không |
| `shippingFee` | `Int` | không |
| `total` | `Int` | không |
| `shippingZone` | `String` | không |
| `voucherCode` | `String` | có |
| `reserveExpiresAt` | `DateTime` | có |
| `createdAt` | `DateTime` | không |
| `updatedAt` | `DateTime` | không |
| `user` | `User` (quan hệ) | không |
| `items` | `OrderItem[]` (quan hệ) | không |
| `voucherUsage` | `VoucherUsage` (quan hệ) | có |
| `statusLogs` | `OrderStatusLog[]` (quan hệ) | không |
| `payments` | `Payment[]` (quan hệ) | không |
| `reviews` | `Review[]` (quan hệ) | không |

### OrderItem

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `aiInteractionId` | `String` | có |
| `aiInteraction` | `AiInteraction (quan hệ)` | có |
| `id` | `String` | không |
| `orderId` | `String` | không |
| `skuId` | `String` | không |
| `productName` | `String` | không |
| `skuCode` | `String` | không |
| `color` | `String` | không |
| `unitSnapshot` | `String` | có |
| `unitPrice` | `Int` | không |
| `quantity` | `Int` | không |
| `lineTotal` | `Int` | không |
| `kitGroupId` | `String` | có |
| `ruleSetVersion` | `Int` | có |
| `kitSnapshot` | `Json` | có |
| `order` | `Order` (quan hệ) | không |
| `sku` | `Sku` (quan hệ) | không |

### OrderStatusLog

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `orderId` | `String` | không |
| `field` | `String` | không |
| `fromValue` | `String` | không |
| `toValue` | `String` | không |
| `actorId` | `String` | có |
| `note` | `String` | có |
| `createdAt` | `DateTime` | không |
| `order` | `Order` (quan hệ) | không |

### PaymentWebhookEvent

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `provider` | `String` | không |
| `txnNo` | `String` | không |
| `amount` | `Int` | không |
| `receivedCode` | `String` | có |
| `result` | `String` | không |
| `receivedAt` | `DateTime` | không |

### Payment

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `orderId` | `String` | không |
| `referenceCode` | `String` | không |
| `provider` | `String` | không |
| `txnNo` | `String` | có |
| `responseCode` | `String` | có |
| `rawPayload` | `Json` | không |
| `amount` | `Int` | không |
| `status` | `PaymentStatus` | không |
| `paidAt` | `DateTime` | có |
| `createdAt` | `DateTime` | không |
| `order` | `Order` (quan hệ) | không |

### Review

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `userId` | `String` | không |
| `productId` | `String` | không |
| `orderId` | `String` | không |
| `rating` | `Int` | không |
| `comment` | `String` | có |
| `createdAt` | `DateTime` | không |
| `user` | `User` (quan hệ) | không |
| `product` | `Product` (quan hệ) | không |
| `order` | `Order` (quan hệ) | không |

### RuleSet

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `version` | `Int` | không |
| `status` | `RuleSetStatus` | không |
| `rules` | `Json` | không |
| `note` | `String` | có |
| `createdById` | `String` | không |
| `publishedAt` | `DateTime` | có |
| `createdAt` | `DateTime` | không |
| `logs` | `RuleChangeLog[]` (quan hệ) | không |

### RuleChangeLog

| Trường | Kiểu | Rỗng được |
|---|---|---|
| `id` | `String` | không |
| `ruleSetId` | `String` | không |
| `actorId` | `String` | không |
| `action` | `String` | không |
| `diff` | `Json` | có |
| `createdAt` | `DateTime` | không |
| `ruleSet` | `RuleSet` (quan hệ) | không |

## Bổ sung catalog và giỏ ngày 13/12/2026

Các route bên dưới dùng tiền tố công khai `/api`. Không cần biến môi trường hoặc migration mới.

### Xóa nhóm hàng

`DELETE /admin/categories/:id`: bắt buộc đăng nhập và role ADMIN. Trả 200 `{ "id": "<category-id>" }` khi xóa nhóm rỗng; 401 guest, 403 sai quyền, 404 nhóm không còn tồn tại, 409 còn Product (kể cả đã ẩn) hoặc khóa ngoại từ chối vì liên kết vừa phát sinh. Conditional DELETE kèm quan hệ `products.none`; không cascade/xóa Product, SKU hoặc lịch sử đơn. UI xác nhận trước khi gọi. Không dùng 204 vì helper API hiện đọc JSON.

### Gợi ý giỏ

`GET /cart/recommendations`: bắt buộc đăng nhập; chỉ đọc giỏ theo user đã xác thực, không nhận userId từ query. Trả `{ "items": [<CatalogProduct>, ...] }`, tối đa bốn Product, hoặc `{ "items": [] }`. Shape Product gồm id, slug, name, description, guide, material, scenarios, isFeatured, createdAt, category, skus và minPrice, dùng projection catalog hiện có. SKU không lộ stock/reserved thô; trả `availableStock = max(0, stock - reserved)`, inStock, effectivePrice và thông số/ảnh như catalog. Chỉ SKU ACTIVE còn availableStock > 0 thuộc Product ACTIVE. minPrice lấy từ effectivePrice của chính các SKU được trả.

Loại toàn bộ Product đã có trong giỏ, kể cả biến thể khác hoặc dòng Kit. Ưu tiên số tiêu chí khớp: cùng category +1, giao scenario +1; bằng điểm giữ thứ tự `isFeatured DESC, createdAt DESC, id ASC`. Lọc tồn trước khi lấy bốn Product. Không có giỏ thì dùng fallback catalog ổn định. Không ghi cart từ route GET. Lỗi API gợi ý được UI xử lý riêng, không thay trạng thái checkout/voucher.

`POST /cart/items` giữ `skuId`, `quantity` và bổ sung cờ boolean tùy chọn **onlyIfProductAbsent** (mặc định false). Giỏ dùng true khi thêm từ khối gợi ý, quantity=1, không gửi kitId/ruleSetVersion/kitSnapshot. Backend kiểm tra Product của SKU có ở giỏ hay chưa trong transaction Serializable; nếu có hoặc gặp tranh chấp serialization/unique, trả 409, không tự retry cộng số lượng. Giữ kiểm tra trạng thái và tồn kho tại thời điểm thêm; hết tồn trả 400. Thành công vẫn trả Cart và thêm dòng SINGLE. Không gửi cờ thì API giữ hành vi cộng số lượng hiện có. Cờ là hành vi top-level của add một SKU, không có tác dụng thay Kit hay thay snapshot.

### Biểu mẫu Product và nhãn giá

UI dùng `POST /admin/products`, `PATCH /admin/products/:id` đã có: categoryId, slug, name, description/guide/material (nullable), scenarios (PICNIC/DATE/BEACH), isFeatured boolean, status ACTIVE/INACTIVE. Tên/category không rỗng trắng; slug chữ thường/số, phân tách bằng dấu gạch nối; trường không nullable không nhận null. Trùng slug trả 409, category không hợp lệ bị từ chối theo validation/FK. Product mới không tự có SKU; dùng POST /admin/skus hiện có. Giữ PATCH hide/hiện lại, không thêm DELETE Product/SKU.

Phần trăm giảm là thông tin UI suy từ cùng SKU được chọn hiển thị giá, không thêm trường phần trăm vào DB/API. Công thức và biên tại FR03; không dùng giá của SKU khác để tính.

## Route

- `DELETE /admin/categories/:id`
- `DELETE /admin/reviews/:id`
- `DELETE /cart`
- `DELETE /cart/items/:id`
- `GET /admin/categories`
- `GET /admin/dashboard`
- `GET /admin/orders`
- `GET /admin/orders/:id`
- `GET /admin/products`
- `GET /admin/promotions`
- `GET /admin/reviews`
- `GET /admin/rulesets`
- `GET /admin/rulesets/:id`
- `GET /admin/skus`
- `GET /admin/users`
- `GET /admin/vouchers`
- `GET /auth/me`
- `GET /cart`
- `GET /cart/recommendations`
- `GET /categories`
- `GET /health`
- `GET /kits/options`
- `GET /me/profile`
- `GET /me/viewed`
- `GET /orders`
- `GET /orders/:id`
- `GET /products`
- `GET /products/:slug`
- `GET /products/:slug/reviews`
- `GET /promotions/:id`
- `GET /promotions`
- `GET /reviews/reviewable`
- `PATCH /admin/categories/:id`
- `PATCH /admin/orders/:id/status`
- `PATCH /admin/products/:id`
- `PATCH /admin/products/:id/hide`
- `PATCH /admin/promotions/:id`
- `PATCH /admin/promotions/:id/active`
- `PATCH /admin/rulesets/:id`
- `PATCH /admin/skus/:id`
- `PATCH /admin/skus/:id/hide`
- `PATCH /admin/users/:id`
- `PATCH /admin/vouchers/:id`
- `PATCH /admin/vouchers/:id/active`
- `PATCH /cart/items/:id`
- `PATCH /me/profile`
- `POST /admin/categories`
- `POST /admin/products`
- `POST /admin/promotions`
- `POST /admin/rulesets`
- `POST /admin/rulesets/:id/publish`
- `POST /admin/skus`
- `POST /admin/vouchers`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/oauth`
- `POST /auth/register`
- `POST /cart/items`
- `POST /cart/items/bulk`
- `POST /kits/adjust`
- `POST /kits/ai-chat`
- `POST /kits/ai-parse`
- `POST /kits/build`
- `POST /me/password`
- `POST /me/viewed`
- `POST /orders`
- `POST /orders/:id/cancel`
- `POST /orders/preview`
- `POST /payments/sepay/:orderId`
- `POST /payments/sepay/webhook`
- `POST /reviews`

## Kit Builder - số lượng mua tối thiểu

Response của POST /kits/build và POST /kits/adjust bổ sung lines[].minimumQuantity (Int, chỉ đọc). Với dòng có SKU, giá trị là max(1, ceil(toBuy / sức đáp ứng của một SKU)), dùng sức chứa khi rule shared và unitQty cho các mode còn lại. Dòng không mua có giá trị 0. Mức 1 giữ giới hạn UI hiện hành khi khách chủ động mua thêm dù đã mang đủ. Frontend dùng để khóa nút trừ, đặt min cho ô nhập và giải thích phần cần mua. Không gửi trường này trong request, không thay kiểm tra số lượng/tồn/ngân sách tại backend. Client cũ có thể bỏ qua trường mới.

## Kit Builder — bàn giao kết quả phân tích cho form

`POST /api/kits/ai-parse` nhận `{ text }`. Khi thành công (HTTP 201), API trả `scenario`, `people`, `budget`, `owned` và `note`. Form dùng `people: null` để chờ khách chọn số người trước khi gọi `POST /api/kits/build`. Ngân sách chưa chốt cũng được biểu thị bằng `null`.

Khi build, form chuyển từng món đã khai bằng `useType`, `quantity` và `capacityPeople` nếu có. Ví dụ, `{ "useType": "tissue", "quantity": 10 }` nghĩa là khách mang 10 **tờ**. Engine khấu trừ số tờ trước khi làm tròn số gói theo `sku.unitQty`. Với thảm, `quantity` là số thảm và `capacityPeople` là sức chứa của một thảm. Các trường `note` và `selfProvided` trong kết quả phân tích không thuộc payload build.

| Ca QA | Phản hồi và thao tác để đối chiếu |
| --- | --- |
| AI-03 | PICNIC, 4 người, 800.000 đ, 1 thảm 4 chỗ và 1 `drink_personal`. Build đủ chỗ ngồi, còn mua 3 bình. |
| AI-15 | PICNIC, 4 người, 2 bình, `budget: null`. Sau khi khách nhập 800.000 đ, build còn mua 2 bình. |
| AI-13 | BEACH, 6 người, 1.200.000 đ, 10 tờ. Dòng `tissue` trả `required: 60, owned: 10, toBuy: 50`. Khi đủ tồn, số gói là `ceil(50 / sku.unitQty)`. |
| AI-16 | BEACH, `people: null`, 800.000 đ, 10 tờ. Giữ dữ liệu đến khi khách chọn 4 người rồi build. Khi đó còn thiếu 30 tờ. |
| AI-17, AI-18 | 12 hoặc 0 người trả HTTP 422, `code: "AI_PEOPLE_OUT_OF_RANGE"`, `message: "Số người phải từ 1 đến 8."`. Web hiển thị “Số người phải từ 1 đến 8. Vui lòng chỉnh lại.” và chờ khách sửa. |
| AI-09 | Chuỗi rỗng, toàn khoảng trắng, quá ngắn hoặc quá dài trả HTTP 400 trước khi gọi Gemini. Mảng `message` có thông báo “Mô tả chuyến đi phải là chuỗi từ 3 đến 300 ký tự và có nội dung.” |

## Cổng thanh toán SePay

Từ 26/11/2026 nhóm dùng SePay theo DECISIONS K12. Các route thanh toán của nhánh này:

| Route | Xác thực | Vào | Ra |
|---|---|---|---|
| `POST /payments/sepay/:orderId` | JWT, đúng chủ đơn | không có body | `{ qrUrl, accountNumber, accountName, bank, amount, content, expiresAt }`; 404 sai chủ đơn, 409 đơn không còn thanh toán được |
| `POST /payments/sepay/webhook` | header `Authorization: Apikey <SEPAY_WEBHOOK_KEY>` | JSON SePay: `id`, `gateway`, `transactionDate`, `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `transferAmount`, `accumulated`, `referenceCode` | 200 `{ "success": true }` khi đã nhận (kể cả trùng hoặc lệch tiền, để SePay không gửi lại); 401 sai khóa |

Trạng thái đơn sau thanh toán lấy từ `GET /orders/:id`. `Payment.provider = 'SEPAY'`, `txnNo` là `id` giao dịch SePay. Giao dịch chưa tìm thấy đơn được lưu trong `PaymentWebhookEvent` theo quyết định D12; lỗi lưu trả 5xx để có thể gửi lại.

### Bổ sung đối soát được PM chốt ngày 01/12/2026 — D12

Bổ sung `PaymentWebhookEvent` cho thông báo đã xác thực nhưng chưa tìm thấy đơn, unique theo `(provider, txnNo)` và lưu kết quả `UNMATCHED`; dữ liệu tối thiểu gồm số tiền, mã đơn nhận được và thời điểm nhận, không chứa khóa. Giữ nguyên hai bảng gắn đơn `Payment` và `OrderStatusLog`; không tạo đơn giả, không làm `orderId` của hai bảng này thành nullable. Chỉ bảng sự kiện mới có thể chưa gắn đơn. Đây là ngoại lệ bổ sung bảng mới so với yêu cầu giữ nguyên toàn bộ schema trước đó.

- Chưa tìm thấy đơn: lưu sự kiện thành công rồi trả 200 `{ "success": true }`; không tạo Payment/OrderStatusLog hoặc thay tồn/trạng thái đơn.
- Lặp giao dịch đã lưu: trả 200 mà không thêm tác động nghiệp vụ. Không coi mọi lỗi unique khác là đã xử lý thành công.
- Lỗi lưu/DB: trả lỗi 5xx, không trả thành công khi chưa có bản ghi đối soát. DO cần bật retry cho HTTP ngoài 2xx theo tài liệu SePay.
- Có đơn nhưng lệch tiền: tiếp tục ghi đối soát theo thiết kế Payment/OrderStatusLog; không tự xác nhận PAID.
Model `PaymentWebhookEvent` đã được triển khai trong Prisma schema và migration. Hợp đồng dữ liệu được đồng bộ với schema hiện tại. Model có ràng buộc unique theo `(provider, txnNo)` và không có trường `orderId`.
## Bổ sung hợp đồng Phase 6 — PRJ-P6-BD2-3.2

Các route dưới đây sử dụng tiền tố `/api`.
Các route Admin yêu cầu JWT hợp lệ và role `ADMIN`.

### Đánh giá sản phẩm

| Route | Xác thực | Nội dung |
|---|---|---|
| `GET /products/:slug/reviews` | Công khai | Nhận `page`, mặc định 1, mỗi trang 10 đánh giá. Trả `{ items, average, count, page }`. |
| `GET /reviews/reviewable` | JWT | Danh sách sản phẩm thuộc đơn của người dùng đã thanh toán, đã giao và chưa được đánh giá trong đơn tương ứng. |
| `POST /reviews` | JWT | Nhận `orderId`, `productId`, `rating` từ 1 đến 5, `comment` tùy chọn tối đa 1000 ký tự. |
| `GET /admin/reviews` | Admin | Danh sách đánh giá, sắp xếp `createdAt` DESC, `id` DESC; mỗi đánh giá có `user: { fullName }` là tên người viết. |
| `DELETE /admin/reviews/:id` | Admin | Xóa đánh giá, trả `{ deleted: true }`; không tìm thấy trả 404. |

- `POST /reviews` kiểm tra quyền sở hữu đơn, trạng thái
  thanh toán `PAID`, giao hàng `DELIVERED` và sản phẩm
  thuộc đơn.
- Đơn không đủ điều kiện đánh giá trả 403.
- Đánh giá trùng theo `(userId, productId, orderId)` trả 409.
- Route `GET /me/reviewable` được thay bằng
  `GET /reviews/reviewable`.
- `GET /products/:slug/reviews`: `page` phải là số
  nguyên an toàn từ 1 trở lên; sản phẩm không tồn tại
  trả 404.
- Danh sách đánh giá sắp xếp `createdAt` DESC,
  `id` DESC; `average = 0` nếu chưa có đánh giá.
- Tên `user.fullName` được rút gọn trước khi trả
  về API công khai.
- `GET /reviews/reviewable` trả mảng gồm
  `{ orderId, productId, product }`, trong đó
  `product` gồm `id`, `name`, `slug`.
### Quản trị danh mục và SKU

- `POST /admin/categories`: tạo nhóm hàng với `code`,
  `name`, `sortOrder` tùy chọn.
- `PATCH /admin/categories/:id`: cập nhật `code`,
  `name`, `sortOrder`; mã trùng trả 409.
- `POST /admin/products` và `PATCH /admin/products/:id`:
  hỗ trợ thông tin sản phẩm, nhóm hàng, `description`,
  `guide`, `material`, `scenarios`, `isFeatured` và `status`.
- `PATCH /admin/products/:id/hide`: chuyển Product
  sang `INACTIVE`, không xóa dữ liệu.
- `GET /admin/skus`: hỗ trợ query `page`, `limit`,
  `productId`. Mặc định `page=1`, `limit=20`;
  `limit` từ 1 đến 100. Sắp xếp `code` ASC, `id` ASC.
  Response: `{ items, total, page, limit, totalPages }`.
- `POST /admin/skus`: tạo SKU thuộc Product tồn tại.
  Mã SKU theo mẫu `DAY-XX-000`, mã trùng trả 409.
  Product không tồn tại trả 404.
- `PATCH /admin/skus/:id`: cập nhật các trường được
  UpdateSkuDto cho phép; không cho sửa `code`,
  `productId`, `reserved`.
- `salePrice` nếu có phải nhỏ hơn `price`;
  `stock` không được nhỏ hơn `reserved`.
- `PATCH /admin/skus/:id/hide`: chuyển SKU sang
  `INACTIVE`, không xóa dữ liệu.
- Cập nhật và ẩn SKU kiểm tra xung đột dữ liệu giá
  và tồn kho; có xung đột trả 409.
#### Request tạo và cập nhật SKU

`POST /admin/skus` yêu cầu các trường:
`code`, `productId`, `price`, `color`, `unit`, `useType`.

`PATCH /admin/skus/:id` cho phép các trường tùy chọn:

| Trường | Kiểu dữ liệu |
|---|---|
| `price`, `stock`, `unitQty` | Số nguyên không âm |
| `salePrice`, `volumeMl`, `capacityPeople` | Số nguyên không âm hoặc null |
| `lengthCm`, `widthCm`, `heightCm` | Số từ 0 đến 99999.9, tối đa 1 chữ số thập phân, hoặc null |
| `color`, `unit`, `useType` | String không rỗng |
| `imageUrl`, `imageSource` | String hoặc null |
| `status` | ACTIVE hoặc INACTIVE |

Các trường số nguyên không vượt quá 2147483647.

`null` ở `salePrice` dùng để bỏ giá khuyến mãi.
`price`, `stock`, `unitQty` không nhận null.
### Quản trị voucher

`GET /admin/vouchers` hỗ trợ:

- `q`: tìm kiếm theo mã voucher, không phân biệt hoa thường.
- `status`: `disabled`, `expired`, `scheduled`, `active`.
- `page`: mặc định 1, mỗi trang 20 voucher.

Response: `{ items, total, page }`.

`PATCH /admin/vouchers/:id` cho phép cập nhật:

| Trường | Kiểu dữ liệu |
|---|---|
| `description` | string không rỗng |
| `startsAt` | chuỗi ngày giờ hợp lệ |
| `endsAt` | chuỗi ngày giờ hợp lệ |
| `usageLimit` | integer hoặc null |
| `perUserLimit` | integer hoặc null |
| `minOrderValue` | integer hoặc null |
| `maxDiscount` | integer hoặc null |

- Chỉ cập nhật các trường được gửi trong request.
- Không cho sửa `code`, `percentOff`, `amountOff`.
- `startsAt` phải nhỏ hơn `endsAt` sau khi cập nhật.
- Các giới hạn dạng số phải là số nguyên không âm,
  không vượt quá 2147483647.
- `usageLimit` không được thấp hơn số lượt đã sử dụng.
- Dữ liệu không hợp lệ trả 400; không tìm thấy trả 404.
- Response là bản ghi Voucher sau cập nhật.
- `PATCH /admin/vouchers/:id/active` nhận
  `{ isActive: boolean }` để bật hoặc tắt voucher.

#### Trường tính động của voucher

`usedCount` không phải cột lưu trong model `Voucher`.

Backend tính số lượt sử dụng từ các bản ghi
`VoucherUsage` tương ứng. API danh sách voucher Admin
trả `usedCount` từ `_count.usages`.

`userUsedCount` được tính theo `voucherId` và `userId`
khi kiểm tra điều kiện sử dụng voucher của khách hàng.

`status` trong API danh sách voucher cũng là trường
tính động, xác định theo thứ tự:

1. `disabled`: `isActive = false`.
2. `expired`: `endsAt <= now`.
3. `scheduled`: `startsAt > now`.
4. `active`: các trường hợp còn lại.

Các trường tính động không được khai báo thành
cột Prisma trong `contract-data`.

### Quản trị đơn hàng

`GET /admin/orders` hỗ trợ các query tùy chọn:

- `status`, `paymentStatus`, `shippingStatus`.
- `q`: tìm theo mã đơn, tên người nhận hoặc email.
- `page`: mặc định 1, mỗi trang 10 đơn.
- `from`, `to`: lọc theo `Order.createdAt`.

Ngày lọc chấp nhận dạng `YYYY-MM-DD` hoặc ngày giờ
ISO 8601 có múi giờ theo định dạng DTO.

- `from` dạng ngày: tính từ đầu ngày UTC+7, bao gồm
  mốc bắt đầu.
- `to` dạng ngày: tính đến trước đầu ngày kế tiếp UTC+7.
- Nếu truyền ngày giờ cụ thể, sử dụng mốc thời gian
  tương ứng và bao gồm hai đầu mút.
- Ngày hoặc khoảng ngày không hợp lệ trả 400.

Response:
`{ items, total, page, pageSize, totalPages }`.

Danh sách sắp xếp theo `createdAt` DESC.

### Khuyến mãi

- Model `Promotion` lưu liên kết bằng `linkUrl`,
  không có cột `link`.
- API Admin hỗ trợ `link` làm alias tương thích
  của `linkUrl`.
- Nếu gửi đồng thời `link` và `linkUrl` khác nhau,
  Backend trả 400.
- `startsAt` và `endsAt` có thể null. Khi cả hai
  có giá trị, `startsAt` phải nhỏ hơn `endsAt`.
- `sortOrder` là số nguyên không âm, mặc định 0.
- `link` và `linkUrl` phải là đường dẫn nội bộ,
  bắt đầu bằng `/`, không chấp nhận `//`, URL tuyệt đối,
  dấu gạch chéo ngược, khoảng trắng hoặc ký tự điều khiển.
- Khuyến mãi công khai có hiệu lực khi
  `startsAt <= now` và `endsAt > now`.
  Giá trị null nghĩa là không giới hạn ở mốc tương ứng.
`GET /promotions` chỉ trả khuyến mãi có
`isActive = true` và đang trong thời gian hiệu lực.

Thứ tự:

1. `sortOrder` ASC.
2. `startsAt` DESC.
3. `id` ASC.

Response công khai gồm `id`, `title`, `subtitle`,
`imageUrl`, `linkUrl`, `startsAt`, `endsAt`.

`GET /admin/promotions` trả danh sách quản trị,
sắp xếp `startsAt` DESC, `id` ASC và có alias `link`.

### Địa chỉ đơn hàng và thông tin Kit Builder

Đồng bộ theo PRJ-P6-BD1-5:

- `Order.province`: String, nullable.
- `Order.district`: String, nullable.
- `OrderItem.unitSnapshot`: String, nullable.
- `OrderItem.ruleSetVersion`: Int, nullable.
- `OrderItem.kitSnapshot`: Json, nullable.
- `CartItem.ruleSetVersion`: Int, nullable.
- `CartItem.kitSnapshot`: Json, nullable.
- `CartItem.kitGroupId`: String bắt buộc,
  mặc định `SINGLE`.

`CartItem` không có cột `ruleSetId` hoặc `kitComplete`.

### Dữ liệu request không hợp lệ

Request JSON sai cú pháp hoặc dữ liệu không hợp lệ
theo DTO và ValidationPipe trả HTTP 400.
## Chi tiết ưu đãi và liên kết voucher — 16/12/2026

`GET /promotions/:id` công khai, chỉ trả chương trình isActive, đã bắt đầu và chưa hết hạn. Chương trình tắt/chưa bắt đầu/hết hạn/không tồn tại trả 404. Trả id/title/subtitle/description/terms/imageUrl/linkUrl/startsAt/endsAt và voucher tùy chọn. Không thay response của GET /promotions đang phục vụ trang chủ.

Voucher trả code, description, percentOff, amountOff, maxDiscount, minOrderValue, perUserLimit, startsAt, endsAt và available. available chỉ xét bật/tắt, thời gian và tổng lượt dùng, không kết luận khách cụ thể đủ điều kiện. Không trả User, VoucherUsage hoặc dữ liệu tài khoản. Điều kiện theo khách/giỏ vẫn kiểm tra ở checkout hiện có.

POST/PATCH quản trị nhận thêm description tối đa 6000 ký tự, terms tối đa 4000 và voucherId tùy chọn. Các trường nhận null để xóa. Không gửi trường mới thì giữ dữ liệu cũ khi PATCH. voucherId khác null phải tồn tại, nếu không trả 400. Khóa ngoại tới Voucher dùng onDelete SetNull. Trang chi tiết render nội dung như text, không chạy HTML. link/linkUrl vẫn là liên kết nội bộ của chương trình, không phải route chi tiết do client tự tạo.

Phải áp dụng migration bổ sung trước khi triển khai API sử dụng trường mới. Không tự chạy migration/seed lên QA hoặc production trong đợt xem thử. Giá giảm SKU vẫn dùng salePrice hiện có, không đổi công thức giá/voucher/checkout.

## Dữ liệu cho công cụ kiểm tra (không sửa tay)

```json contract-data
{
 "enums": {
  "Role": [
   "CUSTOMER",
   "ADMIN"
  ],
  "ProductStatus": [
   "ACTIVE",
   "INACTIVE"
  ],
  "Scenario": [
   "PICNIC",
   "DATE",
   "BEACH"
  ],
  "OrderStatus": [
   "PENDING_PAYMENT",
   "CONFIRMED",
   "CANCELLED",
   "COMPLETED"
  ],
  "PaymentStatus": [
   "UNPAID",
   "PAID",
   "FAILED",
   "EXPIRED"
  ],
  "ShippingStatus": [
   "NOT_SHIPPED",
   "PREPARING",
   "SHIPPING",
   "DELIVERED",
   "RETURNED"
  ],
  "RuleSetStatus": [
   "DRAFT",
   "PUBLISHED",
   "ARCHIVED"
  ]
 },
 "models": {
  "User": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "email": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "passwordHash": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "fullName": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "phone": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "role": {
    "type": "Role",
    "list": false,
    "optional": false,
    "relation": false
   },
   "isActive": {
    "type": "Boolean",
    "list": false,
    "optional": false,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "loyaltyPoints": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "loyaltyEntries": {
    "type": "LoyaltyEntry",
    "list": true,
    "optional": false,
    "relation": true
   },
   "aiInteractions": {
    "type": "AiInteraction",
    "list": true,
    "optional": false,
    "relation": true
   },
   "viewedProducts": {
    "type": "ViewedProduct",
    "list": true,
    "optional": false,
    "relation": true
   },
   "cart": {
    "type": "Cart",
    "list": false,
    "optional": true,
    "relation": true
   },
   "voucherUsages": {
    "type": "VoucherUsage",
    "list": true,
    "optional": false,
    "relation": true
   },
   "orders": {
    "type": "Order",
    "list": true,
    "optional": false,
    "relation": true
   },
   "reviews": {
    "type": "Review",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "Category": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "code": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "name": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "sortOrder": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "products": {
    "type": "Product",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "Product": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "slug": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "name": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "description": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "guide": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "categoryId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "scenarios": {
    "type": "Scenario",
    "list": true,
    "optional": false,
    "relation": false
   },
   "material": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "status": {
    "type": "ProductStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "isFeatured": {
    "type": "Boolean",
    "list": false,
    "optional": false,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "category": {
    "type": "Category",
    "list": false,
    "optional": false,
    "relation": true
   },
   "skus": {
    "type": "Sku",
    "list": true,
    "optional": false,
    "relation": true
   },
   "viewedProducts": {
    "type": "ViewedProduct",
    "list": true,
    "optional": false,
    "relation": true
   },
   "reviews": {
    "type": "Review",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "Sku": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "code": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "productId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "product": {
    "type": "Product",
    "list": false,
    "optional": false,
    "relation": true
   },
   "color": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "price": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "salePrice": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "stock": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "reserved": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "unit": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "unitQty": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "lengthCm": {
    "type": "Decimal",
    "list": false,
    "optional": true,
    "relation": false
   },
   "widthCm": {
    "type": "Decimal",
    "list": false,
    "optional": true,
    "relation": false
   },
   "heightCm": {
    "type": "Decimal",
    "list": false,
    "optional": true,
    "relation": false
   },
   "volumeMl": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "capacityPeople": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "useType": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "imageUrl": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "imageSource": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "status": {
    "type": "ProductStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "cartItems": {
    "type": "CartItem",
    "list": true,
    "optional": false,
    "relation": true
   },
   "orderItems": {
    "type": "OrderItem",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "ViewedProduct": {
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "productId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "viewedAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "product": {
    "type": "Product",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "Cart": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "updatedAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "items": {
    "type": "CartItem",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "CartItem": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "cartId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "skuId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "quantity": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "kitGroupId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "ruleSetVersion": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "kitSnapshot": {
    "type": "Json",
    "list": false,
    "optional": true,
    "relation": false
   },
   "aiSourceKey": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "aiInteractionId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "aiInteraction": {
    "type": "AiInteraction",
    "list": false,
    "optional": true,
    "relation": true
   },
   "cart": {
    "type": "Cart",
    "list": false,
    "optional": false,
    "relation": true
   },
   "sku": {
    "type": "Sku",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "Voucher": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "code": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "description": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "percentOff": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "amountOff": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "maxDiscount": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "minOrderValue": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "usageLimit": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "perUserLimit": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "startsAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "endsAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "isActive": {
    "type": "Boolean",
    "list": false,
    "optional": false,
    "relation": false
   },
   "usages": {
    "type": "VoucherUsage",
    "list": true,
    "optional": false,
    "relation": true
   },
   "promotions": {
    "type": "Promotion",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "VoucherUsage": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "voucherId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "usedAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "voucher": {
    "type": "Voucher",
    "list": false,
    "optional": false,
    "relation": true
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "Promotion": {
   "description": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "terms": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "voucherId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "voucher": {
    "type": "Voucher",
    "list": false,
    "optional": true,
    "relation": true
   },
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "title": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "subtitle": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "imageUrl": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "linkUrl": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "sortOrder": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "isActive": {
    "type": "Boolean",
    "list": false,
    "optional": false,
    "relation": false
   },
   "startsAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   },
   "endsAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   }
  },
  "ShippingRate": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "zone": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "fee": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "freeFromValue": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   }
  },
  "Order": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "code": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "status": {
    "type": "OrderStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "paymentStatus": {
    "type": "PaymentStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "shippingStatus": {
    "type": "ShippingStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "recipientName": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "recipientPhone": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "province": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "district": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "address": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "subtotal": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "discount": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "shippingFee": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "total": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "loyaltyEligible": {
    "type": "Boolean",
    "list": false,
    "optional": false,
    "relation": false
   },
   "pointsUsed": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "pointsDiscount": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "loyaltyEntries": {
    "type": "LoyaltyEntry",
    "list": true,
    "optional": false,
    "relation": true
   },
   "shippingZone": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "voucherCode": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "reserveExpiresAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "updatedAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "items": {
    "type": "OrderItem",
    "list": true,
    "optional": false,
    "relation": true
   },
   "voucherUsage": {
    "type": "VoucherUsage",
    "list": false,
    "optional": true,
    "relation": true
   },
   "statusLogs": {
    "type": "OrderStatusLog",
    "list": true,
    "optional": false,
    "relation": true
   },
   "payments": {
    "type": "Payment",
    "list": true,
    "optional": false,
    "relation": true
   },
   "reviews": {
    "type": "Review",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "OrderItem": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "skuId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "productName": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "skuCode": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "color": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "unitSnapshot": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "unitPrice": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "quantity": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "lineTotal": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "kitGroupId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "ruleSetVersion": {
    "type": "Int",
    "list": false,
    "optional": true,
    "relation": false
   },
   "kitSnapshot": {
    "type": "Json",
    "list": false,
    "optional": true,
    "relation": false
   },
   "aiInteractionId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "aiInteraction": {
    "type": "AiInteraction",
    "list": false,
    "optional": true,
    "relation": true
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   },
   "sku": {
    "type": "Sku",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "OrderStatusLog": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "field": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "fromValue": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "toValue": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "actorId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "note": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "PaymentWebhookEvent": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "provider": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "txnNo": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "amount": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "receivedCode": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "result": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "receivedAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   }
  },
  "Payment": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "referenceCode": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "provider": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "txnNo": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "responseCode": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "rawPayload": {
    "type": "Json",
    "list": false,
    "optional": false,
    "relation": false
   },
   "amount": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "status": {
    "type": "PaymentStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "paidAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "Review": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "productId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "rating": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "comment": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "product": {
    "type": "Product",
    "list": false,
    "optional": false,
    "relation": true
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "RuleSet": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "version": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "status": {
    "type": "RuleSetStatus",
    "list": false,
    "optional": false,
    "relation": false
   },
   "rules": {
    "type": "Json",
    "list": false,
    "optional": false,
    "relation": false
   },
   "note": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdById": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "publishedAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "logs": {
    "type": "RuleChangeLog",
    "list": true,
    "optional": false,
    "relation": true
   }
  },
  "RuleChangeLog": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "ruleSetId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "actorId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "action": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "diff": {
    "type": "Json",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "ruleSet": {
    "type": "RuleSet",
    "list": false,
    "optional": false,
    "relation": true
   }
  },
  "AiInteraction": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "guestSessionId": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "kind": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "question": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "context": {
    "type": "Json",
    "list": false,
    "optional": true,
    "relation": false
   },
   "response": {
    "type": "Json",
    "list": false,
    "optional": true,
    "relation": false
   },
   "status": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "errorMessage": {
    "type": "String",
    "list": false,
    "optional": true,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "cartAddedAt": {
    "type": "DateTime",
    "list": false,
    "optional": true,
    "relation": false
   },
   "cartItems": {
    "type": "CartItem",
    "list": true,
    "optional": false,
    "relation": true
   },
   "orderItems": {
    "type": "OrderItem",
    "list": true,
    "optional": false,
    "relation": true
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": true,
    "relation": true
   }
  },
  "LoyaltyEntry": {
   "id": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "userId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "orderId": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "kind": {
    "type": "String",
    "list": false,
    "optional": false,
    "relation": false
   },
   "points": {
    "type": "Int",
    "list": false,
    "optional": false,
    "relation": false
   },
   "createdAt": {
    "type": "DateTime",
    "list": false,
    "optional": false,
    "relation": false
   },
   "user": {
    "type": "User",
    "list": false,
    "optional": false,
    "relation": true
   },
   "order": {
    "type": "Order",
    "list": false,
    "optional": false,
    "relation": true
   }
  }
 },
 "routes": [
  "DELETE /admin/categories/:id",
  "DELETE /admin/reviews/:id",
  "DELETE /cart",
  "DELETE /cart/items/:id",
  "GET /admin/ai-history",
  "GET /admin/categories",
  "GET /admin/dashboard",
  "GET /admin/orders",
  "GET /admin/orders/:id",
  "GET /admin/products",
  "GET /admin/promotions",
  "GET /admin/reviews",
  "GET /admin/rulesets",
  "GET /admin/rulesets/:id",
  "GET /admin/skus",
  "GET /admin/users",
  "GET /admin/vouchers",
  "GET /auth/me",
  "GET /cart",
  "GET /cart/recommendations",
  "GET /categories",
  "GET /health",
  "GET /kits/options",
  "GET /me/ai-history",
  "GET /me/loyalty",
  "GET /me/profile",
  "GET /me/viewed",
  "GET /orders",
  "GET /orders/:id",
  "GET /products",
  "GET /products/:slug",
  "GET /products/:slug/reviews",
  "GET /promotions",
  "GET /promotions/:id",
  "GET /reviews/reviewable",
  "PATCH /admin/categories/:id",
  "PATCH /admin/orders/:id/status",
  "PATCH /admin/products/:id",
  "PATCH /admin/products/:id/hide",
  "PATCH /admin/promotions/:id",
  "PATCH /admin/promotions/:id/active",
  "PATCH /admin/rulesets/:id",
  "PATCH /admin/skus/:id",
  "PATCH /admin/skus/:id/hide",
  "PATCH /admin/users/:id",
  "PATCH /admin/vouchers/:id",
  "PATCH /admin/vouchers/:id/active",
  "PATCH /cart/items/:id",
  "PATCH /me/profile",
  "POST /admin/categories",
  "POST /admin/products",
  "POST /admin/promotions",
  "POST /admin/rulesets",
  "POST /admin/rulesets/:id/publish",
  "POST /admin/skus",
  "POST /admin/vouchers",
  "POST /auth/login",
  "POST /auth/logout",
  "POST /auth/oauth",
  "POST /auth/register",
  "POST /cart/items",
  "POST /cart/items/bulk",
  "POST /kits/adjust",
  "POST /kits/ai-chat",
  "POST /kits/ai-parse",
  "POST /kits/build",
  "POST /me/password",
  "POST /me/viewed",
  "POST /orders",
  "POST /orders/:id/cancel",
  "POST /orders/preview",
  "POST /payments/sepay/:orderId",
  "POST /payments/sepay/webhook",
  "POST /reviews"
 ]
}
```


## Kit AI — bổ sung ngữ cảnh và hỏi lại ngày 15/12/2026

`POST /api/kits/ai-parse` giữ payload `{ text }` và hành vi phản hồi cũ. Giao diện tạo bộ mới gửi thêm `context` tùy chọn:

```json
{
  "text": "Đổi thành 6 người, giữ nguyên ngân sách",
  "context": {
    "scenario": "BEACH", "people": 4, "budget": 800000,
    "owned": [{ "useType": "seating", "quantity": 1, "capacityPeople": 4 }]
  }
}
```

Với context, AI trả bản thay đổi nội bộ. Backend kiểm tra rồi hợp nhất vào nhu cầu cũ, phản hồi HTTP 201 vẫn gồm `scenario, people, budget, owned, note`. Trường không được cập nhật giữ nguyên. Trường khách xác nhận chưa biết có thể là null, ngân sách null nghĩa là chưa giới hạn. `scenario` chỉ có thể null ở chế độ context để giao diện hỏi chọn chuyến đi. `quantity` hoặc `capacityPeople` chưa rõ được bỏ trống để hỏi lại, không suy từ số người.

Khởi tạo mới gửi `{ scenario: null, people: null, budget: null, owned: [] }`. Bỏ giới hạn ngân sách, đổi hoặc xóa đồ mang sẵn phải xuất phát từ yêu cầu rõ ràng của khách. Không nhận giá, tồn kho hoặc SKU từ AI làm căn cứ tính bộ. Dữ liệu build vẫn đi qua DTO và KitService hiện có. Route `ai-chat` giữ nguyên.

Giữ giới hạn số người 1–8 và mã lỗi `AI_PEOPLE_OUT_OF_RANGE`. Khi lỗi hoặc phản hồi không hợp lệ, giao diện giữ thông tin trước đó và cho chỉnh form. Câu trả lời bổ sung bằng nút/số không gọi Gemini. Xem [phạm vi và kiểm tra](testing/KIT-AI-EXPERIENCE.md).

Triển khai backend hỗ trợ context trước frontend mới. Không cần migration, thư viện hoặc biến môi trường mới. API cũ không nhận trường context, nên không ghép frontend mới với backend cũ.

## Lịch sử AI và khách hàng thân thiết

- `GET /api/me/ai-history?page=1`: khách đăng nhập xem các câu hỏi và kết quả của chính mình, 20 lượt mỗi trang.
- `GET /api/admin/ai-history?page=1`: chỉ ADMIN, xem lịch sử Guest và tài khoản.
- `GET /api/me/loyalty?page=1`: trả `balance, pointValue: 1000, earnSpend: 100000, entries`. Các bút toán gồm EARN, REDEEM, REFUND, có liên kết đơn.
- `POST /api/orders/preview` và `POST /api/orders` nhận thêm `pointsToUse` là số nguyên không âm, mặc định 0. Máy chủ kiểm tra số dư và tiền hàng sau voucher. Preview trả thêm `pointsUsed, pointsDiscount, pointsToEarn`.
- Tổng tiền = subtotal - voucher.discount - pointsDiscount + shippingFee. Phí giao và ngưỡng miễn phí giữ cách tính hiện có, trước đổi điểm. Tiền dùng tích điểm là subtotal - discount - pointsDiscount, không bao gồm phí giao.
- Đơn lưu `loyaltyEligible, pointsUsed, pointsDiscount`. Đơn cũ mặc định không đủ điều kiện. Đơn mới được cộng một lần khi PAID và chuyển DELIVERED. Mỗi 100.000đ được 1 điểm, làm tròn xuống theo đơn.
- Điểm được trừ cùng giao dịch tạo đơn, hoàn một lần khi hủy/hết hạn. Unique(orderId,kind) và số dư không âm bảo vệ giao dịch lặp/đồng thời. Không có API cộng điểm tùy ý.
- Đơn đã hết hạn và đã hoàn điểm không tự phục hồi khi nhận thanh toán muộn: giữ hủy, ghi PAID và REFUND_REQUIRED để đối soát/hoàn tiền. Đơn không dùng điểm giữ chính sách thanh toán muộn hiện có.
- Đơn đổi toàn phần có tổng 0đ được xác nhận PAID/CONFIRMED ngay trong giao dịch, cập nhật tồn như đơn đã trả tiền, không gọi SePay với số tiền 0.
- Các route AI giữ các trường phản hồi cũ và bổ sung mã nguồn như mục Theo dõi mua hàng từ tư vấn AI bên dưới. Lưu câu hỏi, kết quả đã kiểm tra, thời gian, trạng thái và userId hoặc mã Guest trong cookie HttpOnly. Không ghi token/khóa API/header. Lỗi dịch vụ vẫn có bản ghi FAILED. Lịch sử Guest không được công khai qua API đọc ẩn danh.
- Migration: `20261217083000_ai_history_loyalty`, áp dụng bằng `npx prisma migrate deploy` tại apps/api. Không reset hoặc seed lại dữ liệu.

Hai bảng AiInteraction và LoyaltyEntry bật Row Level Security, không cấp policy đọc/ghi trực tiếp cho Supabase anon/authenticated. Backend dùng kết nối máy chủ và kiểm tra quyền ở API. Migration bảo vệ bảng: `20261217084500_activity_rls`.

Bảo vệ số dư tài khoản: migration `20261217085000_loyalty_account_rls` bật RLS và thu hồi quyền truy cập trực tiếp bảng User từ anon/authenticated. Backend dùng kết nối máy chủ. Luồng Supabase Auth/OAuth tiếp tục đi qua dịch vụ Auth riêng và API của ứng dụng, không truy cập public.User từ trình duyệt.


## Theo dõi mua hàng từ tư vấn AI

- Phản hồi thành công của POST /api/kits/ai-parse và POST /api/kits/ai-chat bổ sung aiInteractionId là UUID của lượt đã lưu. Câu hỏi và response gốc tiếp tục nằm trong AiInteraction.
- POST /api/cart/items/bulk nhận aiInteractionId tùy chọn. Chỉ chấp nhận lượt SUCCESS của tài khoản đang đăng nhập hoặc lượt Guest có cookie dayora_ai_session khớp. Không nhận guestSessionId, userId, cờ mua hàng hoặc thời gian thanh toán từ body.
- AiInteraction.cartAddedAt là mốc thêm giỏ thành công đầu tiên, được cập nhật trong cùng transaction. Lỗi SKU/tồn kho/nguồn không tạo mốc này. Xóa giỏ không xóa mốc sự kiện đã xảy ra.
- CartItem.aiInteractionId là nguồn tư vấn đã kiểm tra. aiSourceKey là khóa nội bộ bằng mã đó hoặc chuỗi rỗng cho mua thủ công, có CHECK đối chiếu. Unique(cartId,skuId,kitGroupId,aiSourceKey) tách nguồn nhưng kiểm tra tồn vẫn cộng mọi dòng cùng SKU.
- Checkout không nhận mã nguồn AI từ client. OrderItem.aiInteractionId được sao chép từ dòng giỏ trong transaction tạo đơn, trước khi xóa giỏ. Mã đơn, trạng thái và lịch sử thanh toán sử dụng các bảng đơn hiện có.
- GET /api/me/ai-history và GET /api/admin/ai-history bổ sung cartAddedAt cùng purchases gồm orderId, code, status, paymentStatus, createdAt, paidAt. Nhiều dòng cùng nguồn/đơn chỉ hiển thị một đơn. paidAt lấy từ OrderStatusLog paymentStatus=PAID. Lịch sử cá nhân chỉ chọn đơn của chủ tài khoản, không trả địa chỉ/số điện thoại.
- Guest không có API đọc lịch sử ẩn danh. Liên kết Guest được Admin đối chiếu với đơn của khách sau đăng nhập, bản ghi gốc vẫn giữ danh tính Guest. Không chuyển toàn bộ lịch sử Guest sang tài khoản.
- Một bộ được tính là có hỗ trợ AI khi mang nguồn phản hồi đã được giao diện chấp nhận. Điều chỉnh món/số lượng hoặc bổ sung dữ liệu bằng nút giữ nguồn. Phản hồi mới thay nguồn, Làm mới xóa nguồn. Đây là liên kết hỗ trợ mua hàng, không khẳng định mọi món là đề xuất nguyên vẹn của AI hoặc AI là nguyên nhân duy nhất mua hàng.
- Chỉ áp dụng cho giao dịch mới gửi mã nguồn. Đơn/lượt AI cũ không được suy đoán và nối tự động. Migration: 20261222010000_ai_purchase_attribution.

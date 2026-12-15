# Quy trình nghiệp vụ DAYORA

> Phần mở rộng Kit AI về ngữ cảnh, hỏi bổ sung và tóm tắt đang được bàn giao riêng tại [PR #1013](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1013). Các mô tả/lệnh riêng cho phần này áp dụng khi dùng nhánh đó hoặc sau khi tích hợp. PR tài liệu không đưa mã tính năng vào main và không xác nhận website đã triển khai tính năng mới.


Tài liệu mô tả luồng xử lý theo mã nguồn tại nhánh đang xem, cập nhật ngày 16/12/2026. Quyền của Guest, Customer và Admin được trình bày tại [user-roles](user-roles.md). Kết quả kiểm thử và các mốc triển khai được lưu riêng, không suy ra từ sơ đồ nghiệp vụ.

## 1. Hai luồng mua hàng

DAYORA hỗ trợ mua lẻ và tạo bộ bằng Kit Builder. Hai luồng cùng sử dụng giỏ, preview, checkout, SePay và xử lý đơn. Guest được xem sản phẩm và tạo bộ, cần đăng nhập trước thao tác giỏ/đặt hàng. Frontend giữ lựa chọn qua bước đăng nhập và backend kiểm tra lại khi tiếp tục.

```mermaid
flowchart TD
    A["Tra cứu và xem sản phẩm"] --> C["Đăng nhập khi cần thêm giỏ"]
    B["Tạo và điều chỉnh bộ Kit"] --> C
    C --> D["Giỏ hàng"]
    D --> E["Preview giá, voucher và phí giao"]
    E --> F["Xác nhận và tạo đơn"]
    F --> G["QR SePay Test mode"]
    G --> H["Backend xác minh webhook"]
    H --> I["Quản trị xử lý và giao hàng"]
    I --> J["Theo dõi và đánh giá đủ điều kiện"]
```

Sơ đồ thể hiện nhánh thành công chính. Nhánh hủy, hết hạn và đối soát nằm ở mục 5.

## 2. Tạo bộ đồ dùng

1. Khách chọn tình huống `PICNIC`, `DATE` hoặc `BEACH`, nhập 1–8 người, ngân sách tùy chọn và đồ mang sẵn.
2. Khách có thể nhập mô tả để AI hỗ trợ điền/cập nhật biểu mẫu. Backend kiểm tra dữ liệu AI, giao diện hỏi bổ sung khi thiếu thông tin. Khách vẫn chỉnh tay được.
3. KitService lấy quy tắc `PUBLISHED` và SKU đang bán. Engine tính nhu cầu theo người, định lượng hoặc sức chứa, trừ phần đã có và phân biệt thiết yếu/tùy chọn.
4. Hệ thống trả sản phẩm, số lượng, lý do, chi phí và cảnh báo. Món đã mang đủ không bị hiển thị như một yêu cầu phải mua thêm.
5. Khách đổi món hoặc số lượng. Hệ thống tính lại và báo vượt ngân sách, không tự nâng ngân sách. Thao tác nâng ngân sách được thực hiện khi khách chủ động xác nhận.
6. Khách đăng nhập nếu cần, sau đó thêm bộ bằng API giỏ bulk. Backend kiểm tra sản phẩm, tồn, phiên bản và dữ liệu Kit theo yêu cầu của luồng.

AI diễn giải nhu cầu, không quyết định giá, tồn hay trạng thái đơn. Ví dụ minh họa: nhóm năm người đã có một thảm đủ bốn chỗ thì còn thiếu một chỗ ngồi. Số sản phẩm phải mua tiếp được tính theo sức chứa SKU được chọn, không mặc định năm người cần năm thảm.

Nguồn: [KitBuilderPage](../apps/web/src/pages/KitBuilderPage.tsx), [KitService](../apps/api/src/kit/kit.service.ts), [kit-engine](../apps/api/src/kit/kit-engine.ts), [KitAiService](../apps/api/src/kit/kit-ai.service.ts).

## 3. Mua lẻ và quản lý giỏ

Khách tra cứu, lọc/sắp xếp, xem chi tiết và chọn SKU/số lượng. Sau khi đăng nhập, API thêm hàng vào giỏ thuộc tài khoản. Khi thêm hoặc sửa, backend kiểm tra số lượng cộng dồn trên cùng SKU và tồn khả dụng `stock - reserved`.

Khách có thể sửa số lượng, xóa dòng và xem gợi ý mua thêm. Khi sửa các dòng Kit, hệ thống kiểm tra lại thông tin bộ liên quan ở các bước tiếp theo. Không coi trạng thái “đủ” của kết quả cũ là xác nhận cho một giỏ đã thay đổi.

Nguồn: [CatalogService](../apps/api/src/catalog/catalog.service.ts), [CartService](../apps/api/src/cart/cart.service.ts), [CartPage](../apps/web/src/pages/CartPage.tsx).

## 4. Preview và tạo đơn

### 4.1. Đối chiếu thông tin

Khách nhập người nhận, liên hệ và địa chỉ. `POST /api/orders/preview` đọc giỏ từ tài khoản, tính lại giá và điều kiện voucher. Phí giao lấy theo `ShippingRate` và vùng xác định bởi logic shipping. Khi chưa đủ địa chỉ, chi phí liên quan được ghi là tạm tính.

**Tổng thực trả = Tiền hàng − Giảm giá + Phí giao hàng.**

Frontend gửi dữ liệu đã xác nhận khi tạo đơn. Backend tính lại và so sánh, trả `CONFIRM_REQUIRED` nếu cần xác nhận preview mới. Giá và tổng từ trình duyệt không được dùng làm căn cứ duy nhất.

### 4.2. Chốt dữ liệu và giữ hàng

Trong transaction, backend kiểm tra phiên bản/dữ liệu Kit, điều kiện voucher và tồn. Cập nhật giữ tồn có điều kiện, tạo Order/OrderItem, ghi lượt voucher, nhật ký và loại bỏ đúng dòng giỏ đã chốt. Lỗi trong transaction làm các thay đổi liên quan được rollback.

Đơn bắt đầu ở `PENDING_PAYMENT/UNPAID`, giữ hàng **15 phút** qua `reserveExpiresAt`. Dòng đơn lưu snapshot sản phẩm/giá. Dòng thuộc bộ có các trường phiên bản quy tắc và dữ liệu đầu vào Kit theo xử lý checkout.

Nguồn: [OrdersService](../apps/api/src/orders/orders.service.ts), [CheckoutService](../apps/api/src/orders/checkout.service.ts), [schema](../apps/api/prisma/schema.prisma).

## 5. Thanh toán, hủy và hết hạn

### 5.1. SePay Test mode

Khách lấy QR cho đơn của mình. Backend trả thông tin chuyển khoản theo số tiền, mã đơn và hạn hiện tại. SePay gửi webhook về backend, nơi kiểm tra Apikey, chiều tiền vào, tài khoản, mã đơn, số tiền và trạng thái.

Sự kiện được lưu trong `PaymentWebhookEvent`. Khi đủ điều kiện, backend cập nhật thanh toán, đơn, tồn và nhật ký trong transaction. Browser chỉ hỏi lại `GET /api/orders/:id` rồi hiển thị kết quả.

### 5.2. Ngoại lệ

| Tình huống | Hành vi theo service hiện tại |
| --- | --- |
| Khách tự hủy | Chỉ đơn thuộc mình còn `PENDING_PAYMENT/UNPAID`, giải phóng tồn giữ và lượt voucher, ghi log |
| Hết 15 phút chưa trả tiền | Tiến trình hết hạn chuyển `CANCELLED/EXPIRED`, giải phóng tồn giữ và lượt voucher |
| Webhook gửi lại cùng giao dịch | Dựa vào mã giao dịch duy nhất, không trừ tồn hoặc ghi nhận tiền lần hai |
| Webhook không khớp một đơn | Lưu sự kiện `UNMATCHED`, không tạo đơn giả để gắn giao dịch |
| Chuyển lệch tiền hoặc có giao dịch bổ sung cho đơn đã trả | Lưu thông tin và đánh dấu `RECONCILE` để đối soát |
| Tiền đến sau khi đơn hết hạn | Kiểm tra khả năng thực hiện lại về tồn và lượt voucher, sau đó xác nhận hoặc ghi yêu cầu hoàn thủ công |
| Tiền đến sau khi khách đã tự hủy | Ghi nhận tiền và yêu cầu hoàn thủ công, không tự phục hồi đơn để giao |
| Lưu dữ liệu webhook lỗi | Trả lỗi, không báo thành công trước khi dữ liệu xử lý được lưu |

Nguồn: [CheckoutService](../apps/api/src/orders/checkout.service.ts), [SepayQrService](../apps/api/src/payments/sepay-qr.service.ts), [SepayWebhookService](../apps/api/src/payments/sepay-webhook.service.ts). Các yêu cầu hoàn thủ công không đồng nghĩa đã có API tự động chuyển tiền hoàn.

## 6. Quản trị, giao hàng và đánh giá

Admin đọc và lọc đơn, cập nhật trạng thái theo điều kiện của service. Trạng thái tiền tách khỏi trạng thái giao hàng. Luồng giao hàng chính là `NOT_SHIPPED → PREPARING → SHIPPING → DELIVERED`, với nhánh `RETURNED` từ `SHIPPING`. Đơn cần `CONFIRMED` để cập nhật giao hàng theo bảng chuyển trạng thái.

Khi giao thành công, service đặt `shippingStatus = DELIVERED` và `status = COMPLETED`, ghi nhật ký. Hủy đơn quản trị có điều kiện riêng theo trạng thái hiện tại. Nếu hủy đơn đã trả tiền, tồn được xử lý và ghi chú yêu cầu hoàn thủ công.

Khách chỉ đánh giá sản phẩm nằm trong đơn thuộc mình khi `PAID` và `DELIVERED`. Điểm từ 1–5, nội dung có giới hạn và không chấp nhận thẻ script theo DTO. Ràng buộc `(userId, productId, orderId)` ngăn đánh giá trùng. Admin được xem/xóa đánh giá, khách hiện không có API sửa/xóa đánh giá.

Nguồn: [AdminOrdersService](../apps/api/src/admin-orders/admin-orders.service.ts), [ReviewsService](../apps/api/src/reviews/reviews.service.ts), [ReviewsDto](../apps/api/src/reviews/reviews.dto.ts).

## 7. Quy tắc và vận hành

Admin quản trị RuleSet theo bản nháp và thao tác phát hành. Builder đọc bản `PUBLISHED` mới nhất. Khi checkout, thông tin Kit được đối chiếu với phiên bản được phép, đồng thời đơn đã chốt giữ snapshot thay vì tính lại theo quy tắc tương lai.

Phí giao hiện do backend tính theo bảng dữ liệu và vùng, chưa phải luồng tạo vận đơn với đơn vị vận chuyển. Hướng dẫn vận hành, môi trường và biến cấu hình nằm trong [RUNBOOK](RUNBOOK.md) và [SETUP](SETUP.md).

## 8. Sơ đồ tham khảo và nguồn đối chiếu

Nhóm từng cung cấp [hai sơ đồ BPMN](https://drive.google.com/file/d/1ZsrXA9Tg8GIWAY6LCSLZQuAWME2325tv/view?usp=sharing). Liên kết được giữ làm nguồn thiết kế, không ghi rằng bản BPMN ngoài repo đã được cập nhật theo lượt sửa này.

Mô tả hiện tại dựa trên các service đã dẫn trong từng mục, [API-CONTRACT](API-CONTRACT.md) và [kiến trúc hệ thống](ARCHITECTURE.md). Checklist/email nhắc và tích hợp vận chuyển bên ngoài chỉ được đưa vào quy trình khi có triển khai tương ứng, không mặc định thuộc luồng đang có.

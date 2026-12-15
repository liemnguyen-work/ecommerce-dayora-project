# Vai trò và quyền người dùng DAYORA

> Phần mở rộng Kit AI về ngữ cảnh, hỏi bổ sung và tóm tắt đang được bàn giao riêng tại [PR #1013](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1013). Các mô tả/lệnh riêng cho phần này áp dụng khi dùng nhánh đó hoặc sau khi tích hợp. PR tài liệu không đưa mã tính năng vào main và không xác nhận website đã triển khai tính năng mới.


Tài liệu đối chiếu controller, guard và service của nhánh đang xem, cập nhật ngày 16/12/2026. Phạm vi chức năng theo [REQUIREMENTS](../REQUIREMENTS.md). Đây là mô tả quyền trong ứng dụng, không phải phân công thành viên phát triển.

## 1. Ba nhóm truy cập

Schema có hai giá trị `Role`: `CUSTOMER` và `ADMIN`. **Guest** là trạng thái chưa đăng nhập, không phải giá trị Role thứ ba trong database.

| Nhóm | Quyền chính | Giới hạn |
| --- | --- | --- |
| Guest | Xem nội dung công khai, catalog, đánh giá, tìm kiếm/lọc, dùng Kit Builder và trợ lý AI khi dịch vụ được cấu hình | Cần đăng nhập để dùng giỏ, tạo đơn và dữ liệu tài khoản |
| Customer | Dữ liệu công khai, hồ sơ, giỏ, checkout, đơn, thanh toán, lịch sử xem và đánh giá đủ điều kiện | Chỉ truy cập tài nguyên thuộc mình, không gọi API quản trị |
| Admin | Quản trị sản phẩm/nhóm hàng/tồn, người dùng, đơn, voucher, khuyến mãi, đánh giá, quy tắc và dashboard | Vẫn chịu kiểm tra dữ liệu, trạng thái và nghiệp vụ tại backend |

## 2. Guest và lựa chọn đang làm

Guest được xem và điều chỉnh bộ đồ dùng trước khi đăng nhập. Khi cần thêm bộ hoặc sản phẩm vào giỏ, frontend lưu lựa chọn tạm qua `sessionStorage`, chuyển tới đăng nhập rồi gửi lại yêu cầu. Backend kiểm tra lại đầu vào, giá trị Kit và tồn kho tại thời điểm thêm.

Guest không có quyền đọc/sửa giỏ, đơn hoặc hồ sơ của khách hàng. DAYORA hiện không cung cấp guest checkout.

Nguồn: [KitBuilderPage](../apps/web/src/pages/KitBuilderPage.tsx), [ProductPage](../apps/web/src/pages/ProductPage.tsx), [CartController](../apps/api/src/cart/cart.controller.ts).

## 3. Customer

- Đăng nhập/đăng xuất, đọc và cập nhật hồ sơ theo API cho phép.
- Quản lý giỏ của mình, thêm mua lẻ hoặc bộ Kit, sửa số lượng và xóa.
- Xem preview, dùng voucher đủ điều kiện, nhập địa chỉ và tạo đơn.
- Tạo thông tin QR và theo dõi trạng thái thanh toán của đơn thuộc tài khoản.
- Xem lịch sử đơn, chi tiết đơn và sản phẩm đã xem.
- Tự hủy đơn khi đơn của mình còn `PENDING_PAYMENT` và `UNPAID`.
- Gửi đánh giá cho sản phẩm trong đơn thuộc mình đã `PAID` và `DELIVERED`. Điểm từ 1 đến 5, duy nhất theo `(userId, productId, orderId)`.

Customer không tự cập nhật giá, mức giảm, tồn kho, vai trò hoặc trạng thái thanh toán/giao hàng. API xem/sửa tài nguyên phải đối chiếu User của phiên, không tin `userId` do client tự khai. API đánh giá hiện không cung cấp quyền sửa/xóa đánh giá cho khách.

Nguồn: [JwtAuthGuard](../apps/api/src/auth/auth.guard.ts), [CheckoutService](../apps/api/src/orders/checkout.service.ts), [ReviewsService](../apps/api/src/reviews/reviews.service.ts), [ReviewsController](../apps/api/src/reviews/reviews.controller.ts).

## 4. Admin

- Quản lý danh mục/nhóm hàng, sản phẩm, SKU, giá, trạng thái bán và tồn kho.
- Tìm kiếm tài khoản và cập nhật trạng thái kích hoạt. API quản lý người dùng hiện không nhận yêu cầu tùy ý thay Role qua `UserStatusDto`.
- Xem, lọc, xử lý đơn và chuyển trạng thái theo điều kiện hợp lệ, có nhật ký.
- Quản lý voucher, khuyến mãi và dashboard.
- Xem, xóa đánh giá qua API quản trị đánh giá.
- Tạo/sửa bản nháp, phát hành và xem lịch sử quy tắc Kit Builder.

Quản trị đơn nhận trường `status` hoặc `shippingStatus`, không cung cấp quyền đánh dấu trực tiếp `paymentStatus = PAID`. Hủy đơn đã thanh toán được ghi kèm yêu cầu hoàn tiền thủ công. Dữ liệu snapshot trên đơn không thay đổi theo giá/quy tắc mới.

Nguồn: [AdminUsers DTO](../apps/api/src/admin-users/admin-users.dto.ts), [AdminOrdersService](../apps/api/src/admin-orders/admin-orders.service.ts), [AdminRuleSetsController](../apps/api/src/admin-rulesets/admin-rulesets.controller.ts), [ReviewsController](../apps/api/src/reviews/reviews.controller.ts).

## 5. Các tác nhân tích hợp

| Tác nhân | Phạm vi |
| --- | --- |
| SePay | Gửi webhook có khóa Apikey, được kiểm tra trước khi cập nhật giao dịch |
| Gemini | Trả dữ liệu phân tích nhu cầu, backend kiểm tra trước khi dùng |
| Supabase Auth | Cung cấp danh tính OAuth để backend xác minh và tạo phiên DAYORA |

Các tác nhân này không phải Role của User. Browser không được gán quyền thanh toán chỉ vì đang hiển thị QR hoặc trang kết quả.

## 6. Nguyên tắc phân quyền và tài nguyên

`JwtAuthGuard` kiểm tra phiên và tài khoản. Các route quản trị kết hợp `RolesGuard` với `@Roles('ADMIN')`. React điều chỉnh menu theo quyền nhưng không thay thế kiểm tra ở API.

Thông tin ảnh của SKU hiện được lưu bằng `imageUrl` và `imageSource` trong dữ liệu catalog. Tài liệu này không coi đó là bằng chứng đã có API tải tệp lên Storage. Nguồn và quyền sử dụng tài nguyên xem [SOURCE-INVENTORY](SOURCE-INVENTORY.md).

FR18 về checklist và email nhắc là phạm vi nâng cao có điều kiện, không ghi thành quyền đang có. Xem [quy trình nghiệp vụ](business-workflow.md) và [kiến trúc](ARCHITECTURE.md) để đối chiếu các luồng.

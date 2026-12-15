# PRJ-P3-BD2-1 — Kiểm tra kiến thức Admin đơn hàng theo sơ đồ D08
**Người thực hiện:** BD2 Châu

## Checklist kiến thức

### 1. Mỗi `it(...)` trong `admin-orders.service.spec.ts` kiểm điều gì?

- `admin xem được danh sách đơn hàng`: Kiểm tra chức năng lấy danh sách đơn hàng, thông tin phân trang, email khách hàng và sắp xếp theo thời gian tạo.
- `cho phép chuyển PREPARING sang SHIPPING`: Kiểm tra đơn đang chuẩn bị được phép chuyển sang đang giao hàng.
- `cho phép chuyển SHIPPING sang DELIVERED`: Kiểm tra đơn đang giao được phép chuyển sang đã giao hàng.
- `chuyển trạng thái sai trả 422 kèm allowed`: Kiểm tra hệ thống trả lỗi 422 và danh sách trạng thái hợp lệ khi chuyển sai trạng thái.
- `chuyển trạng thái thành công phải ghi OrderStatusLog`: Kiểm tra hệ thống ghi nhật ký sau khi chuyển trạng thái thành công.
- `hủy đơn chưa thanh toán phải giải phóng reserved`: Kiểm tra giảm số lượng tồn giữ chỗ và ghi log khi hủy đơn chưa thanh toán.
- `hủy đơn đã thanh toán phải hoàn stock và ghi log`: Kiểm tra cộng lại tồn kho thực tế và ghi chú cần hoàn tiền thủ công.
- `không hoàn tồn kho hai lần khi đơn đã CANCELLED`: Kiểm tra hệ thống từ chối hủy lại đơn đã hủy để tránh hoàn tồn kho nhiều lần.
- `guard không cho khách vào admin`: Kiểm tra người dùng có vai trò CUSTOMER không được phép truy cập chức năng quản trị.
- `chỉ xác nhận khi đã thanh toán`: Kiểm tra chỉ đơn đã thanh toán mới được chuyển sang CONFIRMED.
- `hủy đơn có voucher phải trả lại lượt voucher`: Kiểm tra hệ thống xóa lượt sử dụng voucher tương ứng khi hủy đơn hàng.
- `không cho hủy đơn đang SHIPPING - HTTP 422`: Kiểm tra hệ thống trả lỗi 422 khi hủy đơn đang giao và không thay đổi tồn kho hoặc lượt voucher.
- `hủy pending trả reserved`: Kiểm tra hủy đơn bằng cập nhật có điều kiện, giảm đúng số lượng reserved, không cộng stock và ghi log.
- `hủy đơn PAID cộng stock và ghi cần hoàn tiền`: Kiểm tra cộng lại stock, không giảm reserved và ghi chú cần hoàn tiền thủ công.
- `từ chối field paymentStatus với lỗi 400`: Kiểm tra DTO từ chối yêu cầu thay đổi trực tiếp trạng thái thanh toán và trả lỗi 400.

### 2. Bước 1 — Viết AdminOrdersController, DTO và Guard kiểm tra quyền quản trị: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Controller giúp Admin xem danh sách, xem chi tiết và cập nhật trạng thái đơn hàng, DTO kiểm tra dữ liệu đầu vào và Guard ngăn khách hàng truy cập chức năng quản trị.
Nếu bỏ bước này thì API quản trị không hoạt động hoặc không được bảo vệ đúng quyền, làm hỏng ca test `guard không cho khách vào admin` và `từ chối field paymentStatus với lỗi 400`.

### 3. Bước 2 — Viết máy trạng thái chuyển trạng thái đơn và giao hàng theo sơ đồ D08: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Máy trạng thái giúp kiểm soát các bước chuyển hợp lệ, chỉ xác nhận đơn đã thanh toán, tự động hoàn tất đơn khi giao thành công và trả lỗi 422 khi chuyển sai.
Nếu bỏ bước này thì đơn chưa thanh toán có thể được xác nhận hoặc chuyển sai trình tự giao hàng, làm hỏng các ca test `chỉ xác nhận khi đã thanh toán`, `chuyển trạng thái sai trả 422 kèm allowed` và các ca test chuyển trạng thái giao hàng.

### 4. Bước 3 — Xử lý hủy đơn trong transaction, hoàn trả tồn kho và ghi log hoàn tiền: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Sử dụng transaction để khi hủy đơn chưa thanh toán thì giảm `reserved`, đơn đã thanh toán thì cộng lại `stock` và ghi chú cần hoàn tiền thủ công, đồng thời trả lại lượt voucher.
Nếu bỏ bước này thì tồn kho và lượt voucher có thể không được hoàn trả đúng, dữ liệu dễ mất đồng nhất, làm hỏng các ca test `hủy pending trả reserved`, `hủy đơn PAID cộng stock và ghi cần hoàn tiền` và `hủy đơn có voucher phải trả lại lượt voucher`.

### 5. Chọn một chỗ khó nhất trong task: Lúc đầu bạn sai ở đâu, sửa thế nào?

Phần khó nhất là xử lý điều kiện chuyển trạng thái theo D08. Bản code ban đầu vẫn cho phép hủy đơn đang giao hàng và phải chuyển COMPLETED riêng sau khi giao thành công.
Sau review, logic được sửa thành chỉ cho hủy đơn CONFIRMED khi đang NOT_SHIPPED hoặc PREPARING, đồng thời tự động chuyển sang COMPLETED khi giao hàng thành công.

## Kết luận

Qua task này, hiểu cách quản lý vòng đời đơn hàng theo máy trạng thái D08, phân quyền Admin, kiểm tra tính hợp lệ khi chuyển trạng thái và xử lý tồn kho khi hủy đơn. Ngoài việc cập nhật đúng trạng thái, cần sử dụng transaction và cập nhật có điều kiện để tránh xung đột dữ liệu, hoàn tồn kho nhiều lần và bảo đảm có nhật ký phục vụ kiểm tra, đối soát đơn hàng.

---
tags: [report, phase/P3, payment]
---
# Chương 3 — Thanh toán SePay và vòng đời đơn hàng

Task: PRJ-P3-PM-1 · Người phụ trách: PM Liêm · Reviewer: QA Ngọc.

## 1. Phạm vi và mốc đối chiếu

Báo cáo mô tả luồng SePay đã được nhóm chọn ở [DECISIONS K12](../DECISIONS.md) ngày 26/11/2026 và [ARCHITECTURE mục 4.4](../ARCHITECTURE.md). VNPay được nhắc để giải thích lịch sử đổi cổng vì nhóm không tự đăng ký được Sandbox.

Đối chiếu repo nhóm ngày 01/12/2026 tại commit `9a0c51ca3648110a4d348311d153c2069a44976a`. Đây là **thiết kế tích hợp SePay**, chưa phải xác nhận SePay đã chạy trên main hoặc trên môi trường công khai. Code thanh toán tại mốc này vẫn dùng VNPay; không lấy kết quả VNPay làm bằng chứng SePay đạt.

| Thành phần | Hiện trạng tại mốc đối chiếu | Nguồn |
|---|---|---|
| API thanh toán | Controller còn ở `payments/vnpay`; chưa có controller SePay | [payments.controller.ts](../../apps/api/src/payments/payments.controller.ts), [payments.service.ts](../../apps/api/src/payments/payments.service.ts) |
| Web checkout và kết quả | Checkout tạo đơn rồi sang trang đơn; trang kết quả vẫn gọi return của VNPay | [CheckoutPage.tsx](../../apps/web/src/pages/CheckoutPage.tsx), [PaymentResultPage.tsx](../../apps/web/src/pages/PaymentResultPage.tsx) |
| Tạo đơn, giữ tồn và hết hạn | Có code tạo đơn, giữ tồn trong transaction, hủy và giải phóng tồn | [checkout.service.ts](../../apps/api/src/orders/checkout.service.ts) |
| Trạng thái và giao dịch | Schema có ba trục trạng thái và unique theo provider/txnNo; chưa chứng minh webhook SePay sử dụng chúng | [schema.prisma](../../apps/api/prisma/schema.prisma) |
| Tài liệu QA P3 | Các ca thanh toán hiện còn viết theo VNPay, trạng thái Chưa chạy | [TEST-CASES.md](../testing/TEST-CASES.md) |

## 2. Luồng thanh toán theo thiết kế SePay

Các đường dẫn API dưới đây có tiền tố triển khai `/api`, theo [main.ts](../../apps/api/src/main.ts). Route SePay là route trong thiết kế, chưa có ở code tại mốc đối chiếu.

1. Khách đăng nhập, kiểm tra giỏ, địa chỉ và voucher. API tính lại tổng tiền; khi khách chốt, tạo đơn `PENDING_PAYMENT / UNPAID / NOT_SHIPPED`, giữ số lượng hàng trong transaction và đặt hạn `reserveExpiresAt` sau 15 phút.
2. Web yêu cầu `POST /api/payments/sepay/:orderId`. API phải kiểm tra người sở hữu đơn, trạng thái chưa trả tiền và thời hạn; lấy số tiền từ `order.total`, không nhận tổng tiền do trình duyệt tự quyết định.
3. API trả thông tin QR gồm tài khoản nhận tiền, số tiền, nội dung mã đơn và thời hạn. Web hiển thị QR để khách quét hoặc chuyển khoản; ở Test mode dùng giao dịch thử theo cấu hình nhóm.
4. Khi ghi nhận giao dịch tiền vào, SePay gửi `POST /api/payments/sepay/webhook` trực tiếp tới API công khai. Đây là trao đổi giữa hai máy chủ, không đi qua trang kết quả của khách.
5. API xác thực webhook và kiểm tra giao dịch. Với giao dịch hợp lệ, đúng số tiền và đơn còn giữ hàng, API cập nhật thanh toán `PAID`, đơn `CONFIRMED`, giảm `stock` và `reserved`, ghi log trong cùng transaction. Chỉ xác nhận đã nhận sau khi xử lý thành công; webhook lặp không được tạo tác động lần hai.
6. Trong lúc chờ, web định kỳ hỏi `GET /api/orders/:id` bằng phiên đăng nhập của chủ đơn. Khi đọc được trạng thái từ API, web hiển thị kết quả tại `/thanh-toan/ket-qua`. Trình duyệt không được gửi yêu cầu tự đánh dấu `PAID`.
7. Không có tiền vào thì không có webhook thành công. Khi quá hạn, tiến trình hết hạn hủy đơn chưa trả tiền và giải phóng giữ tồn; không tự diễn giải việc khách đóng trang là một giao dịch thất bại do SePay gửi về.

### Sơ đồ tương tác của luồng còn hạn

```mermaid
sequenceDiagram
    actor K as Khách hàng
    participant W as Web DAYORA
    participant A as NestJS API
    participant D as PostgreSQL
    participant S as SePay
    K->>W: Chọn thanh toán đơn
    W->>A: POST /api/payments/sepay/:orderId
    A->>D: Kiểm chủ đơn, tổng tiền và hạn giữ hàng
    D-->>A: Đơn hợp lệ
    A-->>W: QR, số tiền, nội dung và thời hạn
    W-->>K: Hiển thị QR
    K->>S: Chuyển khoản thử trong Test mode
    S->>A: POST /api/payments/sepay/webhook
    A->>A: Xác thực và kiểm tra giao dịch
    A->>D: Transaction cập nhật tiền, đơn, tồn và log
    D-->>A: Commit thành công
    A-->>S: HTTP 200, success true
    loop Trong khi chờ kết quả
        W->>A: GET /api/orders/:id
        A-->>W: Trạng thái đơn từ cơ sở dữ liệu
    end
    W-->>K: Hiển thị kết quả và trạng thái giao hàng
```

Sơ đồ rút gọn bỏ qua ngân hàng trung gian. Nhánh sai tiền, webhook trùng hoặc đến muộn không được hiểu là cùng thực hiện bước trừ tồn trong sơ đồ.

### Phân biệt webhook và trang kết quả

| Tiêu chí | Webhook SePay | Trình duyệt/trang kết quả |
|---|---|---|
| Bên gọi | Máy chủ SePay | Trình duyệt của khách |
| Mục đích | Xác minh và ghi nhận giao dịch | Đọc và hiển thị dữ liệu đã được API ghi |
| Quyền cập nhật thanh toán | Chỉ sau khi qua kiểm tra và transaction thành công | Không có quyền tự đổi trạng thái sang PAID |
| Khi khách đóng trang hoặc mạng chậm | API vẫn có thể nhận webhook | Hiển thị chậm hoặc chưa nhận được kết quả; cần hỏi lại API |

Thấy QR, quét QR hoặc mở được trang kết quả đều chưa chứng minh đã thanh toán. Cũng không được coi `PAID` là đã giao hàng.

## 3. Ba trục trạng thái và tình huống đến muộn

Theo [DECISIONS D06–D08](../DECISIONS.md), thiết kế giữ riêng `status`, `paymentStatus` và `shippingStatus`. Các dòng D06–D08 trong tài liệu hiện còn nhãn đề xuất; báo cáo không tự đổi chúng thành quyết định mới đã được duyệt.

| Tình huống | status | paymentStatus | shippingStatus | Tác động tồn theo thiết kế |
|---|---|---|---|---|
| Vừa tạo đơn | PENDING_PAYMENT | UNPAID | NOT_SHIPPED | Giữ hàng bằng reserved |
| Webhook hợp lệ, còn giữ hàng | CONFIRMED | PAID | NOT_SHIPPED | Giảm stock và reserved một lần |
| Hết hạn khi chưa trả tiền | CANCELLED | EXPIRED | NOT_SHIPPED | Giải phóng reserved |
| Khách hủy đơn chưa trả tiền | CANCELLED | UNPAID | NOT_SHIPPED | Giải phóng reserved |
| Tiền đến muộn, vẫn đủ tồn khả dụng | CONFIRMED | PAID | NOT_SHIPPED | Kiểm tra lại tồn và trừ hàng an toàn |
| Tiền đến muộn, không đủ tồn | CANCELLED | PAID | NOT_SHIPPED | Không tạo hàng âm; ghi nhận cần hoàn tiền thủ công |
| Giao hàng hoàn tất | COMPLETED | PAID | DELIVERED | Không trừ tồn lần nữa khi chỉ đổi trạng thái giao |

Sơ đồ sau chỉ mô tả nhánh thanh toán và giao thành công của thiết kế, không thay toàn bộ quy tắc admin/hủy/trả hàng:

```mermaid
stateDiagram-v2
    [*] --> ChoThanhToan
    state "PENDING_PAYMENT / UNPAID / NOT_SHIPPED" as ChoThanhToan
    state "CONFIRMED / PAID / NOT_SHIPPED" as DaThanhToan
    state "CANCELLED / EXPIRED / NOT_SHIPPED" as HetHan
    state "CANCELLED / PAID / NOT_SHIPPED" as ChoHoanTien
    state "CONFIRMED / PAID / PREPARING" as ChuanBi
    state "CONFIRMED / PAID / SHIPPING" as DangGiao
    state "COMPLETED / PAID / DELIVERED" as HoanTat
    ChoThanhToan --> DaThanhToan: Webhook hợp lệ
    ChoThanhToan --> HetHan: Quá hạn chưa trả tiền
    HetHan --> DaThanhToan: Tiền đến muộn, đủ tồn
    HetHan --> ChoHoanTien: Tiền đến muộn, hết tồn
    DaThanhToan --> ChuanBi: Admin chuẩn bị
    ChuanBi --> DangGiao: Admin giao hàng
    DangGiao --> HoanTat: Admin xác nhận đã giao
    HoanTat --> [*]
```

Nguồn code để reviewer đối chiếu riêng phần hiện có: [checkout.service.ts](../../apps/api/src/orders/checkout.service.ts) xử lý hết hạn; [admin-orders.service.ts](../../apps/api/src/admin-orders/admin-orders.service.ts) kiểm tra chuyển trạng thái và ghi log. Chưa chạy hai giao dịch PostgreSQL đồng thời để chứng minh nhánh SePay đến muộn hoặc tranh chấp tồn.

## 4. Xác thực và chống xử lý lặp

Phần PRJ-P3-PM-1.2 bổ sung riêng sau khi đối chiếu yêu cầu webhook SePay.

## 5. Kết quả kiểm tra và việc còn chờ

Phần PRJ-P3-PM-1.3 sẽ ghi lệnh đã chạy, kết quả thật và các ca SePay còn thiếu. Tại bước lập luồng này chưa chạy kiểm thử chức năng, chưa xác nhận SePay Test mode hoạt động xuyên suốt.

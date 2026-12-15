---
tags: [report, phase/P3, payment]
---
# Chương 3 — Thanh toán SePay và vòng đời đơn hàng

Task: PRJ-P3-PM-1 · Bước báo cáo: PRJ-P3-PM-1.3 · Người thực hiện: PM Liêm · Reviewer dự kiến: QA Ngọc (chưa ghi nhận duyệt lượt này).

## 1. Phạm vi và mốc đối chiếu

SePay là cổng thử nghiệm nhóm đã chọn theo [DECISIONS K12](../DECISIONS.md), [ARCHITECTURE mục 4.4](../ARCHITECTURE.md) và [API-CONTRACT](../API-CONTRACT.md). Báo cáo này cập nhật kết quả test suite SePay ngày **07/12/2026**, thay baseline cũ; không dùng kết quả của cổng cũ để nghiệm thu SePay.

- Mốc code/test cố định: [00865f64ab9e9bd55c78f8d055e550ec978c55c6](https://github.com/liemnguyen-work/ecommerce-dayora-project/tree/00865f64ab9e9bd55c78f8d055e550ec978c55c6).
- Bản chạy riêng được checkout từ SHA trên. Nhánh báo cáo đã đồng bộ mốc này; code ứng dụng và bảy file test được đối chiếu không có diff trước khi lập báo cáo.
- Kết quả: **7/7 file, 25/25 test đạt, 0 test thất bại, exit code 0**.
- Phạm vi: test service bằng Prisma mock, test HTTP bằng ứng dụng Nest/Supertest cục bộ. Không kết nối Supabase, không chạy seed/migration hoặc giao dịch tiền thật.
- Bằng chứng độc lập bổ sung: ảnh SePay Test mode báo Gửi thử HTTP 200/429 ms do Liêm cung cấp. Ảnh này không thay kết quả suite và chưa chứng minh đơn QA đã chuyển PAID.

| Thành phần | Mã nguồn dùng để đối chiếu |
|---|---|
| Tạo QR, kiểm chủ đơn và hạn giữ hàng | [sepay-qr.controller.ts](../../apps/api/src/payments/sepay-qr.controller.ts), [sepay-qr.service.ts](../../apps/api/src/payments/sepay-qr.service.ts) |
| Xác thực và xử lý webhook | [sepay-webhook.controller.ts](../../apps/api/src/payments/sepay-webhook.controller.ts), [sepay-webhook.service.ts](../../apps/api/src/payments/sepay-webhook.service.ts) |
| Sự kiện chưa khớp đơn | [sepay-unmatched.service.ts](../../apps/api/src/payments/sepay-unmatched.service.ts), [schema.prisma](../../apps/api/prisma/schema.prisma) |
| Hợp đồng HTTP và route | [payments-contract.spec.ts](../../apps/api/src/payments/payments-contract.spec.ts), [payments.spec.ts](../../apps/api/src/payments/payments.spec.ts) |
| Web checkout, QR và kết quả | [CheckoutPage.tsx](../../apps/web/src/pages/CheckoutPage.tsx), [PaymentResultPage.tsx](../../apps/web/src/pages/PaymentResultPage.tsx) |


## 2. Luồng thanh toán và vòng đời đơn

Các route dưới đây có tiền tố /api. Mã QR/webhook đã có ở mốc nguồn ghi trong mục 1; sơ đồ diễn giải trách nhiệm giữa trình duyệt và backend, không tự chứng nhận giao dịch ngoài hệ thống đã đạt.

1. Khách đăng nhập, kiểm tra giỏ, địa chỉ và voucher. API tính lại tổng tiền; khi khách chốt, tạo đơn `PENDING_PAYMENT / UNPAID / NOT_SHIPPED`, giữ số lượng hàng trong transaction và đặt hạn `reserveExpiresAt` sau 15 phút.
2. Web yêu cầu `POST /api/payments/sepay/:orderId`. API phải kiểm tra người sở hữu đơn, trạng thái chưa trả tiền và thời hạn; lấy số tiền từ `order.total`, không nhận tổng tiền do trình duyệt tự quyết định.
3. API trả thông tin QR gồm tài khoản nhận tiền, số tiền, nội dung mã đơn và thời hạn. Web hiển thị QR để khách quét hoặc chuyển khoản; ở Test mode dùng giao dịch thử theo cấu hình nhóm.
4. Khi ghi nhận giao dịch tiền vào, SePay gửi `POST /api/payments/sepay/webhook` trực tiếp tới API công khai. Đây là trao đổi giữa hai máy chủ, không đi qua trang kết quả của khách.
5. API xác thực webhook và kiểm tra giao dịch. Với giao dịch hợp lệ, đúng số tiền và đơn còn giữ hàng, API cập nhật thanh toán `PAID`, đơn `CONFIRMED`, giảm `stock` và `reserved`, ghi log trong cùng transaction. Chỉ xác nhận đã nhận sau khi xử lý thành công; webhook lặp không được tạo tác động lần hai.
6. Trong lúc chờ, web định kỳ hỏi `GET /api/orders/:id` bằng phiên đăng nhập của chủ đơn. Khi đọc được trạng thái từ API, web hiển thị kết quả tại `/thanh-toan/ket-qua`. Trình duyệt không được gửi yêu cầu tự đánh dấu `PAID`.
7. Không có tiền vào thì không có webhook thành công. Khi quá hạn, tiến trình hết hạn hủy đơn chưa trả tiền và giải phóng giữ tồn; không tự diễn giải việc khách đóng trang là một giao dịch thất bại do SePay gửi về.

### 2.1. Sơ đồ tương tác của luồng còn hạn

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

### 2.2. Ba trục trạng thái và tình huống đến muộn

Theo [DECISIONS D06–D08](../DECISIONS.md), thiết kế giữ riêng `status`, `paymentStatus` và `shippingStatus`. Các dòng D06–D08 trong tài liệu hiện còn nhãn đề xuất; báo cáo không tự đổi chúng thành quyết định mới đã được duyệt.

| Tình huống | status | paymentStatus | shippingStatus | Tác động tồn theo thiết kế |
|---|---|---|---|---|
| Vừa tạo đơn | PENDING_PAYMENT | UNPAID | NOT_SHIPPED | Giữ hàng bằng reserved |
| Webhook hợp lệ, còn giữ hàng | CONFIRMED | PAID | NOT_SHIPPED | Giảm stock và reserved một lần |
| Hết hạn khi chưa trả tiền | CANCELLED | EXPIRED | NOT_SHIPPED | Giải phóng reserved |
| Khách hủy đơn chưa trả tiền | CANCELLED | UNPAID | NOT_SHIPPED | Giải phóng reserved |
| Tiền đến muộn trên đơn EXPIRED, đủ tồn và điều kiện voucher | CONFIRMED | PAID | NOT_SHIPPED | Kiểm tra lại tồn và trừ hàng an toàn |
| Tiền đến muộn trên đơn EXPIRED, không đủ tồn | CANCELLED | PAID | NOT_SHIPPED | Không tạo hàng âm; ghi nhận cần hoàn tiền thủ công |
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
    HetHan --> DaThanhToan: Đủ điều kiện xác nhận lại
    HetHan --> ChoHoanTien: Tiền đến muộn, hết tồn
    DaThanhToan --> ChuanBi: Admin chuẩn bị
    ChuanBi --> DangGiao: Admin giao hàng
    DangGiao --> HoanTat: Admin xác nhận đã giao
    HoanTat --> [*]
```

Nguồn code để reviewer đối chiếu riêng phần hiện có: [checkout.service.ts](../../apps/api/src/orders/checkout.service.ts) xử lý hết hạn; [admin-orders.service.ts](../../apps/api/src/admin-orders/admin-orders.service.ts) kiểm tra chuyển trạng thái và ghi log. Chưa chạy hai giao dịch PostgreSQL đồng thời để chứng minh nhánh SePay đến muộn hoặc tranh chấp tồn.


## 3. Biên bản kết quả kiểm thử tự động — PRJ-P3-PM-1.3

### 3.1. Môi trường, cách chạy và dữ liệu gốc

| Thuộc tính | Giá trị đã kiểm tra |
|---|---|
| SHA code/test | 00865f64ab9e9bd55c78f8d055e550ec978c55c6 |
| Môi trường | Windows; Node.js v26.13.1; npm 11.20.0; Vitest 4.1.12; Prisma Client 6.19.3 |
| Thời gian thực hiện | 07/12/2026, 02:15:12–02:15:19, UTC+07; timestamp UTC gốc trong test-run.json |
| Lệnh cơ sở theo task | npm test -w api -- sepay payments |
| Cờ thu bằng chứng thêm | --reporter=verbose --reporter=json --outputFile=vitest-results.json --maxWorkers=1 |
| Chuẩn bị | Sinh Prisma Client từ schema cùng SHA; dùng dependency đã cài, lockfile không đổi; liên kết đủ dependency ở root và workspace API |
| Dữ liệu và kết nối | Fixture trong test, Prisma mock; HTTP Nest/Supertest cục bộ; không sao chép .env hoặc khóa thật, không kết nối DB dùng chung |
| Kết quả | 7 file đạt; 25 test đạt; 0 thất bại; process exit 0; Vitest báo Duration 6.63s |
| Kiểm tra thêm | npm run lint: exit 0; npm run build: exit 0. Build có cảnh báo chunk web lớn hơn 500 kB; không tự nâng dependency hoặc sửa cấu hình để bỏ cảnh báo |

Lệnh tái hiện tại cùng mốc code (chạy từ root repo sau khi đã cài dependency và sinh Prisma Client):

    npm run prisma:generate -w api
    npm test -w api -- sepay payments --reporter=verbose --reporter=json --outputFile=vitest-results.json --maxWorkers=1

Lệnh đối chiếu tính toàn vẹn, chạy trên nhánh báo cáo:

    git diff --exit-code 00865f64ab9e9bd55c78f8d055e550ec978c55c6 -- apps/api/src/payments/payments-contract.spec.ts apps/api/src/payments/payments.spec.ts apps/api/src/payments/sepay-qr-http.spec.ts apps/api/src/payments/sepay-qr.spec.ts apps/api/src/payments/sepay-unmatched.spec.ts apps/api/src/payments/sepay-webhook-http.spec.ts apps/api/src/payments/sepay-webhook.spec.ts

Kết quả đã quan sát: **exit 0, không có diff**. Đây là mốc code dùng cho lần chạy báo cáo; không tự gọi là đã có phê duyệt nghiệm thu mới của QA.

Bằng chứng đính kèm:

- [Output verbose của lần đạt](evidence/PRJ-P3-PM-1.3/vitest-output.txt) — giữ đúng tên test/kết quả; bỏ mã màu ANSI, chuẩn hóa LF và khoảng trắng cuối dòng để đọc thuận tiện.
- [JSON gốc do Vitest xuất](evidence/PRJ-P3-PM-1.3/vitest-results.json).
- [Metadata và 25 ca đã đối chiếu](evidence/PRJ-P3-PM-1.3/test-run.json).
- [Output sinh Prisma Client](evidence/PRJ-P3-PM-1.3/prisma-generate.txt), [lint](evidence/PRJ-P3-PM-1.3/lint-output.txt), [build](evidence/PRJ-P3-PM-1.3/build-output.txt).
- [Lần đầu lỗi chuẩn bị môi trường](evidence/PRJ-P3-PM-1.3/setup-attempt-1.txt): 20 test đã chạy đạt nhưng 3 suite không nạp do thiếu liên kết dependency workspace. Sau bổ sung liên kết đã chạy lại toàn bộ, không sửa source/test để đổi kết quả.
- [Manifest SHA-256](evidence/PRJ-P3-PM-1.3/manifest.json) cho các file bằng chứng.

![Bản hiển thị trích output Vitest từ lần chạy thật](evidence/PRJ-P3-PM-1.3/vitest-output-rendered.png)

Hình trên được dựng lại từ stdout của lần chạy thật để dễ đọc; không phải ảnh chụp cửa sổ Terminal. TXT/JSON là dữ liệu gốc để reviewer đối chiếu.

Lỗi Nest “database unavailable” ở cuối log là nhánh lỗi **được chủ động giả lập** trong ca HTTP kiểm trả 500; ca này đạt vì quan sát đúng 500, không phải lỗi kết nối Supabase thật. Số 25 là số ca Vitest; một số ca có nhiều assertion/request, không tách chúng thành các test mới.

### 3.2. Đối chiếu bốn tiêu chí tối thiểu

| Tiêu chí | Tên ca đúng output | Kết quả |
|---|---|---|
| Thanh toán thành công | tiền vào hợp lệ xác nhận và trừ tồn | Pass; kiểm lời gọi CONFIRMED/PAID, stock/reserved decrement và log trên mock |
| Sai khóa webhook | từ chối sai hoặc thiếu khóa trước khi ghi; sai hoặc thiếu khóa trả 401 trước khi ghi | Pass ở service và HTTP; không gọi transaction |
| Sai số tiền | sai tiền ghi đối soát, không xác nhận | Pass; không gọi cập nhật đơn/tồn, có lời gọi ghi đối soát |
| Webhook gọi lặp | webhook lặp không trừ tồn lần hai | Pass; mô phỏng unique P2002 và tìm thấy sự kiện cũ, không gọi cập nhật tồn/payment |

Các bảng dưới giữ nguyên tên ca từ JSON/verbose output; cột đầu vào và mong đợi được đối chiếu trực tiếp assertion của đúng file nguồn.


### 3.3. payments-contract.spec.ts — 1/1 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| returns the agreed QR fields for the authenticated owner | Người dùng user-1 đã xác thực; QR service trả fixture; POST /api/payments/sepay/order-1. | HTTP 201; body đúng qrUrl/accountNumber/accountName/bank/amount/content/expiresAt; gọi QR service với user-1 và order-1. | Pass (21.7 ms) | [payments-contract.spec.ts](../../apps/api/src/payments/payments-contract.spec.ts) |

### 3.4. payments.spec.ts — 2/2 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| requires a signed-in user to create a QR | POST tạo QR không có phiên đăng nhập. | HTTP 401; không gọi Prisma transaction. | Pass (19.9 ms) | [payments.spec.ts](../../apps/api/src/payments/payments.spec.ts) |
| routes webhook before the order-id route and checks its API key | POST /api/payments/sepay/webhook không có khóa xác thực. | Đi vào route webhook, trả HTTP 401; không gọi Prisma transaction. | Pass (15.5 ms) | [payments.spec.ts](../../apps/api/src/payments/payments.spec.ts) |

### 3.5. sepay-qr-http.spec.ts — 2/2 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| yêu cầu đăng nhập, đúng chủ đơn, tái sử dụng payment và từ chối đơn không hợp lệ | Lần lượt không đăng nhập, người khác, chủ đơn, gọi lại; sau đó đơn CANCELLED, PAID hoặc hết hạn; tổng tiền 120.000. | HTTP 401/404/201 tương ứng; QR đúng acc/bank/amount/des, expiry đúng đơn; chỉ tạo payment một lần; trạng thái không hợp lệ trả 409. | Pass (41.6 ms) | [sepay-qr-http.spec.ts](../../apps/api/src/payments/sepay-qr-http.spec.ts) |
| thiếu cấu hình trả 503 | Chủ đơn đã đăng nhập nhưng cấu hình số tài khoản rỗng. | HTTP 503. | Pass (2.5 ms) | [sepay-qr-http.spec.ts](../../apps/api/src/payments/sepay-qr-http.spec.ts) |

### 3.6. sepay-qr.spec.ts — 1/1 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| tạo QR cho chủ đơn, tái sử dụng payment, chặn người khác và đơn hết hạn | Chủ đơn o1, tổng 120.000, còn hạn; tạo QR hai lần; sau đó đổi người yêu cầu hoặc cho đơn hết hạn. | Đúng trường QR và query acc/bank/amount/des; một lần tạo payment; người khác nhận lỗi 404, hết hạn nhận lỗi 409. | Pass (5 ms) | [sepay-qr.spec.ts](../../apps/api/src/payments/sepay-qr.spec.ts) |

### 3.7. sepay-unmatched.spec.ts — 3/3 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| lưu sự kiện trước khi xác nhận | Ghi giao dịch giả lập txnNo 42, amount 125.000, receivedCode DH123. | Gọi tạo PaymentWebhookEvent với provider SEPAY, result UNMATCHED; trả success true sau lời gọi lưu thành công. | Pass (2.4 ms) | [sepay-unmatched.spec.ts](../../apps/api/src/payments/sepay-unmatched.spec.ts) |
| chấp nhận gửi lại sau khi xác nhận sự kiện đã tồn tại | Mock thao tác create báo P2002 và findUnique tìm thấy sự kiện cùng provider/txnNo. | Đọc lại đúng khóa unique và trả success true. | Pass (1.1 ms) | [sepay-unmatched.spec.ts](../../apps/api/src/payments/sepay-unmatched.spec.ts) |
| không báo thành công khi lưu lỗi hoặc không tìm thấy sự kiện trùng | Mock lỗi database; trường hợp khác create báo P2002 nhưng findUnique trả null. | Ném lại lỗi tương ứng; không báo success true. | Pass (1 ms) | [sepay-unmatched.spec.ts](../../apps/api/src/payments/sepay-unmatched.spec.ts) |

### 3.8. sepay-webhook-http.spec.ts — 2/2 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| sai hoặc thiếu khóa trả 401 trước khi ghi | Gửi payload tiền vào nhưng thiếu hoặc sai khóa ở header. | Cả hai request trả HTTP 401; không gọi transaction. | Pass (35.3 ms) | [sepay-webhook-http.spec.ts](../../apps/api/src/payments/sepay-webhook-http.spec.ts) |
| không có đơn trả 200 sau lưu; DB lỗi trả 500 | Khóa thử đúng, tiền vào đúng tài khoản; không có đơn; lần tiếp theo mock lưu sự kiện bị lỗi. | Lần lưu được trả HTTP 200 và body success true, có UNMATCHED/txnNo 123; lỗi lưu trả HTTP 500. | Pass (9.4 ms) | [sepay-webhook-http.spec.ts](../../apps/api/src/payments/sepay-webhook-http.spec.ts) |

### 3.9. sepay-webhook.spec.ts — 14/14 đạt

| Tên ca test (đúng output Vitest) | Đầu vào giả lập | Kết quả mong đợi | Kết quả thực tế | File test |
|---|---|---|---|---|
| từ chối sai hoặc thiếu khóa trước khi ghi | Payload mặc định: tiền vào 100.000, txn id 123; header thiếu hoặc khóa thử sai. | Lỗi status 401 ở service; không gọi transaction. | Pass (3.7 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| tiền vào hợp lệ xác nhận và trừ tồn | Khóa thử đúng; tài khoản/mã đơn khớp; đơn còn hạn, total 100.000, SKU s1 có quantity 2. | success true; yêu cầu giảm stock/reserved 2, cập nhật CONFIRMED/PAID, payment txnNo 123/status PAID và gọi ghi log. | Pass (2.7 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| sai tiền ghi đối soát, không xác nhận | Cùng fixture hợp lệ nhưng transferAmount bằng 1 thay vì total 100.000. | success true; không gọi cập nhật đơn hoặc tồn; gọi tạo payment và log đối soát. | Pass (2.2 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| không tìm thấy đơn ghi UNMATCHED; lỗi lưu không báo thành công | Mock tra đơn trả rỗng; lần khác mock tạo sự kiện ném lỗi. | Ghi UNMATCHED/txnNo 123 rồi success true khi lưu được; lỗi lưu được ném lại. | Pass (0.7 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| webhook lặp không trừ tồn lần hai | Mock tạo sự kiện báo unique P2002; tìm lại thấy sự kiện đã có. | success true; không gọi giảm tồn hoặc cập nhật payment. Đây là kịch bản unique giả lập, không phải hai giao dịch DB thật. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| bỏ qua tiền ra và sai tài khoản | Lần lượt transferType out hoặc accountNumber không khớp; khóa thử đúng. | success true; không gọi transaction. | Pass (0.4 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| đơn hủy tay giữ CANCELLED và ghi nhận PAID | Đơn CANCELLED/UNPAID nhận tiền hợp lệ. | Không gọi cập nhật tồn; cập nhật đơn vẫn CANCELLED và paymentStatus PAID. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| đơn EXPIRED còn hàng và voucher còn lượt được xác nhận | Đơn CANCELLED/EXPIRED có voucher SALE; usageLimit 10, perUserLimit 1, lượt đã dùng mock bằng 0; còn tồn. | Tạo lại voucherUsage cho đúng voucher/user/order; cập nhật CONFIRMED/PAID. | Pass (0.9 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| đơn EXPIRED hết lượt voucher giữ hủy và cần hoàn tiền | Đơn CANCELLED/EXPIRED có voucher SALE nhưng usageLimit 0. | Không tạo voucherUsage hoặc gọi cập nhật tồn; giữ CANCELLED và ghi nhận PAID. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| thiếu mã đơn lưu UNMATCHED | Payload có code/content đều rỗng. | Không gọi tra mã đơn; lưu UNMATCHED với receivedCode null. | Pass (0.5 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| nhận mã UUID bị loại dấu gạch trong nội dung | Không có code; content chứa UUID 32 ký tự không có dấu gạch. | Truy vấn mã đơn có dạng UUID được khôi phục dấu gạch đúng vị trí. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| đơn EXPIRED hết hàng giữ hủy và ghi nhận PAID | Đơn CANCELLED/EXPIRED cần 2 sản phẩm; mock stock 2, reserved 1 nên còn khả dụng 1. | Không gọi cập nhật tồn; giữ CANCELLED/PAID; ghi log có nội dung hoàn tiền thủ công. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| webhook đến sau hạn trước job hết hạn trả giữ tồn rồi xử lý thanh toán muộn | Đơn còn PENDING_PAYMENT/UNPAID nhưng reserveExpiresAt đã qua 1 giây. | Lần đầu giải phóng reserved 2, xóa voucherUsage cũ, đánh dấu payment EXPIRED và đơn CANCELLED/EXPIRED; sau đó xét lại và cuối cùng CONFIRMED/PAID. | Pass (0.6 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |
| không trả thành công nếu không thể giải phóng tồn quá hạn | Đơn quá hạn, mock cập nhật giải phóng tồn trả count 0. | Ném lỗi; không gọi cập nhật đơn hoặc payment tiếp theo. | Pass (0.8 ms) | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) |

### 3.10. Giới hạn và bằng chứng Test mode bổ sung

- Test service dùng mock để quan sát lời gọi và dữ liệu truyền vào Prisma; không chứng minh câu SQL, unique constraint, rollback hoặc hai transaction PostgreSQL thực chạy đồng thời.
- Các ca HTTP kiểm route, guard, mã HTTP và body trong ứng dụng Nest cục bộ với provider được mock/override. Ca hợp đồng QR còn mock QR service; không coi đó là kiểm toàn bộ thuật toán tạo QR.
- Ca webhook lặp giả lập lỗi unique P2002 và sự kiện đã tồn tại; không phải replay hai request qua database thật. Ca hết hạn/voucher cũng dùng dữ liệu mock.
- Lần chạy dùng Node v26.13.1, trong khi pipeline hiện khai Node 24.16.0. Không tự coi lần chạy local là CI đã đạt; CI và reviewer được đối chiếu riêng.
- [Ảnh do Liêm cung cấp](evidence/PRJ-P3-PM-1.3/sepay-testmode-http200.png) ghi SePay Gửi thử HTTP 200/429 ms trên API QA. Lần trước timeout 15 giây; health QA sau đó có HTTP 200. Chưa có response body/lịch sử gửi chi tiết hoặc mã đơn/giao dịch QA trong bộ bằng chứng hiện tại.
- Theo bàn giao Kiệt, API QA dùng SHA rút gọn 0c6eb5b và DB DAYORA-QA riêng. Đây là môi trường khác mốc suite nêu trên; không gộp hai SHA thành một lần nghiệm thu.
- Giao dịch mô phỏng trên đơn QA, đối chiếu Payment/OrderStatusLog/tồn kho và các ca đồng thời DB thật vẫn cần Kiệt, Hoàn, Ngọc phối hợp. Giữ trạng thái chưa xác minh cho các phần đó.

## 4. Xác thực, đối soát và chống xử lý lặp theo code đang kiểm thử

### 4.1. API Key và kiểm tra nghiệp vụ

Backend đọc SEPAY_WEBHOOK_KEY và so header Authorization với giá trị “Apikey ” cộng khóa bằng timingSafeEqual sau khi kiểm độ dài; thiếu/sai khóa ném UnauthorizedException trước transaction. Báo cáo không lưu khóa thật.

Sau xác thực, code bỏ qua tiền ra và tài khoản không khớp; kiểm id giao dịch và transferAmount nguyên dương, an toàn trước khi xử lý. Tiền hợp lệ phải khớp tổng tiền do server tính từ đơn. Không dùng số tiền do browser tự quyết định.

QR chỉ được tạo cho người sở hữu đơn PENDING_PAYMENT/UNPAID còn reserveExpiresAt hợp lệ; thiếu cấu hình trả 503, không đúng chủ trả 404, trạng thái/hạn không hợp lệ trả 409. QR service lấy amount/content/expiry từ đơn và tái dùng payment chưa trả nếu đã có.

### 4.2. Sự kiện giao dịch, transaction và đối soát

Trong transaction, service tạo PaymentWebhookEvent theo provider/txnNo trước khi đối chiếu mã đơn. Không khớp duy nhất một đơn thì giữ UNMATCHED. Khi xác định được đơn, code khóa dòng Order rồi đọc lại trạng thái.

- Tiền đúng, đơn còn giữ hàng: cập nhật payment, đơn CONFIRMED/PAID, giảm stock và reserved, ghi trạng thái/sự kiện.
- Sai tiền hoặc có giao dịch bổ sung cho đơn đã PAID: ghi payment/log đối soát, sự kiện RECONCILE; không tự trừ tồn hoặc xác nhận thêm.
- Khi create sự kiện gặp P2002, chỉ trả success true nếu tìm lại được sự kiện cùng provider/txnNo; lỗi lưu khác hoặc không tìm thấy sự kiện cũ được ném lại.
- Payment và OrderStatusLog giữ quan hệ tới Order; trường hợp không có đơn dùng PaymentWebhookEvent riêng theo D12, không tạo đơn giả hoặc gắn giao dịch vào đơn khác.

Đây là mô tả source và kết quả assertion mock/HTTP đã chạy. Không dùng sự hiện diện của transaction/FOR UPDATE trong source làm bằng chứng DB thật đã xử lý đúng.

### 4.3. Thanh toán đến muộn theo D07

Đơn quá hạn nhưng job chưa chạy được đưa qua bước hết hạn/giải phóng giữ hàng trong cùng luồng xử lý. Nếu không giải phóng được thì ném lỗi, không báo thành công. Đơn EXPIRED được kiểm lại tồn khả dụng và lượt voucher; còn điều kiện thì xác nhận, không còn điều kiện thì giữ CANCELLED/PAID và ghi cần hoàn tiền thủ công. Đơn khách hủy tay không tự sống lại.

Các nhánh này có ca mock tương ứng trong mục 3.9; chưa chứng minh đã có hoàn tiền tự động, transaction PostgreSQL đồng thời hoặc quy trình vận hành ngoài hệ thống.

## 5. Kết luận bước .3 và công việc tiếp theo

Báo cáo đã dẫn đủ bốn nhóm yêu cầu của PRJ-P3-PM-1.3 từ **test suite SePay**, cùng QR/HTTP/unmatched/các nhánh đến muộn: **25/25 ca đạt ở SHA 00865f64ab9e9bd55c78f8d055e550ec978c55c6**. Bảng có tên ca đúng output, đầu vào, mong đợi, thực tế và link file test; kèm TXT/JSON, mốc chạy và dữ liệu để kiểm lại.

Đủ cơ sở nộp bằng chứng cho bước ghi kết quả test suite sau khi commit/push. Việc review PR, CI trên head mới và nghiệm thu toàn luồng QA được ghi riêng, không tự đánh dấu đã đạt. Không cần gọi ảnh Gửi thử là giao dịch thanh toán hoàn chỉnh để đáp ứng bước này.

| Công việc còn chờ ngoài kết quả suite này | Người phối hợp | Bằng chứng cần nhận |
|---|---|---|
| Response body/lịch sử gửi và log webhook QA | Kiệt, Liêm | Thời gian, mã HTTP, body đã che bí mật và log Render tương ứng |
| Giao dịch mô phỏng gắn đơn QA | Hoàn, Kiệt, Ngọc | SHA deploy, mã đơn/giao dịch thử, trạng thái và tồn trước/sau |
| Đồng thời/rollback PostgreSQL của thanh toán | Hoàn, Châu, Ngọc | Lệnh, môi trường cô lập, snapshot và tác động transaction thật |
| Review báo cáo và CI PR | Ngọc, Liêm | Nhận xét reviewer độc lập và check đúng head |

Bước PRJ-P3-PM-1.4 kiểm tra kiến thức không bắt buộc theo cập nhật task đã được Liêm cung cấp. Không tự viết câu trả lời cá nhân hoặc ghi reviewer đã hỏi/đã đạt.

Nhật ký lượt thực hiện: [LIEM-20261207-P3TEST-C8N-002](../ai-logs/liem.md#p3--liem-20261207-p3test-c8n-002).

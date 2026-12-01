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

## 4. Xác thực và chống xử lý lặp

Phần này giải thích yêu cầu của [ARCHITECTURE 4.4](../ARCHITECTURE.md), không xác nhận backend SePay đã thực hiện các bước dưới đây. Code tại mốc đối chiếu vẫn xác thực IPN VNPay; không đổi tên IPN thành webhook rồi coi như đã chuyển cổng.

### 4.1. Xác thực nguồn gửi

Webhook dự kiến nhận header `Authorization: Apikey <khóa>` và đối chiếu với `SEPAY_WEBHOOK_KEY` chỉ lưu tại API. Không ghi giá trị khóa vào báo cáo, Git, web, ảnh hoặc log.

API phải từ chối header thiếu, sai kiểu xác thực hoặc sai khóa bằng HTTP 401, không cập nhật dữ liệu. Việc biết URL webhook không chứng minh người gửi là SePay. Theo thiết kế nhóm, khóa được so bằng `timingSafeEqual`: chuyển thành hai vùng byte có cùng độ dài trước khi gọi; độ dài khác thì từ chối an toàn, tránh lỗi do hàm yêu cầu hai đầu vào cùng kích thước. Đây là kiểm tra bí mật dùng chung, **không phải chữ ký HMAC của payload**. Cần HTTPS khi triển khai để bảo vệ header và nội dung trên đường truyền.

### 4.2. Kiểm tra nghiệp vụ sau khi xác thực

| Kiểm tra | Ý nghĩa và kết quả yêu cầu |
|---|---|
| `transferType` | Chỉ ghi nhận giao dịch tiền vào có giá trị `in`; không lấy tiền ra làm thanh toán |
| Số tài khoản | Khớp `SEPAY_ACCOUNT_NUMBER` đã cấu hình; khóa đúng không thay thế kiểm tra người nhận |
| Mã đơn | Đọc theo quy tắc nhóm từ `content` hoặc `code`, tra đúng đơn trong DB; không tự tạo đơn từ webhook lạ |
| Số tiền | Khớp `order.total` do server tính; ví dụ tổng 500.000 đồng thì đối chiếu 500.000, không tái dùng phép nhân 100 của VNPay |
| Trạng thái và giữ tồn | Phân biệt đơn còn hạn, đã trả tiền, đã hủy hoặc hết hạn; tiền đến muộn đi theo D07, không xác nhận tất cả đơn bằng một nhánh |
| Mã giao dịch `id` | Có mã hợp lệ để lưu vào `Payment.txnNo` và phát hiện giao dịch đã xử lý |

Sai số tiền, kể cả thừa: theo kiến trúc hiện hành, không tự chuyển đơn sang PAID; ghi Payment và OrderStatusLog phục vụ đối soát, trả HTTP 200 sau khi ghi nhận xử lý thành công để tránh gửi lại vô hạn. HTTP 200 chỉ là đã tiếp nhận/xử lý thông báo, **không đồng nghĩa đơn đã thanh toán thành công**. Backend/QA còn cần xác nhận cấu trúc lưu và kết quả cụ thể cho từng ca không hợp lệ khác; báo cáo không tự đặt thêm mã lỗi.

### 4.3. Transaction và chống webhook lặp

SePay có thể gửi lại thông báo khi chưa nhận phản hồi thành công. Mất mạng còn có thể xảy ra sau khi API đã commit nhưng trước khi SePay nhận được HTTP 200. Vì vậy, xử lý cùng một giao dịch nhiều lần phải có tác động nghiệp vụ như xử lý một lần.

1. Dùng mã giao dịch SePay `id` làm `txnNo` cùng provider SePay. [Schema hiện có](../../apps/api/prisma/schema.prisma) đặt `@@unique([provider, txnNo])`; không chỉ chống lặp theo mã đơn vì một đơn có thể nhận nhiều giao dịch khác nhau cần đối soát.
2. Trong transaction, khóa dòng đơn bằng `SELECT ... FOR UPDATE`, đọc lại trạng thái và xác định giao dịch đã xử lý hay chưa. Chỉ một lần được ghi nhận thanh toán, thay đổi trạng thái, trừ tồn và ghi log thành công.
3. Nếu cùng mã giao dịch đã được xử lý hợp lệ, trả HTTP 200 mà không trừ stock/reserved hoặc ghi nhận tiền lần hai. Việc kiểm tra rồi ghi ở hai thao tác rời nhau chưa đủ chống hai webhook đồng thời; unique và transaction phải cùng bảo vệ.
4. Nếu có tranh chấp unique hoặc lỗi DB, phải rollback và xử lý dựa trên trạng thái đã lưu. Không nuốt mọi lỗi rồi trả thành công; cần test chứng minh không mất giao dịch và không phát sinh tác động một phần.

Đơn còn giữ hàng: giảm `stock` và `reserved` một lần. Theo yêu cầu backend PRJ-P3-BD1-SEPAY được đối chiếu ngày 01/12/2026, chỉ đơn hết hạn có `paymentStatus = EXPIRED` mới được xét xác nhận lại khi tiền đến muộn: kiểm tồn khả dụng và xử lý lại VoucherUsage theo phương án ghi rõ trong PR; đủ điều kiện thì xác nhận, nếu không thì ghi nhận đã nhận tiền và cần đối soát/hoàn thủ công. Đơn khách đã hủy tay (`CANCELLED / UNPAID`) không được tự sống lại: giữ CANCELLED, ghi PAID và log cần hoàn tiền thủ công khi nhận giao dịch hợp lệ. Không tự tuyên bố đã hoàn tiền hoặc đã có API hoàn tiền.

### 4.4. Giới hạn kiểm chứng

Khóa Apikey đúng chỉ xác thực nguồn gửi theo cơ chế nhóm chọn; vẫn phải kiểm tra tài khoản, đơn, tiền và trùng giao dịch. Unique trong schema không chứng minh toàn bộ giải thuật SePay đã chạy. Cần ca kiểm thử sai khóa, sai tiền, webhook lặp và hai yêu cầu đồng thời trên PostgreSQL để kiểm chứng triển khai; test mock không chứng minh khóa dòng hoặc rollback thật.

## 5. Kết quả kiểm tra và việc còn chờ

### 5.1. Kiểm tra thực sự đã chạy ngày 01/12/2026

Mã nguồn và test dùng mốc `9a0c51ca3648110a4d348311d153c2069a44976a`; nhánh báo cáo chỉ thay đổi tài liệu và nhật ký Liêm. Lệnh chạy từ gốc repo nhóm.

| Kiểm tra | Kết quả quan sát | Giới hạn |
|---|---|---|
| `npm test -w api -- payments sepay` — lần đầu | Thoát 1: thiếu `src/generated/prisma/client.js`; 8 ca lỗi và một suite không nạp được | Lỗi chuẩn bị môi trường, chưa đánh giá được nghiệp vụ |
| `npm run build` | Thoát 0; prebuild sinh Prisma Client, sau đó API và web build thành công | Có cảnh báo chunk web lớn hơn 500 kB; không chạy migration hoặc ghi database |
| `npm test -w api -- payments sepay` — chạy lại sau build | Thoát 0: **3 file, 13/13 ca đạt** | Cả ba file ở module VNPay; không có test SePay |
| `npm run lint` | Thoát 0 cho API và web | Kiểm tra tĩnh, không chứng minh thanh toán chạy thực tế |
| Phân tích hai sơ đồ bằng Mermaid trong môi trường DOM tạm | Sequence và stateDiagram đều parse thành công | Kiểm cú pháp, chưa xác nhận hình hiển thị trên mọi trình đọc Markdown |

Ba file thực sự được Vitest chạy là [payments.spec.ts](../../apps/api/src/payments/payments.spec.ts) (8 ca), [payments-contract.spec.ts](../../apps/api/src/payments/payments-contract.spec.ts) (2 ca) và [vnpay.spec.ts](../../apps/api/src/payments/vnpay.spec.ts) (3 ca). Lệnh có từ `sepay` nhưng vẫn chọn các file nằm trong thư mục `payments`; **13 ca đạt không phải kết quả kiểm thử SePay**.

| Minh chứng hiện có của VNPay | Kết quả chạy lại | Điều không được suy ra |
|---|---|---|
| Thành công xác nhận đơn và giảm tồn, IPN lặp không trừ lần hai | Ca tương ứng trong payments.spec.ts đạt | Webhook SePay cũng xử lý đúng |
| Sai chữ ký, không truy cập DB | Ca tương ứng trong payments.spec.ts đạt | Xác thực Apikey của SePay đã được kiểm thử |
| Sai tiền, không cập nhật đơn | Ca tương ứng trong payments.spec.ts đạt | SePay đã ghi đối soát và trả HTTP 200 theo thiết kế mới |
| Return không ghi nhận thanh toán; route tạo thanh toán có guard | Ca service/HTTP tương ứng đạt | Web đã có QR/polling hoặc người dùng đã thanh toán thật |

Test service dùng Prisma mock và fixture trong bộ nhớ; test HTTP dùng ứng dụng Nest thử cùng Prisma mock. Không có kết nối PostgreSQL thật trong các ca này, không có giao dịch Test mode SePay gọi về API công khai. Các ca này không chứng minh khóa dòng, unique hoặc rollback của DB khi chạy đồng thời.

### 5.2. Ca SePay cần có bằng chứng trước khi chốt bước 3

Bảng sau là **kế hoạch đối chiếu theo yêu cầu**, không phải kết quả đã chạy hoặc mã ca QA đã duyệt.

| Tình huống | Kết quả cần kiểm chứng theo thiết kế | Kết quả SePay hiện tại |
|---|---|---|
| Đúng khóa, tiền vào đúng tài khoản/mã đơn/số tiền, còn giữ hàng | PAID/CONFIRMED, stock và reserved giảm một lần, có log, HTTP 200 | Chưa chạy; chưa có route/test SePay ở mốc nguồn |
| Sai khóa Apikey | HTTP 401; không cập nhật đơn, tiền hoặc tồn | Chưa chạy |
| Sai số tiền dù khóa đúng | Không tự xác nhận PAID; ghi đối soát Payment/OrderStatusLog, HTTP 200 sau xử lý | Chưa chạy |
| Cùng id giao dịch gửi lại | HTTP 200; không ghi tiền, trừ tồn hoặc ghi log thành công lần hai | Chưa chạy |
| Tiền ra, sai tài khoản hoặc không tìm thấy mã đơn | Không ghi nhận thanh toán nhầm; backend/QA thống nhất phản hồi cho từng trường hợp | Chưa chạy |
| Tiền đến sau hết hạn | Còn tồn: xác nhận an toàn; hết tồn: CANCELLED/PAID, cần hoàn thủ công | Chưa chạy |
| Hai webhook đồng thời trên PostgreSQL | Unique/khóa dòng/transaction ngăn xử lý trùng hoặc cập nhật một phần | Chưa chạy trên DB thật |

Khi có backend và QA, bổ sung tên ca, commit code/test, lệnh chạy, thời gian, kết quả trước/sau và mức kiểm thử (mock, DB hay toàn luồng). Không đưa khóa, chuỗi kết nối hoặc dữ liệu cá nhân thật vào minh chứng.

### 5.3. Việc còn chờ và trạng thái bàn giao

| Phần việc | Phụ trách | Cần bổ sung |
|---|---|---|
| Backend SePay | Hoàn, PRJ-P3-BD1-SEPAY | Merge/deploy route QR/webhook, xác thực và lưu giao dịch, test SePay |
| Giao diện SePay | Thành, PRJ-P3-FD1-SEPAY | QR, hỏi trạng thái đơn và trang kết quả dựa trên dữ liệu API |
| Môi trường Test mode và webhook công khai | Kiệt, PRJ-P3-DO-SEPAY | Cấu hình nhận thông báo, chạy và lưu minh chứng giao dịch thử; API health 200 riêng lẻ chưa chứng minh thanh toán |
| Ca kiểm thử SePay | Ngọc, PRJ-P3-QA-SEPAY | Thay ca VNPay cũ bằng ca SePay và xác nhận kết quả thực chạy |
| Báo cáo bước 3 | Liêm, PRJ-P3-PM-1.3 | Nhận/đối chiếu minh chứng trên, thay trạng thái Chưa chạy bằng kết quả có căn cứ |

Lần đối chiếu cập nhật ngày 01/12/2026: main repo nhóm là 9a0c51c; PR mở gồm 744 (báo cáo PM) và 745 (ca kiểm thử QA), chưa thấy PR backend SePay mở. Đây là ảnh chụp trạng thái lúc kiểm tra, không phải xác nhận các thành viên chưa làm trên máy riêng. Thông tin Render/Test mode do Kiệt cung cấp được ghi riêng ở mục 5.5.

**Kết luận phạm vi PM:** Bước 1 đã có mô tả luồng, sơ đồ và nguồn; bước 2 đã có giải thích xác thực/chống trùng, chờ reviewer đối chiếu. Bước 3 mới ghi nhận hiện trạng và kiểm tra VNPay, **chưa đạt tiêu chí dẫn chứng thành công/sai Apikey/sai tiền của SePay**. Chưa đóng task cha hoặc tuyên bố toàn P3 hoàn tất.

Bước PRJ-P3-PM-1.4 kiểm tra kiến thức là không bắt buộc theo cập nhật ngày 26/11/2026 được Liêm cung cấp và đã đối chiếu lại. Không tạo câu trả lời cá nhân hoặc tự ghi reviewer đã hỏi/đã đạt. Liêm có thể tự ôn riêng trước buổi bảo vệ.


### 5.4. Giao dịch chưa tìm thấy đơn — phương án PM chốt ngày 01/12/2026

Ngày 01/12/2026, Liêm chuyển câu hỏi của Hoàn: yêu cầu lưu Payment và OrderStatusLog cho giao dịch không tìm thấy đơn mâu thuẫn với yêu cầu giữ nguyên schema. Kiểm tra schema hiện có cho thấy cả hai model đều có orderId bắt buộc và quan hệ tới Order; không có bảng webhook/audit độc lập để lưu trường hợp này. Ngọc phản hồi giữ SePay ở trạng thái Chưa chạy, chờ link PR/nhánh và SHA backend để kiểm trên đúng phiên bản.

**PM Liêm đã chốt phương án bảng riêng ngày 01/12/2026**, xem [DECISIONS D12](../DECISIONS.md): thêm PaymentWebhookEvent để lưu bền vững thông báo đã xác thực nhưng chưa đối chiếu được đơn; giữ nguyên ràng buộc bắt buộc của Payment và OrderStatusLog. Đây là thay đổi bổ sung schema, không còn là yêu cầu giữ nguyên toàn bộ schema; Hoàn triển khai, Châu review model/migration/hợp đồng trước merge. Không tạo đơn giả, không gắn giao dịch vào đơn khác và không tự đổi orderId của hai bảng hiện có thành nullable. Chưa xác nhận schema/code đã triển khai.

| Nội dung | Quy tắc theo phương án PM chốt |
|---|---|
| Dữ liệu tối thiểu | provider, txnNo từ id SePay, số tiền, mã đơn nhận được, thời điểm nhận, kết quả UNMATCHED và lý do. Nếu có orderId thì cho phép rỗng ở bảng sự kiện mới; không lưu khóa Authorization |
| Chống trùng | Unique theo provider/txnNo; gửi lại cùng giao dịch đã lưu không tạo bản ghi hoặc tác động nghiệp vụ lần hai |
| Chưa tìm thấy đơn | Sau khi xác thực khóa, loại giao dịch, tài khoản và dữ liệu bắt buộc: lưu sự kiện UNMATCHED; không tạo Payment/OrderStatusLog, không đổi đơn hoặc tồn |
| Phản hồi webhook | Chỉ trả HTTP 200 success true sau khi lưu thành công; lỗi lưu/DB trả lỗi máy chủ để bên gửi có thể thử lại; không trả thành công khi mất thông tin đối soát |
| Sai khóa | Giữ HTTP 401, không ghi dữ liệu nghiệp vụ |
| Có đơn nhưng lệch tiền | Tiếp tục quy tắc đối soát Payment/OrderStatusLog của thiết kế hiện hành, không tự đánh dấu PAID |
| Đối soát về sau | Giữ bản ghi chưa khớp để xử lý có kiểm soát; không tự gắn đơn hoặc tự chạy lại thanh toán khi mã đơn xuất hiện về sau. Giao diện đối soát và thao tác hoàn tiền chưa thuộc đề xuất triển khai này |

Phần việc tiếp theo: Hoàn/Châu thống nhất model, migration và cách sinh lại hợp đồng; Hoàn bổ sung test không có đơn, gửi lặp và lưu DB lỗi bên cạnh ba ca nghiệm thu PM tối thiểu. Ngọc chạy đúng SHA backend và ghi rõ mock/DB/Test mode. Liêm cập nhật báo cáo từ kết quả đã xác minh. Đã cập nhật D12, kiến trúc và phần bổ sung viết tay của API-CONTRACT; chưa đổi schema, migration hoặc backend, chưa có kết quả kiểm thử SePay.

Kiệt cần kiểm tra/bật gửi lại khi API trả status ngoài 2xx: SePay không tự retry mọi trường hợp 5xx nếu tùy chọn chưa bật. HTTP 200 có success true dùng sau khi đã lưu/xử lý; chi tiết theo [tài liệu webhook SePay](https://docs.sepay.vn/tich-hop-webhooks.html). Cấu hình này mới được nêu để phối hợp, chưa xác nhận đã bật trên tài khoản nhóm.


### 5.5. Cập nhật môi trường do Kiệt cung cấp — 01/12/2026

Nguồn là phản hồi Kiệt do Liêm chuyển; chưa phải kết quả AI kiểm tra dashboard hoặc nghiệm thu giao dịch. Chi tiết bàn giao ở [RUNBOOK](../RUNBOOK.md).

| Hạng mục | Kết quả đã báo | Giới hạn |
|---|---|---|
| Backend | SePay chưa trên main/chưa deploy | Chưa có bằng chứng route SePay chạy công khai |
| Render | Live tại commit 60b7066; health 200 ngày 01/12 | Không chứng minh thanh toán hoặc webhook hoạt động |
| Webhook | Dự kiến POST https://ecommerce-dayora-project.onrender.com/api/payments/sepay/webhook | Chưa khai trong Test mode; chưa xác nhận endpoint nhận được thông báo |
| Cấu hình API | Bốn biến SEPAY_* chưa có trên service theo Kiệt | Chưa xác nhận khóa/tài khoản nhận tiền đã cấu hình; không ghi giá trị bí mật |
| Giao dịch Test mode | Chưa có kết quả thử | Giữ Chưa chạy |
| Test mock SePay | Hoàn/Ngọc có thể chạy trên nhánh backend khi code/test sẵn sàng | Cần PR/nhánh và SHA backend; không ghi đạt khi chưa có output, không thay bằng 13 ca VNPay cũ |

Việc tiếp theo: Hoàn/Châu hoàn thiện backend và migration theo D12; Ngọc kiểm đúng SHA và báo mức kiểm thử; Kiệt chuẩn bị cấu hình, deploy sau merge rồi phối hợp khai webhook/chạy Test mode. Bước .3 chỉ cập nhật khi có bằng chứng tương ứng; các kết quả mock, DB và toàn luồng được tách rõ, không tự đánh dấu môi trường công khai đã đạt.

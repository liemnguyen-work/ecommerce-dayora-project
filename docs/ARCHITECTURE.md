---
tags: [architecture]
---
# ARCHITECTURE — Kiến trúc DAYORA (khung)

File khung. Nhóm điền dần theo phase; phần chưa làm ghi "chưa có". Người cập nhật chính: DO Kiệt (triển khai), BD2 Châu (dữ liệu), BD1 Hoàn (API khách), FD1 Thành (web). Quyết định nền: [DECISIONS](DECISIONS.md) K01–K07.

## 1. Sơ đồ tổng thể
Kiến trúc đích theo quyết định K12 ngày 26/11/2026. Đây là mô tả tích hợp, chưa xác nhận code và môi trường triển khai đã chuyển xong.

```mermaid
flowchart LR
  B[Trình duyệt React] --> A[NestJS API]
  A --> D[(PostgreSQL Supabase)]
  A -- QR và nội dung chuyển khoản --> B
  B -. Khách quét QR .-> N[Ngân hàng]
  N --> S[SePay]
  S -- Webhook POST --> A
```

## 2. Cấu trúc thư mục
<!-- apps/web, apps/api, các module chính. -->
chưa có

## 3. Dữ liệu
### 3.1 ERD
chưa có
### 3.2 Bảng ánh xạ trạng thái
<!-- Trạng thái nghiệp vụ → trường trong schema (xem PITFALLS B3). -->
| Trạng thái nghiệp vụ | Trường | Giá trị |
|---|---|---|
| | | |

## 4. Luồng chính (sequence)
### 4.1 Đăng ký, đăng nhập
chưa có
### 4.2 Đăng nhập bên thứ ba (nếu làm)
chưa có
### 4.3 Catalog, bộ lọc
chưa có
### 4.4. Thanh toán SePay (chuyển khoản QR)
Từ 26/11/2026 nhóm thay VNPay bằng SePay (lý do và phương án đã loại: [DECISIONS](DECISIONS.md) K12). Khách quét mã VietQR, SePay thấy tiền vào tài khoản ngân hàng của shop rồi gọi webhook về API.
```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant DB as DB
  participant N as Ngân hàng
  participant S as SePay
  W->>A: POST /payments/sepay/:orderId
  A->>DB: đơn còn PENDING_PAYMENT, UNPAID, chưa hết hạn?
  A-->>W: QR (số tài khoản, số tiền = order.total, nội dung = order.code, hạn = reserveExpiresAt)
  W->>N: khách quét QR và chuyển khoản
  N->>S: tiền vào tài khoản
  S->>A: POST /payments/sepay/webhook (header Authorization: Apikey ...)
  A->>A: kiểm khóa, tiền vào, số tài khoản, mã đơn trong nội dung, số tiền, id đã xử lý chưa
  A->>DB: transaction: PAID + CONFIRMED, stock -= qty, reserved -= qty
  A-->>S: 200 {"success": true}
  W->>A: hỏi lại GET /orders/:id mỗi vài giây, thấy PAID thì sang /thanh-toan/ket-qua
```
- **Chỉ webhook** được đánh dấu PAID. Trình duyệt chỉ hỏi trạng thái đơn, không ghi gì.
- Webhook xác thực bằng khóa `SEPAY_WEBHOOK_KEY` gửi qua header `Authorization: Apikey <khóa>`, so sánh bằng `timingSafeEqual`. Khóa chỉ nằm ở API, không đưa vào web hay git. Sai khóa trả 401, không ghi gì.
- Chỉ xử lý giao dịch `transferType = "in"` vào đúng `SEPAY_ACCOUNT_NUMBER`. Mã đơn lấy từ nội dung chuyển khoản (`content`) hoặc trường `code`.
- Chống trùng: `Payment.txnNo` lưu `id` giao dịch của SePay, `@@unique([provider, txnNo])`. SePay gửi lại cùng `id` thì trả 200, không trừ tồn lần hai. Khóa dòng đơn bằng `SELECT ... FOR UPDATE` như trước.
- SePay không có kết quả "thất bại": khách không chuyển khoản thì không có webhook. Đơn hết hạn 15 phút vẫn do tiến trình hết hạn xử lý (mục 4.3).
- Số tiền khác `order.total` (thiếu hoặc thừa): không tự xác nhận. Ghi `Payment` + `OrderStatusLog` để admin đối soát, vẫn trả 200 để SePay không gửi lại mãi. Chuyển khoản đúng số tiền nhưng đến sau khi đơn hết hạn: theo [DECISIONS](DECISIONS.md) D07.
- **Đối soát chưa tìm thấy đơn (D12, PM Liêm chốt 01/12/2026):** thêm `PaymentWebhookEvent` để lưu giao dịch đã xác thực, đúng chiều tiền vào và đúng tài khoản nhưng chưa khớp đơn. Lưu `provider`, `txnNo = String(id)`, số tiền, mã đơn nhận được, thời điểm và kết quả `UNMATCHED`; khóa Authorization không được lưu. `orderId` chỉ có thể rỗng ở bảng sự kiện mới, không nới ràng buộc của `Payment`/`OrderStatusLog`. Không tạo hai bản ghi gắn đơn khi không có đơn thật. Unique `(provider, txnNo)` chống gửi lặp; chỉ trả 200 `{ "success": true }` sau khi lưu bền vững. Lỗi lưu trả 5xx; bản ghi đã lưu chưa khớp không tự kích hoạt thanh toán về sau. Đây là thiết kế được chốt, chưa xác nhận schema/backend đã triển khai.
- **Gửi lại khi API lỗi:** DO kiểm tra/bật tùy chọn gửi lại khi HTTP status ngoài 200–299; không mặc định 5xx luôn được SePay tự gửi lại. Xem [tài liệu webhook SePay](https://docs.sepay.vn/tich-hop-webhooks.html). Không coi nhật ký tạm của máy chủ là bản ghi đối soát bền vững.
- Webhook URL khai ở my.sepay.vn (Test mode khi phát triển; SePay chấp nhận cả URL HTTP). Cần URL API công khai, phối hợp DO triển khai và ghi kết quả ở RUNBOOK.

### 4.5 Giỏ, preview, tạo đơn, giữ tồn
chưa có
### 4.6 Kit Builder
chưa có

## 5. API
| Method | Đường dẫn | Quyền | Mô tả | Module |
|---|---|---|---|---|
| | | | | |

## 6. Bảo mật
<!-- Cookie, CORS, header, rate limit, kiểm chủ sở hữu, guard admin. -->
chưa có

## 7. Triển khai và biến môi trường
| Biến | Ở đâu | Ý nghĩa | Bí mật? |
|---|---|---|---|
| | | | |

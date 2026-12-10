---
tags: [phase/P3, role/BD1, guide]
member: Hoàn
role: BD1
phase: P3
dates: "18/11 – 24/11/2026"
---

> **Cập nhật 11/12/2026 — K12:** Hướng dẫn dùng SePay Test mode, xác thực Apikey và webhook. Xem [route hiện hành](../../ROUTES-AND-OWNERSHIP.md) và ARCHITECTURE mục 4.4. Đã đổi cổng; kết quả kiểm thử luồng trước đây không chứng minh SePay đã đạt.

# P3 · BD1 Hoàn — Backend 1 — khách hàng và giao dịch

> [!NOTE] Phase: [P3-OVERVIEW](../P3-OVERVIEW.md) (18/11 – 24/11/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/hoan.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** SePay Test mode: QR chuyển khoản, webhook đúng/sai khóa, sai số tiền, gửi lặp và đến muộn; trạng thái đơn 3 trục; quản trị đơn, theo dõi và đánh giá sau mua.

## 1. Việc của bạn trong phase này
- [ ] `POST /payments/sepay/:orderId`: chủ đơn lấy QR, số tiền và nội dung; kiểm tra quyền, trạng thái đơn và thời hạn giữ hàng.
- [ ] `POST /payments/sepay/webhook`: kiểm Apikey, tài khoản nhận, chiều tiền, mã đơn và số tiền; xử lý transaction/idempotency theo K12/D12.
- [ ] Web đọc `GET /orders/:id` để biết trạng thái sau webhook; không có callback trả về cổng thanh toán dùng để ghi DB.
- [ ] Tự làm + commit: API review (D05)

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-BD1-Hoan-P3](../../../docs/learning/BD1-Hoan/LP-BD1-Hoan-P3.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là sepay-qr.service.ts và sepay-webhook.service.ts của DAYORA:
<dán code, KHÔNG dán khóa>
Giải thích xác thực Authorization Apikey, kiểm dữ liệu và transaction. Vì sao web hỏi lại trạng thái thay vì tự đánh dấu đã thanh toán?
Webhook cùng ID gửi 2 lần hoặc đồng thời thì phần nào ngăn trừ tồn hai lần? Hỏi tôi 3 câu.
```

## 2. File/thư mục bạn phụ trách
- `apps/api/src/payments/sepay-qr.controller.ts`, `apps/api/src/payments/sepay-qr.service.ts`.
- `apps/api/src/payments/sepay-webhook.controller.ts`, `apps/api/src/payments/sepay-webhook.service.ts`.
- Test tương ứng trong `apps/api/src/payments/`; `apps/api/src/reviews/` cho đánh giá sau mua.
- Chỉ đọc `apps/api/src/orders/orders.controller.ts` để đối chiếu API trạng thái; phối hợp BD2 khi đổi schema/migration hoặc chuyển trạng thái.

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Xác thực khóa webhook và HTTPS | Chống yêu cầu giả, không lộ khóa | [Luồng SePay](../../../docs/ARCHITECTURE.md) | Giải thích vì sao khóa chỉ ở SePay/backend, không ở web |
| 2 | Payload/HTTP SePay và đối soát | Kiểm đúng tài khoản, chiều tiền, mã đơn, số tiền | [Hợp đồng](../../../docs/API-CONTRACT.md) | HTTP 200 chưa đủ để kết luận PAID |
| 3 | Idempotency qua unique (provider, txnNo) | Webhook gửi lặp | [Tài liệu](https://www.postgresql.org/docs/current/tutorial-transactions.html) | Giải thích vì sao lần 2 không cập nhật |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Hoàn, vai trò Backend 1 — khách hàng và giao dịch trong dự án DAYORA
(website bán đồ picnic trong ngày, đồ án môn Phát triển ứng dụng TMĐT - UEH).
Stack: React + TypeScript + Tailwind (frontend), NestJS + Prisma + PostgreSQL Supabase (backend), SePay Test mode.
Tôi chưa có nền tảng lập trình. Phase hiện tại: P3 - Thanh toán SePay, đơn hàng, tồn kho, đánh giá.
Việc của tôi: <dán mục 1 ở trên>.
Quy tắc: giải thích đơn giản, có ví dụ đời thường; mỗi lần chỉ dạy một ý; hỏi lại để kiểm tra tôi hiểu;
không viết code thay tôi khi tôi chưa yêu cầu; nếu không chắc thì nói không chắc.
Bắt đầu bằng việc hỏi tôi đã biết gì về <chủ đề đầu tiên ở mục 3>.
```

### 2. Hiểu code trước khi commit hoặc review
```text
Đây là diff/đoạn code của task <mã task> trong dự án DAYORA:
<dán diff hoặc file>
1) Tóm tắt code làm gì trong 3 câu.
2) Giải thích từng khối, như cho người mới.
3) Chỉ ra 2 chỗ có thể sai hoặc thiếu kiểm tra.
4) Hỏi tôi 3 câu; chỉ khi tôi trả lời đúng mới coi như tôi đã hiểu.
```

### 3. Hiểu webhook handler
```text
Đây là sepay-webhook.service.ts:
<dán>
Đi qua ca đúng dữ liệu, sai khóa, sai tài khoản/chiều tiền, sai tiền, lặp và đến muộn. Với mỗi ca chỉ dòng xử lý, HTTP và thay đổi Order/Payment/PaymentWebhookEvent/stock/reserved; không coi HTTP 200 là bằng chứng đơn đã PAID.
```

### 4. Luyện sửa nâng cao: thay đổi API integration
```text
GV yêu cầu kiểm tra đơn hết hạn 15 phút không còn lấy QR mới. Hướng dẫn tôi đọc sepay-qr.service.ts, viết test thời hạn/ quyền chủ đơn và giải thích webhook đến muộn theo D07. Để tôi tự làm.
```

### 5. Luyện bảo vệ (cuối phase)
```text
Đóng vai giảng viên chấm đồ án. Dựa trên phần tôi phụ trách ở phase P3 (<dán mục 1 và file ở mục 2>),
hỏi tôi 5 câu, mỗi câu tôi trả lời trong 20 giây. Sau đó ra 1 yêu cầu sửa code đơn giản
và 1 yêu cầu nâng cao đúng kiểu GV (thêm field, thêm filter, đổi business rule, sửa lỗi Service...).
Chấm và chỉ ra chỗ tôi cần học thêm.
```

### 6. Ghi nhật ký AI sau buổi làm việc
```text
Dựa trên cuộc trò chuyện này, soạn một mục nhật ký theo mẫu docs/ai-logs/TEMPLATE.md của nhóm.
Chỉ dùng thông tin có trong cuộc trò chuyện. Không tự điền Phản biện, Quyết định của nhóm, Người kiểm tra: để trống ghi "<tự điền>".
<dán mẫu từ docs/ai-logs/TEMPLATE.md>
```
Sau đó **tự viết** các phần còn trống bằng lời của bạn và **nối thêm vào cuối** log cá nhân theo [quy tắc ghi log](../../../docs/ai-logs/ai-logging-rules.md). Không sửa mục cũ.

## 5. Minh chứng cần có trước khi kết thúc phase
- [ ] Test QR/webhook hiện hành pass; ghi đúng tên test, SHA, phạm vi mock/QA và phần chưa chạy
- [ ] Ảnh SePay Test mode và log webhook đã che bí mật; đối chiếu trạng thái đơn/tồn sau giao dịch
- [ ] Commit/PR của bạn
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/hoan.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. QR, webhook và trình duyệt hỏi lại trạng thái khác nhau thế nào? Phần nào ghi DB?
2. Làm sao xác thực webhook và chống xử lý lặp?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

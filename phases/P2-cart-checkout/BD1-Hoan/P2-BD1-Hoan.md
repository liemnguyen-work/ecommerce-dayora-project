---
tags: [phase/P2, role/BD1, guide]
member: Hoàn
role: BD1
phase: P2
dates: "11/11 – 17/11/2026"
---
# P2 · BD1 Hoàn — Backend 1 — khách hàng và giao dịch

> [!NOTE] Phase: [P2-OVERVIEW](../P2-OVERVIEW.md) (11/11 – 17/11/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/hoan.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** Giỏ hàng gắn tài khoản; voucher kiểm đủ 6 điều kiện; phí giao theo bảng demo; checkout preview → xác nhận thay đổi → tạo đơn có snapshot và giữ tồn.

## 1. Việc của bạn trong phase này
- [ ] Tự làm + commit: `/cart/items` (thêm/sửa/xoá, kiểm tồn khả dụng = stock − reserved)
- [ ] Kiểm voucher trong `POST /orders/preview` qua `voucherCode`, kiểm các điều kiện và tính giảm theo D03; không có endpoint áp voucher riêng.
- [ ] Tính phí giao trong `POST /orders/preview` từ địa chỉ theo D02; server tính lại khi `POST /orders`.
- [ ] Tự làm + commit: `POST /orders/preview` trả tổng + danh sách thay đổi; `POST /orders` gọi transaction của BD2

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-BD1-Hoan-P2](../../../docs/learning/BD1-Hoan/LP-BD1-Hoan-P2.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là orders.service.ts (preview) và pricing.ts của DAYORA:
<dán code>
Giải thích cách server kiểm voucher, tính lại giá/phí giao và báo thay đổi. Vì sao client không tự quyết tổng tiền? Phần tạo đơn trong checkout.service.ts do BD2 phụ trách, tôi chỉ đọc để kiểm hợp đồng. Hỏi tôi 3 câu.
```

## 2. File/thư mục bạn phụ trách
- `apps/api/src/cart/` — giỏ của khách.
- `apps/api/src/orders/orders.service.ts` — preview.
- `apps/api/src/orders/orders.controller.ts` và `apps/api/src/orders/orders.dto.ts` — đầu mối route/DTO; BD2 đọc và gửi thay đổi cần phối hợp.
- `apps/api/src/pricing/` — tính tiền/voucher/phí giao.

Chỉ đọc checkout.service.ts, module admin voucher/khuyến mãi và seed do BD2 phụ trách. Xem [bảng route và quyền sửa](../../ROUTES-AND-OWNERSHIP.md#phân-công-p2).

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Logic tiền tệ với số nguyên, làm tròn | Không sai 1 đồng | [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/floor) | Tính 10% của 345.000 có trần 30.000 |
| 2 | Hàm thuần + unit test | Voucher/phí giao test dễ | [Tài liệu](https://vitest.dev/guide/) | Viết test voucher hết hạn |
| 3 | Idempotency khi đặt hàng | Bấm đặt 2 lần không tạo 2 đơn | [Tài liệu](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent) | Giải thích idempotency key |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Hoàn, vai trò Backend 1 — khách hàng và giao dịch trong dự án DAYORA
(website bán đồ picnic trong ngày, đồ án môn Phát triển ứng dụng TMĐT - UEH).
Stack: React + TypeScript + Tailwind (frontend), NestJS + Prisma + PostgreSQL Supabase (backend), SePay Test mode.
Tôi chưa có nền tảng lập trình. Phase hiện tại: P2 - Giỏ hàng, voucher, phí giao, checkout.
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

### 3. Hiểu tính voucher
```text
Đây là voucher.service.ts:
<dán>
Tính tay 4 ví dụ (đơn dưới ngưỡng, giảm %, giảm % vượt trần, hết lượt) và so với code. Chỉ ra dòng xử lý từng điều kiện.
```

### 4. Luyện sửa nâng cao: đổi voucher logic
```text
GV yêu cầu "voucher giảm % chỉ áp dụng cho nhóm hàng Thảm". Phân tích: file nào, dữ liệu nào cần thêm, test nào cần viết. Hướng dẫn tôi tự sửa từng bước.
```

### 5. Luyện bảo vệ (cuối phase)
```text
Đóng vai giảng viên chấm đồ án. Dựa trên phần tôi phụ trách ở phase P2 (<dán mục 1 và file ở mục 2>),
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
- [ ] Test voucher/phí giao pass
- [ ] Ảnh preview trả danh sách thay đổi
- [ ] Commit/PR của bạn
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/hoan.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Tổng thực trả tính theo công thức nào (R04)?
2. Voucher kiểm những điều kiện gì, theo thứ tự nào?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

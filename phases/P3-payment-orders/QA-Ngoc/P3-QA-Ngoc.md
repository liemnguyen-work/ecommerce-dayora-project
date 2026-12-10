---
tags: [phase/P3, role/QA, guide]
member: Ngọc
role: QA
phase: P3
dates: "18/11 – 24/11/2026"
---

> **Cập nhật 11/12/2026 — K12:** Hướng dẫn dùng SePay Test mode, xác thực Apikey và webhook. Xem [route hiện hành](../../ROUTES-AND-OWNERSHIP.md) và ARCHITECTURE mục 4.4. Đã đổi cổng; kết quả kiểm thử luồng trước đây không chứng minh SePay đã đạt.

# P3 · QA Ngọc — QA/Tester

> [!NOTE] Phase: [P3-OVERVIEW](../P3-OVERVIEW.md) (18/11 – 24/11/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/ngoc.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** SePay Test mode: QR chuyển khoản, webhook đúng/sai khóa, sai số tiền, gửi lặp và đến muộn; trạng thái đơn 3 trục; quản trị đơn, theo dõi và đánh giá sau mua.

## 1. Việc của bạn trong phase này
- [ ] Chạy ca SePay Test mode trên đơn QA mới: đúng tiền, sai khóa, sai tiền, lặp, quá hạn/đến muộn; ghi SHA/môi trường/Expected/Actual và chụp bằng chứng đã che bí mật.
- [ ] Test 2 đơn tranh tồn cuối (2 trình duyệt cùng đặt)
- [ ] Test IDOR: khách A mở `/orders/<mã đơn của B>`
- [ ] Test điều kiện đánh giá (chưa giao không được đánh giá)

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-QA-Ngoc-P3](../../../docs/learning/QA-Ngoc/LP-QA-Ngoc-P3.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là payments.spec.ts của DAYORA:
<dán code>
Giải thích HTTP/phản hồi webhook và test nào kiểm nó. Soạn ca SePay Test mode: thành công, sai khóa, sai tiền, lặp, hết hạn/đến muộn và đánh giá trước nhận hàng. Tôi tự chạy; HTTP 200 phải đối chiếu DB trước khi kết luận PAID.
```

## 2. File/thư mục bạn phụ trách
- `docs/testing/TEST-CASES.md`
- `apps/api/src/payments/sepay-webhook.spec.ts` (đọc)

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Mô phỏng tiền vào SePay Test mode | Gửi đúng đơn QA còn hạn | [RUNBOOK](../../../docs/RUNBOOK.md) | Đối chiếu webhook và trạng thái Order/Payment/tồn, không chỉ ảnh HTTP 200 |
| 2 | IDOR là gì | Quy định yêu cầu xử lý IDOR | [Tài liệu](https://owasp.org/www-community/attacks/Insecure_Direct_Object_References) | Thử đổi mã đơn trên URL |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Ngọc, vai trò QA/Tester trong dự án DAYORA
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

### 3. Kịch bản test thanh toán
```text
Viết ca kiểm thử SePay cho DAYORA: đúng dữ liệu, sai khóa Apikey, sai số tiền, webhook lặp và đến muộn sau hết hạn, đơn hủy tay. Mỗi ca ghi cách mô phỏng trên Test mode hoặc request QA đã được phép, HTTP, thay đổi DB và giao diện; tách mock với giao dịch Test mode.
```

### 4. Test đồng thời thủ công
```text
Hướng dẫn tôi test 2 khách cùng mua SKU còn 1 bằng 2 trình duyệt (1 thường, 1 ẩn danh), cách xem kết quả trong DB Supabase, kết quả mong đợi.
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
- [ ] Ảnh/ghi hình các ca SePay đã chạy; tách rõ ca chưa chạy hoặc chỉ có mock
- [ ] Minh chứng test tồn cuối
- [ ] Minh chứng IDOR bị chặn
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/ngoc.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Làm sao tạo ca "sai chữ ký" để test?
2. Bằng chứng nào cho AC04?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

---
tags: [phase/P3, role/DO, guide]
member: Kiệt
role: DO
phase: P3
dates: "18/11 – 24/11/2026"
---

> **Cập nhật 11/12/2026 — K12:** Hướng dẫn dùng SePay Test mode, xác thực Apikey và webhook. Xem [route hiện hành](../../ROUTES-AND-OWNERSHIP.md) và ARCHITECTURE mục 4.4. Đã đổi cổng; kết quả kiểm thử luồng trước đây không chứng minh SePay đã đạt.

# P3 · DO Kiệt — DevOps

> [!NOTE] Phase: [P3-OVERVIEW](../P3-OVERVIEW.md) (18/11 – 24/11/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/kiet.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** SePay Test mode: QR chuyển khoản, webhook đúng/sai khóa, sai số tiền, gửi lặp và đến muộn; trạng thái đơn 3 trục; quản trị đơn, theo dõi và đánh giá sau mua.

## 1. Việc của bạn trong phase này
- [ ] Dùng tài khoản SePay Test mode do PM đứng tên; cấu hình SEPAY_ACCOUNT_NUMBER, SEPAY_ACCOUNT_NAME, SEPAY_BANK, SEPAY_WEBHOOK_KEY trên API đúng môi trường.
- [ ] Cấu hình webhook HTTPS công khai trỏ API QA `/api/payments/sepay/webhook`; nhận khóa qua kho chung và đối chiếu với biến backend.
- [ ] Render free ngủ sau 15 phút: thiết lập cách đánh thức trước demo (ghi vào RUNBOOK)
- [ ] Kiểm tra khóa SePay không xuất hiện trong repo/log/frontend.

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-DO-Kiet-P3](../../../docs/learning/DO-Kiet/LP-DO-Kiet-P3.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là render.yaml và .env.example của DAYORA:
<dán, KHÔNG dán giá trị thật>
Hướng dẫn cấu hình bốn biến SEPAY_* trên Render và webhook trong SePay Test mode bằng tên biến, không hiện giá trị thật. Vì sao URL phải công khai HTTPS và trỏ đúng môi trường QA?
```

## 2. File/thư mục bạn phụ trách
- `render.yaml`
- `apps/api/.env.example`
- `README.md` (phần Deploy)

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Webhook cần URL công khai | SePay gọi server QA | [RUNBOOK](../../../docs/RUNBOOK.md) | Localhost không phải endpoint công khai; phân biệt /api/health với route webhook |
| 2 | Quản lý khóa webhook | Khóa chỉ ở SePay/backend và kho được cấp quyền | [Quy tắc bảo mật](../../../AGENTS.md) | Không chụp hoặc dán khóa vào bằng chứng |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Kiệt, vai trò DevOps trong dự án DAYORA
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

### 3. Kiểm tra cấu hình SePay
```text
Liệt kê bốn biến SEPAY_* theo .env.example, URL webhook có tiền tố /api và nơi lưu khóa. Kiểm tra tên biến/đúng môi trường, không in giá trị. Vì sao Gửi thử HTTP 200 chưa chứng minh thanh toán đơn QA thành công?
```

### 4. Kế hoạch chống Render ngủ
```text
Render free tắt dịch vụ khi không dùng. Đề xuất cách chuẩn bị trước giờ demo/bảo vệ để không chờ khởi động lâu, kèm checklist 10 phút trước demo.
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
- [ ] Webhook tới đúng API; có SHA/thời gian/HTTP và log đã che bí mật; phối hợp QA đối chiếu đơn và tồn
- [ ] RUNBOOK chống ngủ
- [ ] Ảnh secret scanning bật
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/kiet.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Vì sao webhook cần URL công khai và phải xác minh đúng môi trường?
2. Nếu khóa webhook SePay bị lộ, cần phối hợp thu hồi/đổi khóa và đối chiếu cấu hình thế nào?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

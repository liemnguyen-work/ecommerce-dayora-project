---
tags: [phase/P6, role/FD1, guide]
member: Thành
role: FD1
phase: P6
dates: "09/12 – 15/12/2026"
---
# P6 · FD1 Thành — Frontend 1 — khách hàng

> [!NOTE] Phase: [P6-OVERVIEW](../P6-OVERVIEW.md) (09/12 – 15/12/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/thanh.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** Chạy toàn bộ bộ test, test đồng thời, thử nghiệm 8 người dùng; sửa lỗi; nếu core đạt thì làm FR18 checklist + email nhắc.

## 1. Việc của bạn trong phase này
- [ ] Sửa bug UI khách theo danh sách QA/PD; tích hợp AI Kit Builder/Catalog và tự tính lại số lượng theo các task P6 trong ROADMAP.
- [ ] Nếu làm FR18: trang checklist từ đơn đã mua + form chọn ngày đi, đăng ký/đổi/hủy nhắc
- [ ] Tự chạy smoke Playwright (cùng QA) các luồng chính
- [ ] Ôn bảo vệ: tự sửa 2 bài tập trong module của mình

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 2. File/thư mục bạn phụ trách
- `apps/web/src/pages/KitBuilderPage.tsx`, `apps/web/src/pages/CatalogPage.tsx`, `apps/web/src/pages/HomePage.tsx`.
- `apps/web/src/pages/CartPage.tsx`, `apps/web/src/pages/CheckoutPage.tsx` — sửa lỗi UI khách theo task.
- `apps/web/src/components/home/`, `apps/web/src/components/catalog/`, `apps/web/src/components/KitAiPrompt.tsx`, `apps/web/src/components/kit-ai-prompt.css`.
- `apps/web/src/components/SiteHeader.tsx`, `apps/web/src/App.tsx` — đầu mối điều hướng/router; FD2 gửi thay đổi route cần tích hợp.
- `apps/web/src/lib/api.ts`, `apps/web/src/lib/cart.ts`, `apps/web/src/lib/catalog.ts`, `apps/web/src/cart.css`.

Không sở hữu cả src: Auth/Login/Privacy/Admin và admin.css do FD2; màu/token index.css do PD. Chỉ đọc phần của người khác và phối hợp trước khi sửa. Xem [phân công P6](../../ROUTES-AND-OWNERSHIP.md#phân-công-p6).

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Đọc bug report, tái hiện lỗi | Sửa đúng gốc | [Tài liệu](https://www.guru99.com/test-case.html) | Tái hiện 1 bug trước khi sửa |
| 2 | Playwright cơ bản | Smoke test UI | [Tài liệu](https://playwright.dev/docs/intro) | Chạy 1 test mở trang chủ |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Thành, vai trò Frontend 1 — khách hàng trong dự án DAYORA
(website bán đồ picnic trong ngày, đồ án môn Phát triển ứng dụng TMĐT - UEH).
Stack: React + TypeScript + Tailwind (frontend), NestJS + Prisma + PostgreSQL Supabase (backend), SePay Test mode.
Tôi chưa có nền tảng lập trình. Phase hiện tại: P6 - Kiểm thử tổng, usability, Innovation có điều kiện.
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

### 3. Sửa bug có kiểm soát
```text
Bug report sau:
<dán>
Hướng dẫn tôi tái hiện, tìm file liên quan trong apps/web, đoán nguyên nhân và cách kiểm tra lại. Đừng đưa code sửa ngay, để tôi thử trước.
```

### 4. Luyện bảo vệ
```text
Đóng vai giảng viên, ra cho tôi 1 yêu cầu sửa đơn giản và 1 yêu cầu sửa nâng cao trên phần frontend khách hàng DAYORA, giới hạn 10 phút mỗi bài. Sau khi tôi làm xong, chấm và chỉ ra thiếu sót.
```

### 5. Luyện bảo vệ (cuối phase)
```text
Đóng vai giảng viên chấm đồ án. Dựa trên phần tôi phụ trách ở phase P6 (<dán mục 1 và file ở mục 2>),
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
- [ ] Bug đã sửa (link)
- [ ] Smoke test pass
- [ ] Ghi chú luyện bảo vệ trong AI-LOG
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/thanh.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Bạn sửa bug khó nhất thế nào?
2. Trang nào bạn tự tin sửa trực tiếp trước GV?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

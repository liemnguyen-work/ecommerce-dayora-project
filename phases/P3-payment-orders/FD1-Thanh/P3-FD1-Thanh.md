---
tags: [phase/P3, role/FD1, guide]
member: Thành
role: FD1
phase: P3
dates: "18/11 – 24/11/2026"
---

> **Cập nhật 26/11/2026 — K12:** Đọc luồng thanh toán theo SePay Test mode tại tài liệu ARCHITECTURE mục 4.4. Phần VNPay/IPN bên dưới là hướng dẫn cũ đang chờ người phụ trách thay nội dung: dùng QR, khóa Apikey và webhook SePay, không dùng HMAC hoặc mã phản hồi của cổng cũ. Các kết quả kiểm thử cũ không chứng minh SePay đã đạt.

# P3 · FD1 Thành — Frontend 1 — khách hàng

## Luồng hiện hành theo K12 — SePay

Tại trang chi tiết đơn, bấm **Thanh toán bằng chuyển khoản QR**. Web gọi `POST /payments/sepay/:orderId`, hiển thị mã QR và thời hạn. Khách chuyển đúng số tiền và nội dung. Sau khi webhook được backend xác minh, đơn mới được ghi nhận đã thanh toán.

Trong khi chờ, web kiểm tra đơn mỗi 3 giây và dừng khi hết hạn hoặc rời trang. Khi backend xác nhận `PAID`, web mở `/thanh-toan/ket-qua?orderId=…`. Trang kết quả đọc `GET /orders/:id` để phân biệt đã thanh toán, hết hạn và chưa thanh toán. Khi thử, dùng môi trường SePay Test mode đã được nhóm cấu hình.

Các ví dụ về VNPay, Return và IPN bên dưới thuộc luồng cũ. Kết quả kiểm tra trước đây được giữ làm minh chứng lịch sử.

> [!NOTE] Phase: [P3-OVERVIEW](../P3-OVERVIEW.md) (18/11 – 24/11/2026) · Vai trò: [ROLES](../../../docs/ROLES.md) · **Log AI của bạn:** [log cá nhân](../../../docs/ai-logs/thanh.md) · Mẫu: [mẫu log](../../../docs/ai-logs/TEMPLATE.md)

**Mục tiêu chung của phase:** Thanh toán VNPay Sandbox đủ ca thành công/thất bại/hủy/sai chữ ký/sai tiền/lặp; trạng thái đơn 3 trục; admin xử lý đơn; khách theo dõi đơn và đánh giá sau mua.

## 1. Việc của bạn trong phase này
- [ ] Tự làm + commit: nút "Thanh toán VNPay" gọi API lấy URL rồi chuyển hướng
- [ ] Tự làm + commit: trang `/checkout/result` đọc trạng thái đơn từ API (không tin query string)
- [ ] Tự làm + commit: Đơn của tôi, chi tiết đơn, timeline
- [ ] Tự làm + commit: form đánh giá chỉ hiện khi đủ điều kiện (D05)

> [!TIP] Bạn tự viết phần của mình; AI chỉ giải thích, gợi ý và review. **Việc của bạn là tự làm, tự kiểm tra và tự commit** bằng tài khoản GitHub của bạn. Trước buổi bảo vệ, bạn phải tự giải thích và tự sửa được phần này (GV gọi bất kỳ ai).

## 1b. Tài liệu và prompt cho phần này
- Lộ trình chi tiết phase này: [LP-FD1-Thanh-P3](../../../docs/learning/FD1-Thanh/LP-FD1-Thanh-P3.md) (đọc gì, tiêu chí, tình huống thật, 7 bước prompt, bài tập có commit) · Chung: [LEARNING-PATH](../../../docs/learning/LEARNING-PATH.md), [PITFALLS](../../../docs/learning/PITFALLS.md).

**Prompt riêng cho phần code này** (dùng sau prompt khởi động ở mục 4):
```text
Đây là OrderPage.tsx và PaymentResultPage.tsx của DAYORA:
<dán code>
Giải thích: bấm "Thanh toán qua VNPay" → web gọi API nào → chuyển sang VNPay → quay về trang kết quả đọc gì?
Vì sao trang kết quả không tự đánh dấu đã thanh toán? Hỏi tôi 3 câu.
```

## 2. File/thư mục bạn phụ trách
- `apps/web/src/pages/OrderPage.tsx`
- `apps/web/src/pages/PaymentResultPage.tsx`
- `apps/web/src/pages/AccountPage.tsx`
- `apps/web/src/pages/ProductPage.tsx` (ProductReviews)

## 3. Kiến thức cần học (theo thứ tự)
| # | Chủ đề | Vì sao bạn cần | Học ở đâu | Tự kiểm tra: làm được thì đạt |
|---|---|---|---|---|
| 1 | Chuyển hướng trang (window.location) | Sang cổng VNPay | [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/API/Location/assign) | Giải thích vì sao không mở iframe |
| 2 | Polling trạng thái | IPN có thể đến sau Return | [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval) | Hỏi lại API mỗi 2 giây tối đa 30 giây |

Cách học nhanh: đọc tài liệu 20 phút → hỏi AI bằng prompt số 1 bên dưới → tự làm bài tự kiểm tra → ghi AI-LOG.

## 4. Làm việc với AI của bạn
Dùng AI nào cũng được (ChatGPT, Claude, Gemini...). Copy prompt, thay phần `<...>`. **Không dán file `.env`, mật khẩu, key vào AI.**

### 1. Khởi động phiên (dùng đầu mỗi buổi)
```text
Bạn là trợ giảng lập trình kiên nhẫn. Tôi là Thành, vai trò Frontend 1 — khách hàng trong dự án DAYORA
(website bán đồ picnic trong ngày, đồ án môn Phát triển ứng dụng TMĐT - UEH).
Stack: React + TypeScript + Tailwind (frontend), NestJS + Prisma + PostgreSQL Supabase (backend), VNPay Sandbox.
Tôi chưa có nền tảng lập trình. Phase hiện tại: P3 - Thanh toán VNPay, đơn hàng, tồn kho, đánh giá.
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

### 3. Hiểu trang kết quả
```text
Đây là PaymentResultPage.tsx:
<dán>
Vì sao trang này hỏi lại API thay vì tin tham số vnp_ResponseCode trên URL? Nếu IPN đến chậm thì trang hiển thị gì?
```

### 4. Luyện sửa: đổi hiển thị
```text
GV yêu cầu "hiện mã giao dịch VNPay trong chi tiết đơn". Dữ liệu này nằm ở bảng nào? Cần API trả thêm gì? Hướng dẫn tôi tự sửa.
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
- [ ] Video thanh toán sandbox thành công + thất bại
- [ ] Ảnh đơn của tôi 2 kích thước
- [ ] Commit/PR của bạn
- [ ] Ít nhất 1 mục AI-LOG thật trong [log cá nhân](../../../docs/ai-logs/thanh.md)
- [ ] Commit/PR mang tên tài khoản GitHub của bạn (xem [ROLES](../../../docs/ROLES.md))

## 6. Câu hỏi GV có thể hỏi — tự trả lời được thì đạt
1. Trang kết quả lấy trạng thái từ đâu?
2. Khi nào form đánh giá xuất hiện?

## Liên kết
[REQUIREMENTS](../../../REQUIREMENTS.md) · [ARCHITECTURE](../../../docs/ARCHITECTURE.md) · [DECISIONS](../../../docs/DECISIONS.md) · [DESIGN-SYSTEM](../../../docs/DESIGN-SYSTEM.md) · [PROJECT](../../../PROJECT.md)

---
tags: [decisions]
---
# DECISIONS — Quyết định nghiệp vụ và kỹ thuật

Mỗi dòng một quyết định. Trạng thái: **đề xuất** (chờ nhóm duyệt ở P0) → **chốt** (đã duyệt, ghi ngày và người duyệt) → **thay đổi** (ghi [CHANGELOG](CHANGELOG.md)). Quyết định lớn có thể viết ADR theo [mẫu](adr/_TEMPLATE.md). Về [HOME](../HOME.md).

Những dòng có trạng thái **đề xuất** cần được nhóm duyệt; khi chốt, ghi ngày và người duyệt. Các dòng khác được mô tả theo trạng thái tại bảng.

## Kỹ thuật
| Mã | Quyết định đề xuất | Trạng thái |
|---|---|---|
| K01 | Stack: React + TypeScript + Tailwind + Vite (web) / NestJS (API) / PostgreSQL trên Supabase / SePay Test mode (QR chuyển khoản và webhook; theo K12) | đề xuất |
| K02 | Monorepo npm workspaces `apps/web`, `apps/api` | đề xuất |
| K03 | ORM và migration (ví dụ Prisma + `prisma migrate`); mọi thay đổi schema qua migration | đề xuất |
| K04 | Deploy: web Vercel, API Render, DB Supabase | đề xuất |
| K05 | Auth: JWT trong cookie httpOnly; mật khẩu băm có salt (bcrypt hoặc scrypt) | đề xuất |
| K06 | Animation: tôn trọng `prefers-reduced-motion` | đề xuất |
| K07 | Test: Vitest hoặc Jest (API); CI GitHub Actions chạy lint + test + build mỗi PR | đề xuất |
| K09 | Giao diện dùng được trên desktop 1366×768 và mobile 390×844; đối chiếu yêu cầu responsive AC08 | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh |
| K10 | Phương án giao diện mang phong cách portfolio; được thay bằng K11 để phù hợp mục tiêu bán hàng | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh; thời điểm thay thế chưa xác minh |
| K11 | Dùng bố cục giao diện phù hợp website bán hàng thay cho phương án K10 | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh |
| K12 | Thay VNPay Sandbox bằng **SePay** (QR VietQR và webhook). Lý do: nhóm không tự đăng ký được VNPay Sandbox. Dùng Test mode khi phát triển; xác thực webhook bằng khóa API, giữ nguyên nguyên tắc giữ tồn, xử lý đến muộn và ba trục trạng thái D06–D08. ZaloPay, MoMo và giả lập nội bộ là phương án dự phòng; payOS không được chọn vì cần gắn tài khoản ngân hàng thật. | chốt 26/11/2026 theo quyết định nhóm |

## Nghiệp vụ (bảng 2.6 — câu hỏi cần chốt trước khi code)
| Mã | Câu hỏi | Phương án đề xuất | Trạng thái |
|---|---|---|---|
| D01 | Đếm SKU, định mức Kit | 30 SKU = 30 biến thể bán. Định mức + danh sách thiết yếu/tùy chọn mỗi tình huống lưu trong RuleSet v1 (JSON), PM + BD2 chốt | đề xuất |
| D02 | Phí giao | Tạm tính khi chưa có địa chỉ: 30.000đ. Chính thức: HCM nội thành 20.000đ, ngoại thành 30.000đ, tỉnh khác 40.000đ; miễn phí HCM khi tiền hàng sau giảm ≥ 500.000đ | đề xuất |
| D03 | Kết hợp ưu đãi | Giá sale trên SKU + **1** voucher/đơn. Voucher tính trên tiền hàng sau sale, không trên phí giao. Giảm % làm tròn xuống, có trần `maxDiscount` | đề xuất |
| D04 | Đăng nhập khi mua | Khách vãng lai xem hàng + thử Kit Builder; giỏ/checkout cần đăng nhập; bộ kit đang dở lưu `sessionStorage` và đưa vào giỏ sau khi đăng nhập | đề xuất |
| D05 | Điều kiện đánh giá | Chỉ khi đơn đã thanh toán và đã giao; mỗi (user, sản phẩm, đơn) 1 đánh giá | đề xuất |
| D06 | Giữ/trừ tồn | Tạo đơn: `reserved += qty` trong transaction (kiểm `stock - reserved ≥ qty`). Webhook thanh toán thành công: `stock -= qty, reserved -= qty`. Thất bại/hủy/hết hạn 15 phút: `reserved -= qty` | đề xuất |
| D07 | Callback đến muộn | Webhook thanh toán thành công sau khi đơn đã hết hạn: còn tồn → giữ lại và xác nhận đơn; hết → đánh dấu đã trả tiền + cần hoàn tiền thủ công, ghi log | đề xuất |
| D08 | Trạng thái đơn | Tách 3 trục: `status`, `paymentStatus`, `shippingStatus`. Admin chỉ chuyển theo sơ đồ, mỗi lần ghi log | đề xuất |
| D09 | Bộ kit nháp khi có quy tắc mới | Kit gắn `ruleSetVersion`. Checkout so phiên bản; khác thì báo và yêu cầu khách xác nhận lại | đề xuất |
| D10 | Dashboard | Doanh thu = tổng `total` của đơn đã thanh toán, chưa hủy; bán chạy theo số lượng; mặc định 30 ngày gần nhất | đề xuất |
| D11 | Innovation | FR18 (checklist + email nhắc) chỉ làm nếu cuối P5 core đạt; quyết định ở buổi chốt P5. Có thể thay bằng phương án khác nếu nhóm chốt và ghi CHANGELOG | đề xuất |
| D12 | Đối soát webhook chưa tìm thấy đơn | Bổ sung bảng `PaymentWebhookEvent` độc lập, chống trùng `(provider, txnNo)`, lưu giao dịch đã xác thực ở trạng thái `UNMATCHED` trước khi trả HTTP 200. Giữ `Payment.orderId` và `OrderStatusLog.orderId` bắt buộc; không tạo đơn giả. Lỗi lưu trả 5xx; giao dịch lặp không phát sinh tác động lần hai. | chốt phương án 01/12/2026 bởi PM Liêm; Hoàn triển khai, Châu review model/migration/hợp đồng trước merge |

## Ghi chú dữ liệu
- Chỗ dữ liệu sản phẩm mâu thuẫn (xem [PITFALLS](learning/PITFALLS.md#b1)): ghi ngày, quyết định, người duyệt ở đây.

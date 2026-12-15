# SEC-01b — Kiểm tra trước thử

DAYORA-QA, truy vấn SELECT chỉ đọc lúc 15/12/2026 17:33:41.978626 GMT+7:

- Chủ đơn: DAYORA QA P3.
- Mã đơn: `6a8d2972-1795-4b59-ab21-01366a71ba83`.
- orderId: `aa2ca0af-a906-4eec-9780-a864b4a47374`.
- `PENDING_PAYMENT / UNPAID / NOT_SHIPPED`.
- Còn hạn; hạn giữ hàng: 15/12/2026 17:38:28.100 GMT+7.

Test backend hiện có: `apps/api/src/orders/checkout.service.spec.ts`, dòng 271, tên `không xem hoặc hủy đơn của người khác`.

Lệnh: `npm run test -w api -- src/orders/checkout.service.spec.ts -t 'không xem hoặc hủy đơn của người khác'`.

Chạy local lúc 17:27:43 ngày 15/12/2026 GMT+7: **1 passed, 20 skipped**, thời gian 1.67 giây. Test dùng Prisma mock, xác nhận `detail` và `cancel` của user B trả 404; không gọi `tx.order.updateMany` và `tx.sku.updateMany`.

Đây là kết quả unit test local và mốc DB trước thử. Chưa gửi yêu cầu hủy dưới phiên B trên QA, chưa xác nhận hậu kiểm QA. Không gán kết quả này thành Pass cho lượt chạy QA.

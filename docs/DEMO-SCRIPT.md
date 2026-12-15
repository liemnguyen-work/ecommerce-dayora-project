---
tags: [demo, p7]
---
# Kịch bản demo và tập sửa code (P7)

Thời lượng trình bày: 10–15 phút. Đối chiếu kịch bản với commit/môi trường sẽ dùng trước buổi demo. Mở sẵn web, `/api/health`, repo trong VS Code và hai terminal khi chạy local. Demo giao dịch dùng SePay Test mode và dữ liệu thử.

Lưu ý bản cập nhật 16/12/2026: các thông tin merge ngày 11/12 bên dưới là mốc lịch sử. Kit AI mới cần đúng backend/frontend tương thích, không coi việc push nhánh tính năng là đã cập nhật website chính thức.

## Điều kiện trình bày việc lưu phiên bản quy tắc

**Đối chiếu ngày 11/12/2026:** PRJ-P6-BD1-5 **đã merge vào main** qua [PR #798](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/798) lúc **23:10:14 ngày 10/12/2026 (UTC+07)**, merge commit [7fd2228](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/7fd2228b83ccb6f559667a7f82b911311984f657). Commit này có trong nguồn đối chiếu của kịch bản [7af9dd5](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/7af9dd500d01c45f1fc7c52f3f1b7b094f7dd0e5).

- **Được nói theo code đã merge:** “Khi tạo đơn có bộ Kit, hệ thống lưu phiên bản quy tắc và dữ liệu đầu vào của bộ trên từng dòng hàng thuộc bộ.” Cụ thể là `OrderItem.ruleSetVersion` và `OrderItem.kitSnapshot`, không phải một trường phiên bản chung cho toàn bộ Order. Dòng mua lẻ có thể không có hai giá trị này.
- **Nguồn kiểm tra:** [schema OrderItem](../apps/api/prisma/schema.prisma), [tạo đơn](../apps/api/src/orders/checkout.service.ts) và [test Kit checkout](../apps/api/src/orders/checkout.service.spec.ts). Checkout kiểm phiên bản đang PUBLISHED trước khi tạo đơn; khác phiên bản trả `409 RULESET_CHANGED`, thiếu dữ liệu đầu vào trả `409 KIT_SNAPSHOT_REQUIRED`. Đây là hành vi trong mã/test, chưa xác nhận lượt demo đã chạy.
- **Trước buổi demo:** ghi SHA/môi trường thực tế, xác nhận bản chạy chứa merge trên và schema đã áp dụng; dùng đơn Kit thử để đối chiếu phiên bản/dữ liệu đầu vào được lưu ở dòng hàng. Có PR merge hoặc CI đạt không tự chứng minh Render/database đang chạy đúng bản.
- **Nếu dùng bản cũ chưa có phần đã merge, chưa áp schema hoặc chưa kiểm tra được môi trường:** nói “Phần lưu phiên bản quy tắc đang làm hoặc đang chờ kiểm chứng trên bản demo”; không hứa cho xem kết quả lưu thành công. Với lần sửa tài liệu trước khi PRJ-P6-BD1-5 merge, trạng thái phải là **đang làm**, không trình bày như chức năng đã có.

## Luồng demo chính, khoảng 12 phút

| Phút | Nội dung | Màn hình | Điểm trình bày |
| --- | --- | --- | --- |
| 0–1 | Bài toán và kiến trúc | Trang chủ, sơ đồ kiến trúc | React/Vercel, NestJS/Render, PostgreSQL/Supabase và proxy API |
| 1–2 | Catalog và chi tiết | `/san-pham` | Tìm kiếm, lọc, sắp xếp, SKU, giá và tồn khả dụng |
| 2–4 | Kit Builder | `/tao-bo` | Tình huống, số người, đồ mang sẵn, thiết yếu/tùy chọn và đổi món |
| 4–5 | Trợ lý AI | Khung AI trong Kit Builder | Nhập chuyến đi, đổi số người giữ ngân sách, xem/sửa thông tin. AI diễn giải nhu cầu, server tính bộ. Nói rõ nếu đang dùng mô phỏng |
| 5–7 | Giỏ và checkout | `/gio-hang`, `/thanh-toan` | Kiểm tra số lượng, voucher đủ điều kiện, phí giao, preview và dữ liệu đơn |
| 7–8 | SePay | Chi tiết đơn, QR, kết quả | Giao dịch Test mode, webhook xác minh và browser đọc trạng thái |
| 8–9 | Theo dõi và đánh giá | `/tai-khoan` | Dùng đơn mẫu đã PAID/DELIVERED để giải thích điều kiện đánh giá |
| 9–11 | Quản trị | `/admin`, desktop và mobile | Nhóm hàng/sản phẩm/tồn, đơn, đánh giá, dashboard và quy tắc |
| 11–12 | Kiểm tra và bàn giao | CI, minh chứng, health | Đúng SHA/môi trường, phân biệt tự kiểm và QA, nguồn ảnh/code |

Chuẩn bị đơn mẫu đủ điều kiện đánh giá từ trước, không chuyển trạng thái giả trên production để làm kịch bản. Nếu không thể gọi AI thật hoặc dịch vụ ngoài trong buổi trình bày, dùng bản minh chứng đã có và nêu đúng chế độ. Không trình bày một phản hồi mô phỏng như giao dịch hoặc Gemini thật.

## Tập sửa code (mỗi người 1 đơn giản + 1 nâng cao trong module mình)
Quy trình khi GV yêu cầu: phân tích → chỉ ra file → giải thích → sửa → chạy test.

| Vai | Bài đơn giản (gợi ý) | Bài nâng cao (gợi ý) | File chính |
|---|---|---|---|
| FD1 | Thêm bộ lọc "Còn hàng" ở danh mục | Hiện cảnh báo khi giỏ có món hết hàng trước checkout | `apps/web/src/pages/CatalogPage.tsx`, `CartPage.tsx` |
| FD2 | Thêm cột "Ngày tạo" ở bảng đơn admin | Lọc đơn admin theo khoảng ngày | `apps/web/src/pages/AdminPage.tsx` |
| BD1 | Đổi định mức bình nước 1 → 2 mỗi người (RuleSet) | Thêm điều kiện voucher theo nhóm hàng | `apps/api/src/kit/`, `apps/api/src/pricing/` |
| BD2 | Thêm trường `note` cho đơn | Đổi thời gian giữ hàng 15 → 10 phút và test hết hạn | `apps/api/prisma/schema.prisma`, `apps/api/src/orders/` |
| QA | Thêm 1 ca test voucher hết lượt | Viết test webhook sai số tiền | `apps/api/src/**/*.spec.ts` |
| DO | Thêm biến môi trường mới trên Render | Rollback một deploy hỏng trên Vercel | `render.yaml`, `vercel.json` |
| PD | Đổi màu nút chính theo token | Sửa bố cục 390 px của một trang | `apps/web/src/index.css`, `catalog.css` |
| PM | Thêm dòng CHANGELOG cho thay đổi phạm vi | Giải thích luồng checkout từ UI tới DB | `docs/CHANGELOG.md`, `apps/api/src/orders/` |

## Câu hỏi hay gặp (chuẩn bị trả lời 1 người/câu)
- Vì sao giá không lấy từ client? → server tính lại trong `orders/preview` và khi tạo đơn.
- Hai người mua món cuối cùng cùng lúc thì sao? → một câu `UPDATE "Sku" SET reserved = reserved + qty WHERE stock - reserved >= qty` trong transaction; người thứ hai cập nhật 0 dòng → 409 `OUT_OF_STOCK`.
- Đổi món làm vượt ngân sách thì sao? → R05 trả 422 kèm `overBy`; web hiện ngay dưới món và đề nghị nâng ngân sách, không tự bỏ món.
- Webhook gửi lại cùng id thì sao? → kiểm trạng thái và `(provider, txnNo)` duy nhất, trả HTTP 200 khi đã nhận và không trừ tồn lần hai.
- Trình duyệt và webhook khác gì? → trình duyệt đọc trạng thái qua API; webhook hợp lệ mới ghi nhận thanh toán.
- Trợ lý AI làm gì? → phân tích và cập nhật nhu cầu theo ngữ cảnh, hỏi phần còn thiếu. Giá, tồn, sản phẩm và quy tắc vẫn do server tính. Cần khóa Gemini ở API để chạy với dịch vụ thật.
- Admin đổi quy tắc thì đơn đã tạo có đổi không? → dữ liệu dòng đơn giữ snapshot lúc đặt; với dòng thuộc bộ Kit, bản đã merge PRJ-P6-BD1-5 còn lưu ruleSetVersion và kitSnapshot. Không nói mọi đơn mua lẻ đều có phiên bản quy tắc; chỉ demo kết quả lưu khi đã kiểm chứng đúng bản/môi trường.

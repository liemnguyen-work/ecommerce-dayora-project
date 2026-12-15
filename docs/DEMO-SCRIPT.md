---
tags: [demo, p7]
---
# Kịch bản demo và tập sửa code (P7)

Thời lượng trình bày: 10–15 phút. Kịch bản dưới đây là khung; cập nhật theo chức năng nhóm làm thật. Mở sẵn trước giờ: web, `/api/health`, repo trong VS Code, terminal `npm run dev:api` + `npm run dev:web`.

## Điều kiện trình bày việc lưu phiên bản quy tắc

**Đối chiếu ngày 11/12/2026:** PRJ-P6-BD1-5 **đã merge vào main** qua [PR #798](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/798) lúc **23:10:14 ngày 10/12/2026 (UTC+07)**, merge commit [7fd2228](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/7fd2228b83ccb6f559667a7f82b911311984f657). Commit này có trong nguồn đối chiếu của kịch bản [7af9dd5](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/7af9dd500d01c45f1fc7c52f3f1b7b094f7dd0e5).

- **Được nói theo code đã merge:** “Khi tạo đơn có bộ Kit, hệ thống lưu phiên bản quy tắc và dữ liệu đầu vào của bộ trên từng dòng hàng thuộc bộ.” Cụ thể là `OrderItem.ruleSetVersion` và `OrderItem.kitSnapshot`, không phải một trường phiên bản chung cho toàn bộ Order. Dòng mua lẻ có thể không có hai giá trị này.
- **Nguồn kiểm tra:** [schema OrderItem](../apps/api/prisma/schema.prisma), [tạo đơn](../apps/api/src/orders/checkout.service.ts) và [test Kit checkout](../apps/api/src/orders/checkout.service.spec.ts). Checkout kiểm phiên bản đang PUBLISHED trước khi tạo đơn; khác phiên bản trả `409 RULESET_CHANGED`, thiếu dữ liệu đầu vào trả `409 KIT_SNAPSHOT_REQUIRED`. Đây là hành vi trong mã/test, chưa xác nhận lượt demo đã chạy.
- **Trước buổi demo:** ghi SHA/môi trường thực tế, xác nhận bản chạy chứa merge trên và schema đã áp dụng; dùng đơn Kit thử để đối chiếu phiên bản/dữ liệu đầu vào được lưu ở dòng hàng. Có PR merge hoặc CI đạt không tự chứng minh Render/database đang chạy đúng bản.
- **Nếu dùng bản cũ chưa có phần đã merge, chưa áp schema hoặc chưa kiểm tra được môi trường:** nói “Phần lưu phiên bản quy tắc đang làm hoặc đang chờ kiểm chứng trên bản demo”; không hứa cho xem kết quả lưu thành công. Với lần sửa tài liệu trước khi PRJ-P6-BD1-5 merge, trạng thái phải là **đang làm**, không trình bày như chức năng đã có.

## Luồng demo (khoảng 8 phút)
| Phút | Nội dung | Màn hình | Điểm nhấn để nói |
|---|---|---|---|
| 0–1 | Bài toán và kiến trúc | `docs/ARCHITECTURE.md` (sơ đồ mục 1, 4) | React/Vite trên Vercel, NestJS trên Render, PostgreSQL Supabase; web gọi `/api` cùng tên miền nên cookie không bị chặn |
| 1–2 | Danh mục, bộ lọc, chi tiết | `/san-pham` | ≥5 thuộc tính lọc; giá do server tính |
| 2–4 | Kit Builder | `/tao-bo` | 5 người đi biển, ngân sách; giải thích lý do từng món (R01–R04) ; đổi món; thêm món vượt ngân sách → lỗi tại món + "Nâng ngân sách thêm X" (R05); đưa bộ vào giỏ có ruleSetVersion; phần lưu vào đơn chỉ trình bày theo điều kiện kiểm chứng ở trên |
| 3–4 | Innovation (nếu làm) | theo D11 | Nói rõ phần nào AI làm, phần nào server kiểm |
| 4–6 | Giỏ, voucher, checkout, SePay | `/gio-hang` → `/thanh-toan` | DAYORA10; hộp đối chiếu khi giá đổi (409); giữ hàng 15 phút; QR và giao dịch mô phỏng Test mode |
| 6–7 | Đơn và đánh giá | `/tai-khoan` | webhook cập nhật đơn; chỉ đánh giá khi đã nhận hàng (D05) |
| 7–8 | Quản trị (mở thêm bản 390 px) | `/admin` | Đổi trạng thái đơn, phát hành RuleSet mới, dashboard 5 chỉ số |
| 8–10 | Bảo mật và kiểm thử | `docs/testing/` | IDOR, rate limit, khóa Apikey webhook, 24+ ca Kit Builder, CI |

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
- Innovation có dùng AI thì AI làm gì? → chỉ trích thông tin; giá, tồn, quy tắc vẫn do server kiểm.
- Admin đổi quy tắc thì đơn đã tạo có đổi không? → dữ liệu dòng đơn giữ snapshot lúc đặt; với dòng thuộc bộ Kit, bản đã merge PRJ-P6-BD1-5 còn lưu ruleSetVersion và kitSnapshot. Không nói mọi đơn mua lẻ đều có phiên bản quy tắc; chỉ demo kết quả lưu khi đã kiểm chứng đúng bản/môi trường.

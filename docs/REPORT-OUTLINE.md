---
tags: [report, p7]
---
# Dàn ý và nguồn minh chứng báo cáo DAYORA

Tài liệu dẫn nguồn từ repo để hoàn thiện báo cáo Word, cập nhật ngày 16/12/2026. Bố cục chi tiết, tên file nộp và yêu cầu hình thức sử dụng bản nhóm đã chốt theo hướng dẫn giảng viên. Dàn ý repo không thay thế file Word cuối cùng.

## Phần đầu

- Bìa, thông tin đề tài và thành viên theo [ROLES](ROLES.md).
- Bảng tham gia: công việc, commit, tệp, phần báo cáo và đóng góp có căn cứ. Tham khảo [PROGRESS](PROGRESS.md), GitHub Issues và nhật ký từng thành viên.
- Mục lục nội dung, hình và bảng.

## Chương 1. Tổng quan đề tài

Trình bày bối cảnh, vấn đề, mục tiêu, đối tượng, phạm vi và cách thực hiện. Nguồn dự án: [README](../README.md), [REQUIREMENTS](../REQUIREMENTS.md), [PROJECT_PLAN](../PROJECT_PLAN.md). Số liệu bên ngoài cần có trích dẫn phù hợp.

## Chương 2. Phân tích hệ thống

Bố cục theo các nhóm nội dung đã thống nhất cho DAYORA:

| Mục | Nội dung | Nguồn chính |
| --- | --- | --- |
| 2.1 | Phân tích các website tương tự | [competitor-analysis](competitor-analysis.md) và tài liệu khảo sát nhóm |
| 2.2 | Phân tích yêu cầu hệ thống | [REQUIREMENTS](../REQUIREMENTS.md), [user-roles](user-roles.md), [business-workflow](business-workflow.md) |
| 2.3 | Nền tảng ban đầu và kiến trúc | [ARCHITECTURE](ARCHITECTURE.md), cấu trúc `apps/`, lịch sử Git |
| 2.4 | Cơ sở dữ liệu | [Prisma schema](../apps/api/prisma/schema.prisma), [API-CONTRACT](API-CONTRACT.md), migration |
| 2.5 | Mã nguồn và các luồng xử lý chính | Các controller/service và sơ đồ trong [ARCHITECTURE](ARCHITECTURE.md) |
| 2.6 | Hạn chế nền tảng và định hướng phát triển | Đối chiếu phiên bản ban đầu, yêu cầu và phần nhóm điều chỉnh |

Mục 2.5 bao quát tra cứu sản phẩm, giỏ, checkout, SePay, Kit Builder, xác thực/phân quyền và quản trị đơn. Phần kế thừa phải có căn cứ từ mã nguồn/lịch sử, không suy toàn bộ ứng dụng là do nhóm viết mới.

## Chương 3. Điều chỉnh và phát triển hệ thống

Giữ cách tổ chức theo chức năng đang dùng trong báo cáo, kết nối frontend và backend trong cùng luồng thay vì lặp lại toàn bộ nội dung thành hai chương riêng:

- **3.1. Thiết kế giao diện:** thành phần chung, desktop/mobile, tương tác và prototype Figma.
- **3.2. Chức năng khách hàng:** trang chủ/catalog/chi tiết, tìm kiếm/lọc, tài khoản, giỏ/theo dõi đơn và đánh giá.
- **3.3. Đặt hàng và thanh toán:** thông tin giao hàng, voucher/phí, checkout và SePay.
- **3.4. Quản trị:** sản phẩm/nhóm hàng/tồn, tài khoản, đơn, ưu đãi, dashboard và đánh giá.
- **3.5. Kit Builder:** tạo/điều chỉnh bộ, hỗ trợ AI và quản trị/phát hành quy tắc.
- **3.6. Tích hợp và triển khai:** kết nối API, cấu hình môi trường, migration, Vercel/Render và kiểm tra phiên bản.

Đối chiếu từng chức năng theo các khía cạnh: mô tả, yêu cầu, thiết kế, dữ liệu, luồng xử lý, mã nguồn, giải thích mã, trước điều chỉnh, sau điều chỉnh, kiểm tra và phần AI hỗ trợ. Các khía cạnh có thể trình bày kết hợp trong đoạn, bảng và hình để tránh lặp, đồng thời vẫn bám yêu cầu môn học.

| Nhóm chức năng | Nguồn mã chính | Nguồn kiểm tra/minh chứng |
| --- | --- | --- |
| Catalog và tra cứu | [CatalogPage](../apps/web/src/pages/CatalogPage.tsx), [ProductPage](../apps/web/src/pages/ProductPage.tsx), [catalog API](../apps/api/src/catalog) | [TEST-CASES](testing/TEST-CASES.md), ảnh UI của đúng bản |
| Tài khoản và đánh giá | [auth](../apps/api/src/auth), [me](../apps/api/src/me), [reviews](../apps/api/src/reviews), [AccountPage](../apps/web/src/pages/AccountPage.tsx) | Ca quyền sở hữu, dữ liệu đầu vào và điều kiện đánh giá |
| Giỏ và checkout | [CartPage](../apps/web/src/pages/CartPage.tsx), [CheckoutPage](../apps/web/src/pages/CheckoutPage.tsx), [cart](../apps/api/src/cart), [orders](../apps/api/src/orders), [pricing](../apps/api/src/pricing) | Ca giá/tồn/voucher/phí, đối chiếu bản ghi đơn |
| SePay | [payments](../apps/api/src/payments), [OrderPage](../apps/web/src/pages/OrderPage.tsx) | Webhook Test mode, chống lặp, lệch tiền và hết hạn |
| Quản trị | [AdminPage](../apps/web/src/pages/AdminPage.tsx), các thư mục `admin-*` và [ReviewsController](../apps/api/src/reviews/reviews.controller.ts) | Phân quyền, kiểm tra ràng buộc và chuyển trạng thái |
| Kit Builder và AI | [KitBuilderPage](../apps/web/src/pages/KitBuilderPage.tsx), [KitAiPrompt](../apps/web/src/components/KitAiPrompt.tsx), [kit](../apps/api/src/kit), [admin-rulesets](../apps/api/src/admin-rulesets) | [AC02-KIT-CASES](testing/AC02-KIT-CASES.md), [biên bản Kit AI](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/8ebd8787d303bdcbd10106b10aa97d0b7e01702a/docs/testing/KIT-AI-EXPERIENCE.md) |
| Triển khai | [render.yaml](../render.yaml), [vercel.json](../vercel.json), [workflows](../.github/workflows) | [RUNBOOK](RUNBOOK.md), health/SHA và biên bản theo môi trường |

Ảnh giao diện và ảnh code phải đọc được, có tên hình và nguồn tệp/commit. Không chèn nhiều ảnh mã dài cho cùng một ý. Hình desktop/mobile có thể ghép khi vẫn bảo đảm kích thước chữ. Ảnh local dùng API mô phỏng cần ghi đúng nguồn.

## Chương 4. Kiểm thử và đánh giá

Trình bày phạm vi, môi trường/phiên bản, phương pháp, ca kiểm thử, kết quả, lỗi và đánh giá đáp ứng yêu cầu. Nội dung bảo mật gồm kiểm tra quyền, quyền sở hữu, đầu vào, cookie/CORS, giới hạn yêu cầu và webhook. Nguồn tại [TEST-PROCESS](TEST-PROCESS.md), [TEST-CASES](testing/TEST-CASES.md), [AC02-KIT-CASES](testing/AC02-KIT-CASES.md), [USABILITY](testing/USABILITY.md) và minh chứng của từng đợt.

Giữ kết quả QA, tự kiểm kỹ thuật và kiểm tra triển khai thành các nguồn có tên/mốc rõ ràng. Không đổi số liệu hoặc gán người kiểm tra khi không có minh chứng. Nếu QA làm thay đổi hành vi cuối cùng, đối chiếu lại mô tả và hình liên quan ở Chương 3.

## Chương 5. Kết luận và hướng phát triển

Tổng hợp kết quả so với mục tiêu, đóng góp của nhóm, hạn chế có căn cứ và định hướng tiếp theo. Chỉ đưa số module/ca đạt/URL đã xác minh ở phiên bản được nộp. Không đưa FR18 hoặc dịch vụ vận chuyển ngoài vào danh sách đã hoàn thành khi chưa có triển khai tương ứng.

## Tài liệu tham khảo và phụ lục

Tham khảo theo quy định môn học, chỉ liệt kê nguồn có sử dụng. Phụ lục dẫn GitHub, website, thiết kế, hướng dẫn chạy, demo, ảnh, test case, nhật ký AI và nguồn tài nguyên. Tài khoản demo được bàn giao theo kênh/phụ lục được phép, không đưa mật khẩu hoặc khóa dịch vụ lên repo công khai.

Checklist đóng gói: [RELEASE-CHECKLIST](RELEASE-CHECKLIST.md). Kịch bản trình bày: [DEMO-SCRIPT](DEMO-SCRIPT.md).

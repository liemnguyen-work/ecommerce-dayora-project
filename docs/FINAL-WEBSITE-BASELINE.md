# Mốc website và repo final DAYORA

PM Liêm xác nhận chốt bản website hiện tại ngày 16/12/2026, sau đó yêu cầu rà phụ thuộc và tham chiếu nguồn trước khi chốt repo.

## Phiên bản chức năng

- Website: https://ecommerce-dayora-project.vercel.app/
- Repo: https://github.com/liemnguyen-work/ecommerce-dayora-project, nhánh main.
- Mốc code: 048111438f66fa894066c8673d138f7e3cafa087, merge PR #1017.
- Mốc này gồm các PR #1013, #1015, #1016 và #1017 đã tích hợp.
- Render/Vercel được đối chiếu qua /api/health. Bản chốt tài liệu sau mốc code không thay chức năng hoặc dữ liệu quản trị.

## Kiểm tra đã có minh chứng

670 kiểm thử backend, 35 unit frontend, 38 ca UI Kit desktop/mobile, lint/build và contract-check đạt ở bản sửa cuối. Năm ca API production và UI Guest thật xác nhận số lượng tối thiểu, tăng/giảm phần dư, đồ mang sẵn, phần giải thích và bảo vệ backend. Đây là kiểm tra của đợt bổ sung cuối, không thay hoặc viết lại kết quả QA trước đó.

- [Nút giảm Kit và kiểm tra online](testing/KIT-QUANTITY-MINIMUM.md).
- [Minh chứng API/UI production](testing/evidence/kit-minimum-20261216/production-verification.json).
- [Khắc phục AI bỏ sót thông tin và thử Gemini thật](testing/KIT-AI-INPUT-FIX.md).

## Rà liên kết và nguồn tham khảo tại mốc code

Remote origin trỏ đúng repo nhóm, GitHub fork=false, parent/source=null. Không có submodule. Cấu hình Vercel chuyển API tới backend Render của nhóm. Package/workflow/code chạy không có phụ thuộc hoặc yêu cầu mạng tới kho nguồn tham khảo đã được hỏi. Không tìm thấy tên cá nhân hoặc tài khoản chủ kho đó trong văn bản tracked đã kiểm tra, hoặc Git author theo tên được yêu cầu.

Có 16 lượt ghi nguồn website mẫu trong 12 tệp tại mốc code: 11 tệp tài liệu/nhật ký/minh chứng và một comment CSS. Comment CSS không tạo kết nối hoặc ảnh hưởng vận hành. Các ghi nguồn được giữ nguyên để phản ánh quá trình tham khảo giao diện. Độc lập vận hành không đồng nghĩa chưa từng tham khảo bố cục. Phạm vi rà là văn bản tracked, cấu hình Git/build/deploy và metadata GitHub, không phải OCR toàn bộ ảnh/video hoặc kiểm toán provenance từng dòng code.

## Dữ liệu và báo cáo

Giá giảm và chương trình ưu đãi là dữ liệu quản trị, không tự cố định theo commit code. Khi hoàn thiện báo cáo, đối chiếu ảnh với website và cấu hình quản trị tại thời điểm chụp. Các ghi chú PR đang bàn giao trong nhật ký cũ là lịch sử, trạng thái tích hợp hiện tại theo tài liệu này.

# Thông tin website và repo DAYORA

Website chính thức của dự án: https://ecommerce-dayora-project.vercel.app/

## Mã nguồn và triển khai

- Repo: https://github.com/liemnguyen-work/ecommerce-dayora-project, nhánh main.
- Mã chức năng đã kiểm tra: 048111438f66fa894066c8673d138f7e3cafa087, merge PR #1017.
- Các PR #1013, #1015, #1016 và #1017 đã tích hợp.
- Đối chiếu phiên bản backend qua /api/health trên website và Render.
- Các thay đổi tài liệu không thay chức năng, giá hoặc dữ liệu quản trị.

## Kiểm tra và minh chứng

670 kiểm thử backend, 35 unit frontend, 38 ca UI Kit desktop/mobile, lint/build và contract-check đạt ở bản sửa chức năng gần nhất. Năm ca API production và UI Guest xác nhận mức số lượng tối thiểu, tăng/giảm phần dư, đồ mang sẵn, giải thích và bảo vệ backend. Các kết quả này thuộc đợt bổ sung Kit, không viết lại kết quả QA trước đó.

- [Nút giảm Kit và kiểm tra online](testing/KIT-QUANTITY-MINIMUM.md).
- [Minh chứng API/UI production](testing/evidence/kit-minimum-20261216/production-verification.json).
- [Xử lý AI và kiểm tra Gemini thật](testing/KIT-AI-INPUT-FIX.md).

## Cấu hình vận hành

Remote origin trỏ repo nhóm. GitHub không có parent/source và không dùng submodule. Vercel chuyển các yêu cầu /api tới backend Render của dự án. Thư viện, schema và cấu hình được quản lý trong repo.

## Dữ liệu và báo cáo

Giá giảm và chương trình ưu đãi được cập nhật qua quản trị. Khi viết báo cáo, đối chiếu ảnh với website và dữ liệu tại thời điểm chụp. Các kết quả local hoặc dữ liệu mô phỏng được ghi rõ chế độ và không thay cho kiểm tra môi trường triển khai.

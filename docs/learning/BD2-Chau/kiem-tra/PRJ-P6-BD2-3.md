# PRJ-P6-BD2-3 — Seed chạy trọn vẹn và hợp đồng API khớp code

**Người thực hiện:** BD2 Châu

## Checklist kiến thức

## Câu 1. Bước 1 (Seed chạy hết trong main()): làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Em đưa toàn bộ quá trình seed vào main() để các thao tác hoàn thành trước khi ngắt kết nối Prisma. Nếu không, voucher và khuyến mãi có thể không được khởi tạo đầy đủ, ảnh hưởng đến chức năng áp dụng voucher và hiển thị khuyến mãi trên website.

## Câu 2. Bước 2 (Hợp đồng khớp code): làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Em đồng bộ hợp đồng API với Prisma schema và các route thực tế để Frontend, Backend và QA sử dụng thống nhất. Nếu không cập nhật, contract-check sẽ báo lỗi và Frontend có thể gọi sai route hoặc sử dụng sai trường dữ liệu.

## Câu 3. Bước 3 (Tài liệu danh mục có dữ liệu thật): làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Em cập nhật tài liệu theo 30 SKU và 21 quy tắc thực tế trong seed để nhóm có căn cứ kiểm tra Kit Builder. Nếu bỏ qua, ứng dụng không trực tiếp bị lỗi nhưng QA có thể sử dụng sai giá, sức chứa, useType hoặc định mức khi kiểm thử.

## Câu 4. Chọn một chỗ khó nhất trong task: lúc đầu bạn sai ở đâu, sửa thế nào?

Khó nhất là sửa seed để chạy lại không làm mất dữ liệu Admin đã cập nhật. Ban đầu em ghép code còn trùng đoạn upsert và ngắt kết nối Prisma. Em sửa lại main(), tách dữ liệu create và update của SKU, sau đó kiểm tra bằng cách chạy seed hai lần trên database local để xác nhận giá, tồn kho và ảnh được giữ nguyên.

## Kết luận

Qua task này, em hiểu cách tổ chức seed, bảo toàn dữ liệu khi chạy lại và đồng bộ tài liệu với code thực tế. Em cũng hiểu contract-check chỉ kiểm tra cấu trúc schema và danh sách route, không thay thế kiểm thử nghiệp vụ API.

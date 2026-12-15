# Khóa nút giảm theo mức tối thiểu của Kit

## Thay đổi

PM Liêm yêu cầu khóa nút trừ tại mức tối thiểu, giải thích rõ, xem localhost và cập nhật website. API trả minimumQuantity từ hàm needed đã có. Giữ nguyên nhu cầu, đồ mang sẵn, sức chứa/quy cách, giá, tồn và ngân sách. Không thay rule đã phát hành.

UI khóa nút đúng mức và hiển thị Tối thiểu ... / Vì sao không giảm được. Phần giải thích mở bằng chuột/chạm/bàn phím dù nút trừ bị khóa, kèm nút mở form Đồ mang sẵn. Hover nút có giải thích, aria-describedby nối gợi ý. Ô nhập dùng min tương ứng, nhập dưới giới hạn sẽ phục hồi giá trị và báo tại dòng, không gửi request sai. Tăng/giảm phần dư, đổi SKU, Bỏ món và các cơ chế khác giữ nguyên.

## Localhost cho PM

Chạy npm ci, npm run build -w api, node scripts/preview-kit-minimum.cjs. Mở http://127.0.0.1:4182/tao-bo?scenario=PICNIC&people=3. Server chỉ bind loopback, không đọc .env, không DB/AI hay ghi ra ngoài. KitService/engine thật, SKU/rule fixture riêng, có banner phân biệt. Không phải minh chứng dữ liệu quản trị hoặc AI production.

1. Ba người, không mang sẵn: bình/hộp tối thiểu ba, dấu trừ khóa. Mở Vì sao không giảm được để đọc.
2. Tăng bình lên bốn, giảm về ba được và khóa lại.
3. Trong giải thích, chọn Khai báo đồ mang sẵn, tích Bình nước và để một. Chỉ cần mua hai bình.
4. Đổi thảm bốn chỗ sang hai chỗ: số tấm tối thiểu từ một thành hai. Khăn giấy tính theo số tờ mỗi gói.
5. Nhập tay hai khi tối thiểu ba: khôi phục ba, báo tại dòng và không gọi adjust.

## Kiểm tra

- Backend 670/670 (66 tệp), gồm chín ca mới: shared/personal/pack/owned/mua thêm/đổi SKU.
- Unit web 35/35.
- UI nút giảm 12/12 desktop/mobile, service/engine thật, fixture riêng.
- Hồi quy Kit AI 26/26 desktop/mobile, API mô phỏng.
- Lint hai ứng dụng, build API/web và diff check đạt.
- Đã mở localhost qua trình duyệt, đọc giải thích và ảnh giao diện.

Không sửa tệp QA cũ, đơn hàng, giỏ, thanh toán, quản trị hoặc giá production. Không dùng kiểm tra mock/fixture làm QA nghiệm thu lại. Backend tiếp tục xác thực khi request vượt UI. CI và phiên bản production được đối chiếu sau merge/deploy.


## Triển khai và kiểm tra website thật

PR #1017 đã merge vào048111438f66fa894066c8673d138f7e3cafa087, CI check/contract-check/Vercel preview thành công. Render dep-dcgrjrc9v7es73afqs0g báo Deploy succeeded/Live lúc05:09:25 GMT+7 ngày16/12/2026. Vercel production thành công. Health qua website và trực tiếp Render đều200, sha0481114.

Năm ca API production đạt: bộ ba người trả minimumQuantity3 cho bình, tăng lên4 được, giảm về3 được và tổng tiền quay lại giá trị ban đầu, ép giảm2 vẫn422 đúng ruleId, mang sẵn1 tính lại minimumQuantity2. Trên UI Guest thật đã mở giải thích, kiểm tra nút khóa ở3, hoạt động ở4, khóa lại ở3, và mở form mang sẵn1 để thấy ngưỡng2. Không ghi giỏ/đơn/thanh toán/giá hoặc dữ liệu quản trị.

[Minh chứng API và quan sát UI](evidence/kit-minimum-20261216/production-verification.json). Localhost4182 vẫn mở cho PM với fixture riêng. Ghi nhận này được nối thêm sau triển khai, giữ kết quả trước theo đúng thời điểm.

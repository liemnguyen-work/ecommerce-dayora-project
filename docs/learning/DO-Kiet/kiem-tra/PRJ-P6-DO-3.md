# Kiểm tra kiến thức PRJ-P6-DO-3

## 1. Blueprint đủ biến và chạy migration

- [x] Khai báo các biến SePay và Gemini trong `render.yaml` để khi dựng lại dịch vụ trên Render, nhóm biết cần cấp cấu hình nào. `prisma migrate deploy` áp dụng các migration còn thiếu trước khi API khởi động. Bỏ bước này có thể khiến API truy vấn vào bảng hoặc cột chưa tồn tại.

## 2. File mẫu biến môi trường

- [x] Các file `.env.example` cho biết API và web cần những biến nào khi cài trên máy mới. Nếu thiếu biến cấu hình Supabase ở web, nút đăng nhập Google/Facebook có thể bị ẩn. Nếu URL `/dang-nhap/callback` chưa nằm trong danh sách cho phép, Supabase có thể từ chối chuyển hướng đăng nhập.

## 3. CI kiểm tra Prisma schema

- [x] `npx prisma validate` kiểm tra schema của API trước khi tạo Prisma Client. Nếu bỏ bước này, CI mất chốt kiểm tra riêng và lỗi schema có thể chỉ xuất hiện ở bước tạo client hoặc build. Trong PR thử #996, kiểu `NoSuchPrismaType` làm bước validate dừng với lỗi `P1012`.

## 4. CI báo lỗi khi API lệch hợp đồng

- [x] Cờ `--strict-routes` biến route ngoài hợp đồng thành lỗi. Workflow dùng trực tiếp mã thoát của checker, nên PR thử #997 báo đỏ khi có `GET /orders/ci-contract-probe` mà hợp đồng chưa khai báo. Với cấu hình cũ, route này chỉ tạo ghi chú và job vẫn có thể xanh.

## 5. Chỗ khó nhất

- [x] Lúc đầu mình tập trung vào việc bỏ `continue-on-error`, nhưng checker vốn chỉ ghi chú khi code có thêm route và vẫn trả mã `0`. Cách sửa là bật `--strict-routes` trong CI để trường hợp đó trả mã `1`. PR thử #997 xác nhận job đỏ đúng vì route thiếu trong hợp đồng.

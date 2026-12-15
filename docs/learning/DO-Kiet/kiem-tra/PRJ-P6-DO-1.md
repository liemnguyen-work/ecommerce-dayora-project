# Kiểm tra kiến thức — PRJ-P6-DO-1

## 1. Khai báo biến Gemini

`GEMINI_API_KEY` cho phép backend gọi Gemini, còn `GEMINI_MODEL` xác định model cần dùng. Khai báo hai biến trong `render.yaml` và `.env.example` giúp người triển khai biết cần cấu hình gì. Nếu backend thiếu khóa lúc chạy, nút **Điền giúp tôi** sẽ không tạo được gợi ý.

## 2. Ghi cách cấu hình trên Render

Hướng dẫn giúp người triển khai biết lấy khóa ở đâu, nhập vào đúng service QA hoặc Production và kiểm tra bản **Live** đã nhận cấu hình. Nếu bỏ qua bước này, người triển khai có thể cấu hình trên QA trong khi web chính vẫn gọi backend Production.

## 3. Ghi biên bản xác nhận

Biên bản ghi thời điểm, môi trường, SHA và kết quả thực tế để reviewer có thể đối chiếu. Ca có khóa trên Production trả HTTP `201`, điền đúng form và tạo bộ thành công. Ca thiếu khóa chưa có minh chứng xác nhận HTTP `503`.

## 4. Chỗ khó nhất

Lúc đầu web chính gọi `POST /api/kits/ai-parse` và nhận HTTP `404`. Tôi kiểm tra lại SHA đang Live trên Render, xác nhận commit `7fd2228` có route này rồi thử lại sau khi cập nhật cấu hình Production. Request trả HTTP `201` và form điền đúng **Picnic, 4 người, ngân sách 500.000 đồng**.

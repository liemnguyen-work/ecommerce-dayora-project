# Cấu hình Gemini trên Render

## Chuẩn bị khóa

Lấy khóa Gemini DAYORA đã được bàn giao trong Proton Pass. Nếu nhóm cần cấp khóa mới, người quản lý khóa mở https://aistudio.google.com/apikey, chọn đúng dự án DAYORA và dùng Create API Key.

## Cấu hình API trên Render

1. Mở https://dashboard.render.com và chọn Web Service của môi trường cần cấu hình. Khi kiểm thử P6 trên QA, chọn `dayora-api-qa`.
2. Vào **Environment → Environment Variables**. Bấm **Edit** hoặc **Add variable** và điền hai biến sau.

   | Key | Value |
   | --- | --- |
   | `GEMINI_API_KEY` | Khóa Gemini của môi trường đích, lấy từ kho được cấp quyền |
   | `GEMINI_MODEL` | `gemini-flash-lite-latest` |

3. Nếu bản build hiện tại đã có tính năng Gemini, chọn **Save and deploy** để áp dụng biến môi trường. Nếu cần triển khai bản có mã nguồn mới, chọn commit cần triển khai trong **Deploys** rồi chờ trạng thái **Live**.
4. Ghi SHA đang Live. Trên QA, mở `https://dayora-api-qa.onrender.com/api/health` để kiểm tra API đã khởi động. Ghi kết quả gọi tính năng Gemini riêng trong biên bản kiểm thử.

## Quản lý khóa

- Trong `render.yaml`, khai báo `GEMINI_API_KEY` với `sync: false`. Giữ giá trị trống trong `apps/api/.env.example`.
- Lưu khóa ở backend Render hoặc file `.env` local. Web gọi backend NestJS để sử dụng Gemini.
- Giữ khóa trong Proton Pass hoặc kênh riêng được cấp quyền. Che giá trị khóa trong ảnh chụp và log dùng làm minh chứng.

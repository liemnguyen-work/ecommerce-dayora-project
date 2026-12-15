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

## Biên bản nghiệm thu cấu hình khóa AI

| Thời điểm (GMT+7) | Môi trường / SHA backend | Ca kiểm tra | Kết quả thực tế | Người xác nhận |
| --- | --- | --- | --- | --- |
| 10/12/2026 23:44:06 | Vercel → Render Production / `7fd2228` | Có khóa. Nhập “Picnic 4 người ở công viên, ngân sách 500k”, bấm Điền giúp tôi rồi tạo bộ. | `POST /api/kits/ai-parse` trả HTTP `201 Created`. Form tự điền Picnic, 4 người và ngân sách 500.000 đồng. Tạo bộ thành công, tổng ước tính 1.179.000 đồng. Web cảnh báo vượt ngân sách 679.000 đồng. | Kiệt. Chờ QA Ngọc xác nhận. |
| Chưa xác nhận thời điểm chạy thiếu khóa | Vercel → Render Production | Kiểm tra phản hồi khi thiếu `GEMINI_API_KEY`. | Request quan sát được vẫn trả HTTP `201 Created`. Chưa xác nhận request này chạy trên bản deploy thiếu khóa, nên chưa có minh chứng cho HTTP `503` và luồng tạo bộ thủ công trong điều kiện thiếu khóa. | Chờ kiểm tra lại. |

# Biên bản kiểm thử IDOR

- Ngày chạy: 09/12/2026.
- Người thực hiện: Hoàn, với hỗ trợ của Codex.
- Môi trường: API DAYORA-QA `https://dayora-api-qa.onrender.com/api` và database Supabase DAYORA-QA riêng. SHA đang triển khai trên API chưa được xác minh tại thời điểm chạy; nhánh làm báo cáo là `prj/p5-bd1-1`, HEAD `e3fa44f`.
- Dữ liệu: hai tài khoản CUSTOMER A và B được tạo riêng cho kiểm tra; thông tin đăng nhập và cookie không lưu trong báo cáo. B tạo một đơn và một dòng giỏ bằng API.
- Trước khi kiểm tra chéo: đăng nhập hai tài khoản thành công; B gọi chi tiết đơn của mình nhận HTTP 200. Đã kiểm tra dòng giỏ thuộc tài khoản B trong database QA.

## Kết quả truy cập chéo

| Route | Phiên | Tài nguyên | Mong đợi | Quan sát | Kết quả |
|---|---|---|---:|---:|---|
| GET /api/orders/:id | A | Đơn của B | 404 | 404 | Đạt |
| POST /api/orders/:id/cancel | A | Đơn của B | 404 | 404 | Đạt |
| POST /api/payments/sepay/:orderId | A | Đơn của B | 404 | 404 | Đạt |
| DELETE /api/cart/items/:id | A | Dòng giỏ của B | 404 | 404 | Đạt |

Đơn B có ID `f20dda9a-5a2a-4332-8bab-3486f708e03c`, dòng giỏ B có ID `fdd33bab-58a2-4ca8-be67-ea6c908ca669`. Sau các request, truy vấn database ghi nhận đơn vẫn `PENDING_PAYMENT` / `UNPAID` và dòng giỏ còn tồn tại tại thời điểm kiểm tra. Đơn có thời hạn giữ hàng 15 phút, trạng thái có thể thay đổi sau đó.

## Cách thực hiện

Dùng Node.js gửi request HTTPS tới API QA. Đăng ký và đăng nhập hai tài khoản thử; dùng cookie của B tạo giỏ, xem trước và tạo đơn; tạo lại một dòng giỏ cho B. Sau khi B xem được đơn của mình, gửi bốn request trong bảng bằng cookie của A; đọc trạng thái đơn và sự tồn tại của dòng giỏ qua database QA với xác thực TLS. Không lưu cookie hoặc mật khẩu trong báo cáo.

Đã gặp một lần kiểm tra tài khoản vừa tạo chưa tìm thấy trong truy vấn database ngay sau đăng nhập. Lần thử lại với tài khoản thử mới và kiểm tra lại có chờ ngắn đã xác nhận được hai tài khoản trước khi thực hiện các ca trên; nguyên nhân lần đầu chưa được xác định.

## Kết luận và giới hạn

Bốn trường hợp truy cập chéo nêu trên trả 404, đúng kết quả mong đợi tại thời điểm kiểm tra; dữ liệu kiểm tra là dữ liệu thử. Đây không phải kết luận cho toàn bộ route hay mọi phiên bản triển khai. Cần reviewer/QA đối chiếu SHA API QA với commit cần nghiệm thu và kiểm tra độc lập.

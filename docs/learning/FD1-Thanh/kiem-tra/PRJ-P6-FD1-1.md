# PRJ-P6-FD1-1 — Kiểm tra kiến thức

- [x] **Ô mô tả AI trong Kit Builder:** Nêu tác dụng nhập nhu cầu/ý tưởng bằng ngôn ngữ tự nhiên để AI tự gợi ý cấu hình/sản phẩm phù hợp; nếu bỏ đi sẽ mất tính năng tạo nhanh bằng AI; khi AI lỗi khách vẫn có thể chọn thủ công từng món/thành phần như bình thường.
- [x] **Lộ trình mẫu trên trang chủ:** Nêu việc giúp khách hình dung cách dùng thực tế qua các kịch bản có sẵn; nếu bỏ sẽ mất tính năng điền sẵn (prefill) hoặc khởi tạo nhanh từ ví dụ mẫu, khiến khách mới dễ bị bỡ ngỡ không biết bắt đầu từ đâu.
- [x] **Dải AI ở trang sản phẩm:** Nêu cách dải này nhận câu mô tả của khách rồi chuyển hướng (redirect) kèm dữ liệu (query param/state) sang trang Kit Builder để xử lý; trang sản phẩm không gọi trực tiếp API AI mà chỉ làm cầu nối truyền input.
- [x] **CSS cho ba vị trí:** Nêu mục đích đảm bảo giao diện tương thích (responsive) trên cả màn hình laptop phổ biến và điện thoại; nếu bỏ qua, người dùng mobile dễ bị vỡ layout, tràn màn hình ngang, chữ/nút bị che khuất hoặc khó bấm.
- [x] **Khó khăn thực tế:** Lúc đầu thấy giao diện chưa đẹp mình có góp ý giao diện đã được Codex giải thích và fix lại cho đẹp.

## Luyện tập thêm

- **Vì sao trang sản phẩm chỉ chuyển mô tả:** Vì toàn bộ form thông tin chuyến đi và bộ xử lý gợi ý (Kit Engine) nằm ở Kit Builder; chuyển sang đó xử lý tập trung một chỗ sẽ đỡ lặp code và dễ cho khách chỉnh sửa tiếp.
- **Khi tổng tiền vượt ngân sách:** Giao diện nên hiện dòng thông báo/nhãn cảnh báo rõ ràng (ví dụ: "Vượt ngân sách dự kiến...") kèm gợi ý khách có thể bỏ bớt hoặc đổi món khác để không hiểu nhầm là tính sai.

Góp ý khi luyện tập: Kit Builder là giao diện hiển thị và gửi yêu cầu; Kit Engine xử lý tại backend.

# PRJ-P4-FD1-1 — Kiểm tra kiến thức

- [x] **Nhập chuyến đi:** Khách hàng nhập loại chuyến đi, số người, ngân sách và đồ đã có để backend làm cơ sở đề xuất bộ đồ phù hợp. Thiếu form, khách không thể cung cấp các điều kiện và đồ sẵn có để hệ thống tính toán đúng nhu cầu.

- [x] **Tạo và hiển thị bộ:** API trả danh sách sản phẩm gợi ý, lý do lựa chọn và tổng chi phí dự kiến để khách xem xét. Thiếu thông tin này, khách không biết nên chuẩn bị món gì và chi phí có phù hợp ngân sách không. Luồng dữ liệu thật đang chờ RuleSet.

- [x] **Chỉnh bộ và đưa vào giỏ:** Khách có thể bỏ bớt món hoặc thay đổi lựa chọn theo nhu cầu, rồi thêm cả bộ vào giỏ trong một thao tác. Việc đổi biến thể và đưa bộ thật vào giỏ đang chờ tích hợp và kiểm thử.

- [x] **Giữ bộ khi đăng nhập:** Bộ tạm được lưu trong sessionStorage để tiếp tục xử lý sau đăng nhập. Bản mẫu đã được kiểm tra khôi phục; luồng tự thêm bộ thật vào giỏ vẫn đang chờ kiểm thử.

- [x] **Khó khăn thực tế:** API trả lỗi 503 vì chưa có RuleSet. Theo yêu cầu kiểm tra, Codex gọi API và truy vấn database chỉ đọc, xác định bảng RuleSet đang trống. Đang chờ Châu chuẩn bị dữ liệu để tiếp tục thử.

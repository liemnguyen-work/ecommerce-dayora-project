# Kiểm tra kiến thức PRJ-P3-PD-1

- [x] **Bước 1 — Khảo sát trang chi tiết đơn:** Làm vậy để kiểm tra người mua có phân biệt được trạng thái đơn, thanh toán và giao hàng, đồng thời đọc được sản phẩm, địa chỉ và tổng tiền trên desktop lẫn mobile. Bỏ bước này không làm chức năng tự hỏng, nhưng có thể bỏ sót hai huy hiệu dễ nhầm và việc chưa hiển thị thời hạn giữ hàng.

- [x] **Bước 2 — Khảo sát trang tài khoản:** Làm vậy để kiểm tra đủ bốn tab, trạng thái có dữ liệu và trạng thái rỗng ở hai kích thước màn hình. Bỏ bước này không làm test tự thất bại, nhưng nhóm sẽ thiếu minh chứng về điều hướng mobile, hai huy hiệu trong danh sách đơn và nút xem sản phẩm khi chưa có đơn.

- [x] **Bước 3 — Tổng hợp đề xuất:** Làm vậy để chuyển các điểm đã quan sát thành việc sửa cụ thể, có mức ưu tiên và người phụ trách. Nếu bỏ qua, chức năng hiện tại vẫn chạy nhưng Thành và Phúc khó biết điểm nào cần sửa trước, điểm nào chỉ là cải tiến hoặc còn phải xác minh.

- [x] **Chỗ khó nhất:** Lúc đầu tôi xem ảnh điều hướng VNPay như minh chứng cho luồng thanh toán của task. Sau khi nhóm chuyển sang SePay, tôi sửa báo cáo để ghi rõ đó chỉ là kết quả kiểm tra lịch sử; luồng chuyển khoản QR cần được kiểm tra riêng trên phiên bản mới.
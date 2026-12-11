# PRJ-P6-FD1-7 — Kiểm tra kiến thức

- [x] **1. Hộp thoại hủy đơn**

  Dùng phím Tab hoặc Shift + Tab để di chuyển giữa các nút, Enter hoặc Space để xác nhận, và Esc để đóng hộp thoại. Khi đóng hộp thoại, tiêu điểm bàn phím cần tự động quay trở lại đúng nút đã mở hộp thoại đó.

  Nếu thiếu hỗ trợ, người khiếm thị sử dụng trình đọc màn hình, người gặp hạn chế về vận động khó dùng chuột hoặc người dùng chỉ thao tác bằng bàn phím sẽ gặp khó khăn.

- [x] **2. Trang Checkout**

  Khi tải giỏ hoặc tính tổng tiền thất bại, trang cần hiển thị thông báo lỗi rõ ràng và cung cấp nút “Thử lại” để khách chủ động tải lại mà không bị kẹt ở màn hình trống.

- [x] **3. Quy tắc chọn đồ đổi tại checkout**

  Khi khách đặt hàng mà bộ trong giỏ được tạo theo quy tắc cũ không còn khớp với quy tắc mới, hệ thống báo sự thay đổi từ phiên bản cũ → phiên bản mới, kèm nút “Tạo lại bộ” dẫn đến `/tao-bo` để khách chọn lại theo quy tắc hiện hành.

- [x] **4. Giỏ hàng chặn theo tồn kho**

  Khi số lượng đạt mức tồn tối đa, nút + bị khóa; nếu giỏ có cảnh báo thiếu tồn, nút thanh toán bị khóa kèm lời giải thích. Backend vẫn kiểm tra lại tồn kho khi khách đặt hàng, tránh đặt vượt số lượng thực tế.

  Nút “Xóa” và “Xóa giỏ” cần hỏi xác nhận trước khi thực hiện để tránh khách lỡ tay xóa giỏ hàng.

- [x] **5. Khung trang và hồ sơ cá nhân**

  `lang="vi"` khai báo ngôn ngữ chính cho trình duyệt và công cụ hỗ trợ như trình đọc màn hình. Trang 404 giúp khách quay lại trang chủ khi truy cập nhầm đường dẫn; `/#trips-title` đưa khách đến khối ba chuyến đi trên trang chủ.

  Số điện thoại được kiểm tra bắt đầu bằng `0` hoặc `+84`, theo sau là 9 chữ số, giúp hạn chế nhập sai định dạng.

- [x] **6. Khối bán chạy**

  Khối hiển thị sản phẩm được sắp xếp theo số lượng bán, giúp khách nhận biết các mặt hàng được nhiều người chọn mua. Nếu API trả về danh sách rỗng, trang hiện “Hiện chưa có sản phẩm bán chạy”; khi tải lỗi có thông báo và nút “Thử lại”.

- [x] **7. Chỗ khó nhất: Khối bán chạy báo không tải được**

  Vấn đề nằm ở kết nối giữa frontend và backend: server backend thử nghiệm đã trả về dữ liệu nhưng trình duyệt chặn lại do cấu hình CORS chưa cho phép địa chỉ của trang thử nghiệm truy cập.

  Mình đã kiểm tra lỗi trên trình duyệt, khởi động lại backend với cấu hình bổ sung địa chỉ trang thử vào danh sách được phép, kiểm tra lại phản hồi từ API, sau đó tải lại trang thì khối bán chạy hiển thị sản phẩm.

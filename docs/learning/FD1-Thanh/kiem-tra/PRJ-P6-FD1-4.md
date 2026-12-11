# PRJ-P6-FD1-4 — Kiểm tra kiến thức

- [x] **Voucher không hợp lệ:** Chỉ lưu mã sau khi kiểm tra hợp lệ để đảm bảo trạng thái đơn hàng luôn chính xác và tránh áp dụng nhầm ưu đãi sai điều kiện. Nếu vẫn mang mã bị từ chối sang checkout, khách dễ hiểu nhầm là đã được giảm giá thành công, dẫn đến hụt hẫng khi thanh toán hoặc gặp lỗi tính sai tổng tiền ở bước chốt đơn.

- [x] **Tóm tắt đơn:** Danh sách món giúp khách đối chiếu lại đúng tên sản phẩm, số lượng, phân loại và giá tiền lần cuối trước khi thanh toán. Dùng ngôn ngữ đời thường thay cho từ kỹ thuật như “server” giúp khách dễ hiểu chuyện gì đang xảy ra (ví dụ: “Hệ thống đang bận, vui lòng thử lại”), giảm cảm giác hoang mang khi gặp sự cố.

- [x] **Đăng nhập trước checkout:** Tham số `reason=checkout` giúp trang đăng nhập nhận biết khách đang trong luồng thanh toán để hiển thị thông báo phù hợp (như “Vui lòng đăng nhập để tiếp tục đặt hàng”), còn `next=/thanh-toan` giúp điều hướng khách quay lại đúng trang checkout ngay sau khi đăng nhập xong mà không phải thao tác lại từ đầu. (Lưu ý: phần lời giải thích chi tiết ở bước này vẫn đang chờ Phúc).

- [x] **Tiêu đề tab:** Đặt tiêu đề tab riêng cho từng trang giúp khách dễ dàng nhận diện và chuyển đổi nhanh khi mở nhiều tab cùng lúc, đồng thời dễ tìm lại trang cần thiết trong lịch sử duyệt web. Nếu bỏ qua phần này, mọi tab đều hiển thị chung một tên mặc định gây nhầm lẫn và mất thời gian tìm kiếm.

- [x] **Khó khăn thực tế:** Ví dụ với voucher yêu cầu đơn tối thiểu nhưng hệ thống chỉ báo chung chung “Chưa đạt đơn tối thiểu” khi đơn đang ở mức 298.000 ₫. Hiện tại mình đã kiểm tra được logic chặn áp mã khi chưa đủ điều kiện, nhưng phần tính toán và hiển thị cụ thể số tiền còn thiếu cho khách vẫn đang chờ Hoàn xử lý.

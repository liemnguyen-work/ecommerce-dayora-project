# PRJ-P6-FD1-5 — Kiểm tra kiến thức

- [x] **Đổi đầu vào thì không dùng bộ cũ:** Khi khách đổi từ 2 sang 5 người, bộ cũ cần được làm mờ/vô hiệu hóa (hoặc hiện trạng thái đang tải) và khóa nút "Đưa vào giỏ" để báo hiệu dữ liệu đang cập nhật. Nếu bỏ bước này và vẫn cho bấm, khách dễ thêm nhầm gói của 2 người vào giỏ, dẫn đến thiếu đồ khi sử dụng hoặc phải quay lại xóa giỏ hàng làm lại.

- [x] **Bố cục 3 cột và 1 cột:** Trên máy tính, bố cục 3 cột giúp khách bao quát toàn bộ luồng từ trái sang phải: nhập nhu cầu → xem danh sách món gợi ý → kiểm tra tổng tiền và thêm vào giỏ. Trên điện thoại, việc xếp dọc 1 cột giúp nội dung vừa vặn màn hình nhỏ; nếu bỏ qua mà giữ nguyên chia cột sẽ gây tràn ngang, chữ quá bé và bắt khách phải vuốt ngang rất bất tiện.

- [x] **Nhóm Thiết yếu / Thêm nếu cần:** Việc tách 2 nhóm giúp khách phân biệt rõ đâu là món cốt lõi bắt buộc và đâu là món phụ để dễ cân đối ngân sách hoặc chủ động bỏ tích nếu khách đã tự mang sẵn món thiết yếu đó ở nhà, đồng thời các dòng tùy chọn chưa có sản phẩm cần cho phép khách bấm chọn/thêm thủ công khi cần. Nếu gộp chung tất cả, khách dễ rối mắt và bỏ sót đồ quan trọng (phần trạng thái mặc định chưa chọn vẫn cần kiểm tra lại với backend của Hoàn).

- [x] **Tự tính lại khi đổi đầu vào:** Sau khoảng 400 ms kể từ lúc khách ngừng chỉnh số người hoặc ngân sách, giao diện sẽ tự động gửi yêu cầu tính toán lại và hủy bỏ các request cũ trước đó để tránh tình trạng dữ liệu trả về sau đè lên dữ liệu mới nhất. Nếu không hủy request cũ và vẫn mở nút thêm giỏ lúc đang tải, hệ thống dễ hiển thị sai gói gợi ý cuối cùng hoặc cho khách chốt nhầm đơn cũ.

- [x] **Thông báo lỗi AI:** Cần tách rõ: nếu AI không hiểu mô tả thì nhắc khách nhập lại rõ ràng hơn, còn nếu lỗi mạng hoặc dịch vụ thì báo hệ thống đang bận để khách thử lại sau. Nếu dùng chung một câu báo lỗi, khách có thể hiểu nhầm và loay hoay sửa đi sửa lại câu mô tả trong khi thực tế chỉ cần tải lại trang hoặc chờ mạng ổn định.

- [x] **Khó khăn thực tế:** Lúc đầu trang desktop để một khoảng trống lớn bên phải khi chưa tạo bộ gợi ý làm bố cục bị lệch và thiếu cân đối, nên mình đã góp ý Codex hiển thị sẵn khung xem trước/trạng thái chờ trực quan và tự cập nhật ngay khi đổi thông số như ảnh tham khảo. Sau khi sửa, mình đã kiểm tra lại trên nhiều kích thước màn hình desktop để chắc chắn khoảng trống biến mất và dữ liệu tự nhảy mượt mà.

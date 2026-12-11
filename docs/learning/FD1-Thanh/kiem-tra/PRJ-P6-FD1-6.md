# PRJ-P6-FD1-6 — Kiểm tra kiến thức

- [x] **Loại đồ engine hiểu:** Nếu giao diện cho chọn một loại đồ mà engine chưa có quy tắc xử lý, khi tạo bộ hệ thống sẽ bỏ qua món đó hoặc xử lý sai lệch. Vì vậy, mục "Túi đựng đồ" đã được bỏ khỏi danh sách lựa chọn trên giao diện để đồng bộ với engine.

- [x] **Số lượng đồ đã có:** Với nhóm 5 người nhưng mới có 2 bình nước thì thực tế vẫn thiếu 3 bình. Nếu hệ thống chỉ ghi nhận "đã có bình" mà không rõ số lượng, nó sẽ hiểu là đã đủ và không gợi ý mua thêm, dẫn đến thiếu đồ cho chuyến đi.

- [x] **AI điền số lượng:** Với câu "đi biển 4 người, đã có 4 bình nước", AI cần điền số người là 4, hoạt động là đi biển, tích chọn Bình nước và điền số lượng đã có là 4. Nếu bỏ sót con số 4, khách sẽ phải mất công tự nhập tay lại, hoặc hệ thống sẽ tính sai thành chưa có bình nào và gợi ý mua dư.

- [x] **Bộ thiếu món vẫn vào giỏ:** Khi khách bỏ bình nước, cảnh báo cần thông báo rõ bộ đồ đang bị thiếu món cần thiết. Các món còn chọn vẫn được đưa vào giỏ dưới dạng các món lẻ (hoặc bộ tùy chỉnh) chứ không gọi là bộ đầy đủ, để khách biết rõ mình chưa mua đủ tiêu chuẩn gợi ý.

- [x] **Phiên bản quy tắc và ngân sách:** Dòng phiên bản giúp xác định bộ đồ được tính theo bộ quy tắc nào. Ô ngân sách cho phép để trống khi khách không giới hạn chi tiêu, nhưng nếu nhập thì phải là số dương (nên nhập 0 cần báo lỗi); nếu không kiểm tra trước, dữ liệu không hợp lệ này sẽ bị gửi thẳng đi gây sai lệch logic tính toán ở bước sau.

- [x] **Khó khăn thực tế:** Không có khó khăn đáng kể.

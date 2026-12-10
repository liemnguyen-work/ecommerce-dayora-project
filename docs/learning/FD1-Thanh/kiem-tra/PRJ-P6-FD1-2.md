# PRJ-P6-FD1-2 — Kiểm tra kiến thức

- [x] **Giữ body lỗi trong api.ts:** Việc giữ lại toàn bộ body lỗi giúp giao diện đọc được mã quy tắc vi phạm (`ruleId`) và số tiền bị vượt (`overBy`) thay vì chỉ hiển thị một câu báo lỗi chung chung. Nếu chỉ giữ lại `message`, nút nâng ngân sách sẽ thiếu đi con số `overBy` chính xác để tự động tính toán mức ngân sách mới cần đề xuất cho khách.
- [x] **Chọn SKU cho món tùy chọn:** Nút “Chọn món” giúp khách chủ động chọn hoặc đổi sang phân loại (SKU) khác theo ý muốn. Danh sách lựa chọn này được lấy từ API `/kits/options`, và backend sẽ tự động tính lại số lượng dựa trên nhu cầu, sức chứa/quy cách cũng như kiểm tra các ràng buộc hiện có.
- [x] **Hiện lỗi ngay dưới món:** Hiển thị lỗi ngay bên dưới từng món giúp khách biết chính xác sản phẩm nào đang gặp vấn đề để sửa trực tiếp, thay vì phải tự dò tìm cả danh sách. Khi một món được sửa thành công, thông báo lỗi của riêng món đó sẽ biến mất, còn lỗi của các món khác vẫn được giữ nguyên cho đến khi chúng cũng được xử lý xong.
- [x] **Nâng ngân sách và thử lại:** Khi API báo vượt ngân sách, hệ thống sẽ lấy khoản bị vượt (`overBy`) làm tròn lên trước rồi mới cộng vào ngân sách cũ (ví dụ ngân sách 300.000đ, vượt 788.000đ sẽ làm tròn thành 790.000đ để ra mức mới là 1.090.000đ). Sau khi khách bấm nút, hệ thống sẽ gửi lại thay đổi vừa bị từ chối và chỉ cập nhật mức ngân sách mới này khi thao tác thành công.
- [x] **Khó khăn thực tế:** Lúc làm thực tế, mình thấy màu cảnh báo lỗi hơi nhạt và khi đổi hai loại ly cùng giá thì tổng tiền không đổi nên khó biết hệ thống đã cập nhật chưa. Mình đã góp ý để Codex chỉnh màu cảnh báo rõ hơn, sau đó mình tự kiểm tra lại bằng cách thử đổi qua lại các món, cố tình làm vượt ngân sách để bấm nâng rồi đối chiếu tên SKU và số lượng trên giao diện (riêng ca SKU hết tồn thì chưa test).

## Luyện tập thêm

1. **Thử lại thất bại:** Nếu lần gọi API thử lại vẫn thất bại, giao diện phải giữ nguyên mức ngân sách cũ và danh sách món trước đó chứ không được tự ý lưu con số mới. Đồng thời, hệ thống cần hiển thị thông báo lỗi mới nhất ngay dưới món đang thao tác để khách biết lý do vì sao vẫn chưa đổi được.
2. **Hai SKU cùng giá:** Tổng tiền không đổi là hoàn toàn bình thường vì đơn giá (79.000đ) và số lượng của cả hai món đều bằng nhau nên tổng phép nhân vẫn giữ nguyên. Để biết chắc chắn đã đổi đúng SKU, mình cần kiểm tra tên/mã phân loại (SKU) hiển thị ngay trên dòng món đó ở giao diện đã cập nhật sang món mới chưa, hoặc xem lại dữ liệu trả về từ API.

Góp ý khi luyện tập: dòng món hiện có thể không hiện mã SKU; nếu hai món cùng tên, cần kiểm tra SKU trong dữ liệu API trả về.

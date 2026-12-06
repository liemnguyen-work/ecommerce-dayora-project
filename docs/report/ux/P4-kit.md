# P4 — Báo cáo đánh giá trải nghiệm Kit Builder

**Mã công việc:** PRJ-P4-PD-1.3  
**Người thực hiện:** Trần Gia Đạt (PD Đạt)

## 1. Phạm vi đánh giá

Kiểm tra luồng từ trang `/tao-bo` đến giỏ hàng trên DAYORA chạy local. Các điểm được xem xét gồm cách hiển thị đồ đã có, thao tác đổi món, cảnh báo vượt ngân sách và phần tóm tắt chi phí trong giỏ.

## 2. Kết quả kiểm thử

**Kịch bản:** Chuẩn bị một buổi picnic ăn nhẹ cho 4 người, ngân sách 600.000đ và đã có sẵn thảm đủ chỗ cho 4 người.

- Kit Builder ghi nhận đủ 4 chỗ ngồi từ thảm đã có. Số lượng cần mua thêm là 0 và chi phí cho dòng này là 0đ.
- Màn hình gợi ý hiển thị tiền hàng 1.472.000đ và phí giao dự kiến 30.000đ. Tổng chi phí là 1.502.000đ, vượt ngân sách 902.000đ.
- Thao tác đưa cả bộ vào giỏ thành công. Tổng chi phí trong giỏ khớp với màn hình gợi ý.

Đạt tự kiểm thử trên môi trường local, sau đó đối chiếu với hai lượt thử của 2 bạn ngoài nhóm. Cả hai đều tạo bộ và thêm vào giỏ thành công, với kết quả tương tự lượt tự kiểm thử. Số liệu chi phí ở trên lấy từ lượt tự kiểm thử của Đạt. Báo cáo chưa ghi thời gian thao tác hoặc nhận xét riêng của từng người.

## 3. Đề xuất cải tiến

| # | Đề xuất | Ưu tiên | Căn cứ từ quản sát trên giao diện |
|---|---|---|---|
| 1 | Khi thảm đã đủ chỗ, hiển thị **“Đã có thảm cho 4 người”** và ẩn nút **Chọn món** ở dòng đó. | **P1 — Cao** | Sau khi tạo bộ, dòng `seating` có số lượng 0 và giá 0đ nhưng vẫn hiện nút **Chọn món**. Cách hiển thị này có thể khiến người dùng tưởng cần mua thêm thảm. |
| 2 | Thêm gợi ý đổi sang món rẻ hơn hoặc bỏ món không thiết yếu ngay cạnh cảnh báo vượt ngân sách. | **P2 — Trung bình** | Màn hình báo vượt 902.000đ nhưng chưa hướng dẫn người dùng nên điều chỉnh món nào để giảm chi phí. |
| 3 | Với dòng đã có sản phẩm được gợi ý, đổi nhãn nút từ **Chọn món** thành **Đổi món**. | **P2 — Trung bình** | Dòng gợi ý 4 bình nước đã có sản phẩm cụ thể nhưng vẫn dùng nhãn **Chọn món**, khiến mục đích của nút chưa rõ. |
| 4 | Đổi màu riêng tiêu đề **Tạm tính** sang màu sáng `#FFFDF7` trên nền xanh đậm. | **P3 — Thấp** | Ở trang giỏ hàng, tiêu đề **Tạm tính** bị chìm. Các dòng tiền hàng, phí giao và tổng dự kiến vẫn đọc được. |
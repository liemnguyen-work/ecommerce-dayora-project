# P4 — Báo cáo đánh giá trải nghiệm Kit Builder

**Mã công việc:** PRJ-P4-PD-1.3  
**Người thực hiện:** Trần Gia Đạt (PD Đạt)

## 1. Phạm vi đánh giá

Kiểm tra luồng từ trang `/tao-bo` đến giỏ hàng trên DAYORA chạy local. Các điểm được xem xét gồm cách hiển thị đồ đã có, thao tác đổi món, cảnh báo vượt ngân sách và phần tóm tắt chi phí trong giỏ.

# P4 — Báo cáo đánh giá trải nghiệm Kit Builder

**Mã công việc:** PRJ-P4-PD-1.1 và PRJ-P4-PD-1.3

**Người thực hiện:** Trần Gia Đạt (PD Đạt)

## 1. Phạm vi đánh giá

Kiểm tra luồng từ trang `/tao-bo` đến giỏ hàng trên DAYORA chạy local. Nội dung đối chiếu gồm chọn tình huống, nhập nhu cầu, đọc kết quả gợi ý, đổi món, kiểm tra chi phí và thêm bộ vào giỏ.

### 1.1. Đối chiếu Kit Builder ở 1366 px và 390 px

- **Ngày tổng hợp minh chứng:** 08/12/2026.
- **Phiên bản kiểm tra:** DAYORA chạy local. Mã commit của lượt chụp chưa được xác minh.
- **Kịch bản:** Picnic ăn nhẹ cho 4 người, ngân sách 600.000đ, có sẵn thảm đủ chỗ cho 4 người.

| Phần tử | Yêu cầu K11 | Thực tế ở 1366 px | Thực tế ở 390 px | Mức độ | Minh chứng |
|---|---|---|---|---|---|
| Chọn tình huống | Hiển thị ba lựa chọn Picnic, Hẹn hò và Đi biển. | Ba thẻ ảnh nằm cùng một hàng. Thẻ **Picnic ăn nhẹ** có viền cho biết đang được chọn. | Ba thẻ xếp dọc, vẫn hiện đủ ảnh và tên từng lựa chọn. | Không ghi nhận sai lệch trong ảnh. | [1366 px](../images/p4/kit-1366.webp) · [390 px](../images/p4/kit-390.webp) |
| Số người, ngân sách và đồ đã có | Cho chọn số người từ 1 đến 8, nhập ngân sách và khai báo đồ đã có. | Hiển thị số người, ô ngân sách và các lựa chọn đồ đã có. Khi chọn thảm, có ô nhập sức chứa của thảm. | Các nhóm nhập nằm lần lượt theo chiều dọc. Trong ảnh thấy số người là 4, thảm được chọn và ô sức chứa hiện bên dưới. | Không ghi nhận trường nhập bị che trong ảnh. | [1366 px](../images/p4/kit-1366.webp) · [390 px](../images/p4/kit-390.webp) |
| Bộ gợi ý và đổi món | Phân biệt món thiết yếu và tùy chọn, giải thích lý do gợi ý và cho phép đổi món. | Có nhãn **Món thiết yếu** và **Tùy chọn**. Dòng thảm hiện mã `seating`, ghi còn thiếu 0, giá 0đ nhưng vẫn hiện **Chọn món**. Các dòng đã có sản phẩm gợi ý cũng dùng nhãn **Chọn món**. | Các thẻ kết quả xếp dọc. Dòng `seating` vẫn hiện nút **Chọn món** dù đã đủ chỗ. Nhãn **Chọn món** ở dòng này xuống hai dòng. | **Cao** với dòng thảm đã đủ nhưng vẫn mời chọn món. **Trung bình** với nhãn nút đổi món chưa rõ nghĩa. | [1366 px](../images/p4/kit-1366.webp) · [Kết quả 390 px](../images/p4/kit-over-budget-390.webp) |
| Tóm tắt chi phí và thêm vào giỏ | Hiển thị tiền hàng, phí giao, tổng tiền và nút thêm vào giỏ. | Khung **Chi phí dự kiến** nằm bên phải danh sách gợi ý. Nút **Đưa cả bộ vào giỏ hàng** hiện trong khung. | Khung chi phí nằm sau danh sách gợi ý. Ảnh cho thấy tổng tiền và nút thêm vào giỏ đều hiển thị đầy đủ ở cuối danh sách. | Không thấy nút bị che trong ảnh. Hành vi của khung khi cuộn chưa xác minh. | [1366 px](../images/p4/kit-1366.webp) · [Kết quả 390 px](../images/p4/kit-over-budget-390.webp) |
| Cảnh báo vượt ngân sách | Hiện cảnh báo và số tiền vượt ngay trong phần chi phí. | Tổng chi phí là **1.502.000đ**, vượt ngân sách **902.000đ**. Cảnh báo nằm ngay trên nút thêm vào giỏ. | Cảnh báo vẫn hiển thị trong khung chi phí ở cuối danh sách, ngay trên nút thêm vào giỏ. | **Trung bình.** Có số tiền vượt nhưng chưa gợi ý người dùng nên đổi hoặc bớt món nào. | [1366 px](../images/p4/kit-1366.webp) · [Vượt ngân sách ở 390 px](../images/p4/kit-over-budget-390.webp) |

## 2. Kết quả kiểm thử

Đạt tự kiểm thử trên môi trường local với kịch bản ở mục 1.1.

- Kit Builder ghi nhận đủ 4 chỗ ngồi từ thảm đã có. Số lượng cần mua thêm là 0 và chi phí cho dòng này là 0đ.
- Tiền hàng là 1.472.000đ và phí giao dự kiến là 30.000đ. Tổng chi phí là 1.502.000đ, vượt ngân sách 902.000đ.
- Thao tác đưa cả bộ vào giỏ thành công. Tổng chi phí trong giỏ khớp với màn hình gợi ý.

Hai người dùng ngoài nhóm cũng tạo bộ và thêm vào giỏ thành công, với kết quả tương tự lượt tự kiểm thử. Các số liệu chi phí ở trên lấy từ lượt tự kiểm thử của Đạt. Báo cáo chưa ghi thời gian thao tác hoặc nhận xét riêng của từng người.

## 3. Đề xuất cải tiến

| # | Đề xuất | Ưu tiên | Căn cứ quan sát |
|---|---|---|---|
| 1 | Khi thảm đã đủ chỗ, hiển thị **Đã có thảm cho 4 người** và ẩn nút **Chọn món** ở dòng đó. | **P1 — Cao** | Dòng `seating` có số lượng 0 và giá 0đ nhưng vẫn mời chọn món, dễ khiến người dùng tưởng cần mua thêm thảm. |
| 2 | Thêm gợi ý đổi sang món rẻ hơn hoặc bỏ món không thiết yếu ngay cạnh cảnh báo vượt ngân sách. | **P2 — Trung bình** | Màn hình báo vượt 902.000đ nhưng chưa hướng dẫn người dùng nên điều chỉnh món nào. |
| 3 | Với dòng đã có sản phẩm gợi ý, đổi nhãn nút từ **Chọn món** thành **Đổi món**. | **P2 — Trung bình** | Dòng gợi ý 4 bình nước đã có sản phẩm cụ thể nhưng nút vẫn ghi **Chọn món**. |
| 4 | Đổi màu riêng tiêu đề **Tạm tính** trong giỏ hàng sang màu sáng `#FFFDF7`. | **P3 — Thấp** | Trong lượt tự kiểm thử, tiêu đề bị chìm trên nền xanh đậm. Các dòng tiền hàng, phí giao và tổng dự kiến vẫn đọc được. |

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
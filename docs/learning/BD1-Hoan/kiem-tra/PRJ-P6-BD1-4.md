# PRJ-P6-BD1-4 — Kiểm tra kiến thức

## 1. Món tùy chọn mặc định không chọn

- [x] Em để món tùy chọn mặc định không được chọn để khách tự quyết định có thêm món đó vào bộ kit hay không. Nhờ vậy, tổng tiền ban đầu không tự cộng thêm những món khách chưa yêu cầu.

Nếu bỏ quy tắc này và hệ thống tự chọn món tùy chọn, bộ kit có thể có thêm sản phẩm ngoài ý muốn, làm tăng tổng tiền hoặc khiến bộ kit vượt ngân sách. Các ca test kiểm tra trạng thái mặc định và tổng tiền của bộ kit có thể bị ảnh hưởng.

## 2. Nhãn tiếng Việt cho công dụng

- [x] Em thêm nhãn tiếng Việt để khách dễ hiểu công dụng của từng nhóm sản phẩm. Ví dụ, thay vì chỉ thấy mã `drink` hoặc `seating`, khách có thể thấy “Nước uống” hoặc “Chỗ ngồi”.

Nếu bỏ nhãn, chức năng tính toán có thể vẫn hoạt động dựa trên mã công dụng, nhưng giao diện có thể hiển thị mã kỹ thuật, khiến khách khó hiểu. Các ca test kiểm tra nhãn hiển thị tiếng Việt cũng có thể không đạt.

## 3. Báo số tiền thiếu để dùng voucher

- [x] Em bổ sung thông tin số tiền còn thiếu để đạt điều kiện dùng voucher để khách biết cần mua thêm bao nhiêu nếu muốn áp dụng ưu đãi.

Ví dụ, voucher yêu cầu đơn hàng tối thiểu 200.000 đồng, trong khi giá trị được xét hiện tại là 150.000 đồng, hệ thống báo khách còn thiếu 50.000 đồng.

Nếu bỏ phần này, hệ thống vẫn có thể kiểm tra điều kiện voucher, nhưng khách sẽ không biết cụ thể vì sao chưa dùng được hoặc cần thêm bao nhiêu. Ca test kiểm tra số tiền còn thiếu, nếu có, sẽ bị ảnh hưởng.

## 4. Chỗ khó nhất trong task

- [x] Trong task này em không gặp khó khăn lớn về kỹ thuật. Điều em phân vân ban đầu là có cần thông báo các thay đổi cho những thành viên khác hay không, vì các thay đổi có thể liên quan đến phần giao diện và chức năng mà các bạn đang phụ trách.

Sau đó, em đã gửi thông tin thay đổi cho các thành viên liên quan nắm để thuận tiện phối hợp và kiểm tra khi tích hợp.

## Làm rõ sau đối chiếu

Theo bảng nhãn hiện tại, `drink_personal` là “Bình mang nước” và `seating` là “Thảm / chỗ ngồi”; `drink` chưa nằm trong bảy nhãn cụ thể. Đã có test kiểm tra số tiền voucher còn thiếu; test đó sẽ fail nếu bỏ thông tin cần kiểm tra.

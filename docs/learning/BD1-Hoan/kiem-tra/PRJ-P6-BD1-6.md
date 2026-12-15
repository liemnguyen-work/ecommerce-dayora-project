# PRJ-P6-BD1-6 — Kiểm tra kiến thức

## 1. Giảm giá sản phẩm tính thật

- [x] Trả lời

Em xử lý để giá giảm của sản phẩm được **đưa vào phép tính thực tế**, thay vì chỉ hiển thị trên giao diện. Khi có giá giảm hợp lệ, hệ thống dùng giá đó để tính thành tiền và tổng đơn.

Nếu bỏ bước này, khách có thể thấy một mức giá trên giao diện nhưng tổng tiền vẫn tính theo giá gốc. Các test kiểm tra **giá sản phẩm, thành tiền và tổng đơn sau giảm giá** có thể bị ảnh hưởng.

## 2. Phí giao một nguồn, theo vùng từ địa chỉ

- [x] Trả lời

Em dùng một nguồn tính phí giao hàng thống nhất và xác định vùng giao dựa trên địa chỉ khách chọn. Nhờ vậy, các bước liên quan có thể dùng cùng cơ sở để tính phí.

Nếu mỗi nơi tự tính theo cách khác nhau, phí hiển thị trong giỏ và phí khi checkout có thể bị lệch. Nếu không dùng thông tin vùng từ địa chỉ, hệ thống có thể áp dụng sai mức phí. Các test kiểm tra **phí giao theo địa chỉ và tổng tiền đơn hàng** có thể bị ảnh hưởng.

## 3. Thông báo lỗi Kit và ngân sách dương

- [x] Trả lời

Em xử lý thông báo lỗi Kit để khi khách nhập dữ liệu hoặc điều chỉnh bộ kit không hợp lệ, hệ thống trả thông báo giúp khách biết cần sửa gì. Đồng thời, ngân sách được kiểm tra để đảm bảo là **một giá trị dương** theo yêu cầu.

Nếu bỏ phần này, khách có thể nhận thông báo khó hiểu hoặc không biết vì sao thao tác thất bại. Ngân sách không hợp lệ cũng có thể đi vào bước tính bộ kit. Các test kiểm tra **thông báo lỗi và điều kiện ngân sách** có thể bị ảnh hưởng.

## 4. Một quy tắc số điện thoại

- [x] Trả lời

Em thống nhất quy tắc kiểm tra số điện thoại để các chức năng liên quan xử lý dữ liệu theo cùng một cách.

Nếu mỗi nơi dùng một quy tắc khác nhau, số điện thoại có thể được chấp nhận ở bước này nhưng bị từ chối ở bước khác. Điều đó gây khó khăn khi khách nhập hoặc cập nhật thông tin. Các test kiểm tra **định dạng số điện thoại** ở những chức năng liên quan có thể bị ảnh hưởng.

## 5. Kích thước SKU và service không dùng

- [x] Trả lời

Em rà soát thông tin kích thước SKU và các phần service không còn dùng để dữ liệu, mã nguồn rõ ràng và phù hợp hơn với phần đang sử dụng. Với những trường liên quan đến phản hồi API, em đã chỉnh sửa; các thành viên liên quan sẽ đối chiếu thêm khi tích hợp.

Nếu không rà soát, hệ thống có thể giữ lại thông tin hoặc đoạn xử lý không cần thiết, khiến việc bảo trì và đối chiếu API khó hơn. Ngược lại, nếu xóa một trường mà phần khác vẫn cần, chức năng tích hợp hoặc test liên quan có thể bị lỗi.

## 6. Điều khó nhất

- [x] Trả lời

Điều em thắc mắc nhất là khi Vite thông báo có **file JavaScript lớn**, em chưa rõ cảnh báo đó có ảnh hưởng đến ứng dụng hay không. Sau khi tìm hiểu, em hiểu đây là cảnh báo về kích thước file: ứng dụng vẫn có thể hoạt động, nhưng file lớn có thể làm thời gian tải lâu hơn, nhất là khi mạng chậm. Em đã thực hiện tối ưu để giảm kích thước file.

Ngoài ra, em chưa rõ một **trường không có trong phản hồi API** có cần xóa hay không. Em đã chỉnh sửa phần liên quan và thông báo để các thành viên khác đối chiếu khi làm phần của họ. Phần này vẫn cần được kiểm tra lại khi tích hợp.

# Tự kiểm tra kiến thức PRJ-P5-BD1-1

- [x] Bước 1: Kiểm tra tài khoản
- [x] Bước 2: Chặn token cũ
- [x] Bước 3: Ghi biên bản IDOR
- [x] Điều khó nhất

## 1. Kiểm tra tài khoản

Em kiểm tra tài khoản để hệ thống biết người đang gửi yêu cầu là ai và lấy thông tin mới nhất của người đó từ cơ sở dữ liệu. Sau khi kiểm tra token trong cookie, Guard gọi `AuthService.getUser` và gắn thông tin tài khoản vào `request.user` để các chức năng phía sau sử dụng.

Nếu bỏ bước lấy tài khoản từ cơ sở dữ liệu, hệ thống có thể thiếu thông tin như vai trò người dùng, dẫn đến việc phân quyền không chính xác. Đồng thời, hệ thống cũng không phát hiện được tài khoản đã bị khóa hoặc đã bị xóa. Test kiểm tra người dùng đang hoạt động và phân quyền theo vai trò có thể không đạt.

## 2. Chặn token cũ

Em làm bước này để xử lý trường hợp người dùng đã đăng nhập nhưng sau đó tài khoản bị khóa, trong khi token cũ vẫn còn hạn. Với mỗi request đến route được bảo vệ, hệ thống kiểm tra lại trạng thái `isActive`. Nếu tài khoản đã bị khóa hoặc không còn tồn tại, API trả về 401 Unauthorized.

Nếu bỏ bước kiểm tra này, người bị khóa vẫn có thể dùng cookie cũ để gọi các API được bảo vệ cho đến khi token hết hạn. Vì vậy, test “token cũ của user bị khóa không còn truy cập được” sẽ không đạt.

Ví dụ dễ hiểu: Token giống như thẻ ra vào còn hạn. Khi tài khoản bị khóa, hệ thống vẫn phải kiểm tra lại trạng thái của người dùng để không cho thẻ đó tiếp tục sử dụng.

## 3. Ghi biên bản IDOR

Em ghi biên bản IDOR để có minh chứng về kết quả kiểm thử quyền sở hữu dữ liệu. Em dùng hai tài khoản độc lập: tài khoản A thử truy cập đơn hàng hoặc tài nguyên của tài khoản B, sau đó ghi lại route, cách kiểm tra, mã HTTP thực tế và kết luận.

Theo yêu cầu của dự án, khi A truy cập tài nguyên của B, kết quả mong đợi là 404, giúp hạn chế tiết lộ tài nguyên đó có tồn tại hay không.

Nếu bỏ biên bản thì chức năng không tự động bị hỏng, vì biên bản là tài liệu ghi nhận kết quả, không phải phần code chặn truy cập. Tuy nhiên, nhóm sẽ thiếu bằng chứng để đối chiếu và khó xác nhận những route nào đã được kiểm tra, kết quả thực tế ra sao.

## 4. Điều khó nhất

Phần này em không gặp khó khăn lớn về cách làm. Vướng mắc ban đầu của em là không đăng nhập được tài khoản API QA để dùng làm tài khoản kiểm thử. Việc đó khiến em chưa thể lấy phiên đăng nhập để thực hiện các bước kiểm tra ngay. Sau đó, em thực hiện đăng nhập lại thì đã thành công và có thể tiếp tục làm phần test.

## Câu hỏi luyện thêm

### 1. Token còn hạn nhưng tài khoản đã bị xóa

Hệ thống nên trả về 401 Unauthorized. Vì dù token còn hạn và chữ ký hợp lệ, Guard vẫn gọi `AuthService.getUser` để kiểm tra tài khoản trong database. Nếu không tìm thấy tài khoản, hệ thống không thể xác nhận người dùng còn hợp lệ nên từ chối request.

Nói dễ hiểu: token hợp lệ không có nghĩa là tài khoản vẫn tồn tại và được phép sử dụng hệ thống.

### 2. Một route trả 404 có đủ chứng minh không có IDOR?

Chưa đủ. Kết quả 404 đó chỉ cho thấy trong lần kiểm tra này, tài khoản A không xem được đơn hàng của B qua route `GET /api/orders/:id`. Các route khác có thể có cách xử lý và kiểm tra quyền sở hữu riêng.

Vì vậy, cần tiếp tục thử truy cập chéo với những route liên quan như hủy đơn, thanh toán và xóa sản phẩm trong giỏ hàng, rồi ghi lại mã phản hồi thực tế. Đồng thời, nên kiểm tra tài khoản B vẫn truy cập được tài nguyên của mình để chắc chắn kết quả 404 không chỉ do ID sai hoặc tài nguyên không tồn tại.

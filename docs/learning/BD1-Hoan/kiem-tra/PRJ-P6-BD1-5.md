# PRJ-P6-BD1-5 — Kiểm tra kiến thức

## 1. Lưu tỉnh/thành và quận/phường

- [x] Trả lời

Em lưu thông tin tỉnh/thành và quận/phường để địa chỉ giao hàng có đầy đủ khu vực, giúp hệ thống và bộ phận xử lý đơn xác định nơi cần giao. Thông tin này cũng có thể được các phần liên quan sử dụng để tính phí hoặc đối chiếu phạm vi giao hàng, tùy cách nhóm tích hợp.

Nếu bỏ các trường này, địa chỉ có thể thiếu thông tin cần thiết hoặc dữ liệu không được lưu và trả lại đầy đủ. Những chức năng và test kiểm tra **lưu, cập nhật hoặc đọc địa chỉ** có thể bị ảnh hưởng.

## 2. Giỏ giữ phiên bản quy tắc

- [x] Trả lời

Giỏ hàng giữ phiên bản quy tắc để hệ thống biết bộ kit trong giỏ đã được tính theo **phiên bản RuleSet nào**. Khi quy tắc thay đổi, hệ thống có cơ sở để so sánh bộ kit cũ với quy tắc hiện hành.

Nếu bỏ thông tin phiên bản, đến lúc checkout hệ thống khó phát hiện giỏ được tạo theo quy tắc đã thay đổi. Khi đó, đơn hàng có nguy cơ được xử lý với thông tin không còn phù hợp. Test kiểm tra **lưu và so sánh phiên bản quy tắc** cũng có thể bị ảnh hưởng.

## 3. Checkout so phiên bản và lưu snapshot

- [x] Trả lời

Khi checkout, hệ thống so phiên bản quy tắc của giỏ với phiên bản cần áp dụng để phát hiện dữ liệu bộ kit đã cũ. Nếu có chênh lệch, hệ thống xử lý theo quy định của dự án trước khi tiếp tục tạo đơn.

Sau đó, hệ thống lưu **snapshot**, tức là bản ghi lại thông tin tại thời điểm đặt hàng. Việc này giúp nhóm đối chiếu lại đơn theo dữ liệu lúc khách đặt, kể cả khi quy tắc hoặc thông tin sản phẩm thay đổi về sau.

Nếu bỏ bước so phiên bản, hệ thống có thể không phát hiện bộ kit đang dùng quy tắc cũ. Nếu bỏ snapshot, việc xem lại và đối chiếu thông tin đã được dùng khi tạo đơn sẽ khó chính xác hơn. Các test về **checkout với phiên bản cũ** và **lưu dữ liệu đơn hàng** có thể bị ảnh hưởng.

## 4. Hủy đơn và thanh toán chờ

- [x] Trả lời

Em xử lý hủy đơn gắn với thanh toán đang chờ để **trạng thái đơn hàng và trạng thái thanh toán được quản lý nhất quán**. Khi khách hủy một đơn chưa hoàn tất thanh toán, hệ thống cần xử lý cả bản ghi thanh toán liên quan theo quy tắc của dự án.

Nếu bỏ phần này, có thể xảy ra tình trạng đơn đã hủy nhưng thanh toán vẫn được ghi nhận là đang chờ, gây khó khăn khi theo dõi và xử lý các bước tiếp theo. Những test về **hủy đơn có thanh toán chờ** và kiểm tra trạng thái liên quan có thể bị ảnh hưởng.

## 5. Điều khó nhất

- [x] Trả lời

Điều em chưa rõ nhất là **có cần đợi Thành hoàn thành và gửi phần tích hợp để làm ngay cùng nhau hay không**.

Sau khi trao đổi, em hiểu rằng Thành sẽ thực hiện phần tích hợp sau. Vì vậy, em tiếp tục hoàn thành phần việc của mình; nếu cần đối chiếu hoặc điều chỉnh giữa hai phần, nhóm sẽ thực hiện khi Thành tiến hành tích hợp.

Hiện tại, phần phối hợp đó **vẫn cần được kiểm tra sau khi tích hợp**, nên em chưa kết luận rằng toàn bộ luồng giữa hai phần đã hoạt động hoàn chỉnh.

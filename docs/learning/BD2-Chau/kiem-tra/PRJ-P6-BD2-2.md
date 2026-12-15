# PRJ-P6-BD2-2 - Kiểm thử và Innovation

**Người thực hiện:** BD2 Châu

## Checklist kiến thức

## 1. Bước 1 - Tạo và sửa nhóm hàng

### Làm vậy để làm gì?

Mục đích là hoàn thiện chức năng quản trị nhóm hàng (Category), cho phép Admin tạo và chỉnh sửa nhóm hàng thông qua API thay vì phải thao tác trực tiếp trong cơ sở dữ liệu.

Em xử lý việc ánh xạ dữ liệu giữa slug và code để phù hợp với cấu trúc Category hiện tại, không cần thay đổi schema hay tạo migration không cần thiết.

Việc kiểm tra dữ liệu đầu vào và giá trị trùng lặp giúp tránh tạo nhóm hàng không hợp lệ hoặc gây xung đột khi lưu vào database.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu bỏ chức năng này, Admin không thể tạo hoặc chỉnh sửa nhóm hàng thông qua giao diện quản trị. Các API chưa triển khai có thể tiếp tục trả về 501 Not Implemented.

Nếu bỏ kiểm tra trùng lặp, việc tạo Category có code đã tồn tại có thể gây lỗi database thay vì trả về lỗi phù hợp cho Frontend.

Các test tạo nhóm hàng, cập nhật nhóm hàng và xử lý dữ liệu không hợp lệ sẽ không đạt.

## 2. Bước 2 - Liệt kê và tạo SKU

### Làm vậy để làm gì?

SKU là từng biến thể cụ thể của một sản phẩm, có thể khác nhau về màu sắc, kích thước, giá bán hoặc tồn kho.

Em bổ sung chức năng liệt kê SKU có phân trang và lọc theo productId để Admin dễ dàng quản lý các biến thể thuộc từng sản phẩm.

Phân trang mặc định là 20 và giới hạn tối đa là 100 bản ghi nhằm tránh trả về quá nhiều dữ liệu trong một lần gọi API.

Khi tạo SKU, Backend cần kiểm tra Product có tồn tại hay không. Nếu không tồn tại thì trả về 404. Nếu code SKU bị trùng thì xử lý lỗi unique constraint P2002 của Prisma và trả về 409 Conflict.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu bỏ bộ lọc productId, Admin khó xác định SKU nào thuộc sản phẩm đang quản lý.

Nếu bỏ phân trang, API có thể trả về quá nhiều dữ liệu khi danh mục mở rộng, làm tăng thời gian truy vấn và tải dữ liệu.

Nếu không kiểm tra Product tồn tại hoặc code SKU bị trùng, API có thể phát sinh lỗi database hoặc trả về lỗi 500 không cần thiết.

Các test phân trang, lọc SKU theo Product, tạo SKU và xử lý lỗi 404, 409 sẽ không đạt.

## 3. Bước 3 - Sửa SKU nhận số thập phân

### Làm vậy để làm gì?

Các thông số kích thước sản phẩm như chiều dài, chiều rộng và chiều cao có thể là số thập phân, ví dụ 140.5 cm hoặc 12.5 cm.

Vì vậy, em điều chỉnh việc kiểm tra dữ liệu đầu vào để chấp nhận kích thước có một chữ số thập phân, phù hợp với kiểu Decimal trong Prisma và PostgreSQL.

Giới hạn tối đa là 99999.9, đồng thời kiểm tra dữ liệu không hợp lệ trước khi cập nhật database.

Em cũng xử lý điều kiện cập nhật để hạn chế việc ghi đè dữ liệu khi trạng thái SKU đã thay đổi trong quá trình xử lý yêu cầu.

Việc sử dụng Decimal giúp lưu trữ kích thước đúng độ chính xác cần thiết, thay vì làm tròn về số nguyên.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu chỉ cho phép số nguyên, Admin không thể nhập chính xác các kích thước như 12.5 cm.

Nếu bỏ validation, Backend có thể nhận số vượt giới hạn, sai độ chính xác hoặc giá trị không hợp lệ, dẫn đến lỗi khi ghi database.

Nếu không kiểm soát điều kiện cập nhật, hai yêu cầu chỉnh sửa gần nhau có thể gây xung đột dữ liệu.

Các test cập nhật kích thước thập phân, kiểm tra giới hạn, dữ liệu không hợp lệ và cập nhật đồng thời sẽ không đạt.

## 4. Bước 4 - Sửa voucher

### Làm vậy để làm gì?

Mục đích là cho phép Admin chỉnh sửa các thông tin của voucher sau khi đã tạo mà vẫn bảo đảm tính nhất quán của chương trình khuyến mãi.

Các trường được phép cập nhật gồm:

- description
- usageLimit
- perUserLimit
- startsAt
- endsAt
- minOrderValue
- maxDiscount

Các trường như code, percent, amount, usedCount và isActive không được chỉnh sửa tùy ý thông qua route cập nhật này.

Lý do là một voucher có thể đã được khách hàng sử dụng. Nếu thay đổi mã hoặc giá trị giảm giá tùy ý, dữ liệu lịch sử và điều kiện áp dụng voucher có thể không còn nhất quán.

Khi thay đổi usageLimit, Backend cần kiểm tra số lượt đã sử dụng thực tế. Không được đặt giới hạn mới thấp hơn usedCount.

Em sử dụng transaction và khóa dòng dữ liệu để hạn chế xung đột giữa việc Admin cập nhật voucher và khách hàng sử dụng voucher cùng thời điểm.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu bỏ chức năng chỉnh sửa, Admin không thể cập nhật thời hạn, mô tả hoặc giới hạn sử dụng của voucher.

Nếu cho phép sửa tất cả các trường, người dùng có thể thay đổi cả những dữ liệu không được phép, chẳng hạn usedCount.

Nếu không kiểm tra số lượt đã sử dụng, voucher có thể có usageLimit nhỏ hơn usedCount, khiến dữ liệu không hợp lệ.

Nếu không kiểm soát truy cập đồng thời, kết quả kiểm tra số lượt sử dụng có thể không còn chính xác tại thời điểm cập nhật.

Các test cập nhật voucher, từ chối trường không được phép, kiểm tra giới hạn sử dụng và xử lý xung đột dữ liệu sẽ không đạt.

## 5. Bước 5 - Lọc đơn theo ngày, ưu đãi theo thứ tự, JSON sai trả 400

### Làm vậy để làm gì?

Bước này giải quyết ba vấn đề khác nhau.

Thứ nhất, em bổ sung bộ lọc đơn hàng theo ngày để Admin có thể tìm kiếm các đơn phát sinh trong một khoảng thời gian cụ thể.

Đối với dữ liệu chỉ có ngày, Backend xác định khoảng thời gian theo múi giờ Việt Nam UTC+7. Ngày bắt đầu được tính từ đầu ngày, còn ngày kết thúc được xử lý bằng cách lấy mốc đầu ngày tiếp theo và sử dụng điều kiện nhỏ hơn mốc đó.

Cách này giúp bao gồm toàn bộ đơn hàng trong ngày kết thúc mà không bỏ sót các đơn phát sinh cuối ngày.

Đối với thời gian ISO cụ thể, Backend sử dụng đúng mốc thời gian được truyền vào. Nếu ngày không hợp lệ hoặc ngày bắt đầu lớn hơn ngày kết thúc thì trả về 400 Bad Request.

Thứ hai, em điều chỉnh thứ tự hiển thị chương trình khuyến mãi theo:

1. sortOrder tăng dần.
2. startsAt giảm dần.
3. id tăng dần.

Cách sắp xếp này giúp Admin kiểm soát thứ tự hiển thị và bảo đảm kết quả ổn định khi nhiều chương trình có cùng mức ưu tiên.

Thứ ba, em xử lý trường hợp JSON gửi lên API bị sai cú pháp để trả về 400 Bad Request thay vì 500 Internal Server Error.

JSON không hợp lệ là lỗi dữ liệu từ phía Client, không phải lỗi xử lý nội bộ của Backend.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu bỏ xử lý múi giờ, Admin có thể lọc sai ngày và bỏ sót các đơn hàng phát sinh gần thời điểm chuyển ngày.

Nếu không kiểm tra khoảng thời gian, API có thể nhận ngày sai hoặc khoảng ngày bị đảo ngược.

Nếu bỏ sortOrder, chương trình khuyến mãi có thể không hiển thị đúng thứ tự mà Admin mong muốn.

Nếu không xử lý JSON sai, Frontend có thể nhận lỗi 500 thay vì 400 và không xác định được nguyên nhân thực sự.

Các test lọc đơn theo ngày, kiểm tra ngày không hợp lệ, sắp xếp promotion và xử lý malformed JSON sẽ không đạt.

## 6. Bước 6 - Sản phẩm bán chạy

### Làm vậy để làm gì?

Mục đích là cung cấp danh sách sản phẩm bán chạy dựa trên dữ liệu bán hàng thực tế để Frontend hiển thị trên trang chủ.

Endpoint được triển khai:

`GET /api/products?sort=bestseller&limit=8`

Theo yêu cầu D10, Backend chỉ tính số lượng sản phẩm từ các đơn hàng:

- Có paymentStatus là PAID.
- Không có status là CANCELLED.
- Có Order.createdAt nằm trong 30 ngày gần nhất.

Em sử dụng Order.createdAt làm mốc thời gian thay vì Payment.paidAt theo phương án đã thống nhất với Liêm.

Điều này có nghĩa là đơn hàng được tạo ngoài khoảng 30 ngày sẽ không được tính, kể cả khi đơn mới được thanh toán trong khoảng thời gian này.

Em sử dụng groupBy theo skuId để tính tổng quantity từ OrderItem, sau đó ánh xạ mỗi SKU về Product tương ứng và cộng tổng số lượng bán của các SKU thuộc cùng sản phẩm.

Ví dụ:

- Product A có SKU 1 bán 5 và SKU 2 bán 10, tổng là 15.
- Product B có SKU 3 bán 12, tổng là 12.

Khi đó Product A đứng trước Product B.

Thứ tự sắp xếp được áp dụng là:

1. Tổng số lượng bán giảm dần.
2. isFeatured giảm dần.
3. createdAt giảm dần.
4. id tăng dần.

Nếu chưa có doanh số hợp lệ, tất cả sản phẩm có số lượng bán bằng 0. Khi đó Backend ưu tiên sản phẩm nổi bật, sau đó đến sản phẩm mới nhất.

Trường id được dùng làm tiêu chí cuối để kết quả luôn ổn định khi những tiêu chí trước bằng nhau.

Do model Product ban đầu chưa có createdAt, em bổ sung trường này vào Prisma schema và tạo migration.

Các sản phẩm cũ được backfill bằng cùng một mốc thời gian migration vì không có dữ liệu lịch sử đáng tin cậy để xác định ngày tạo thực tế.

Sản phẩm mới nhận createdAt mặc định khi được tạo. Việc chỉnh sửa Product hoặc chạy lại seed không được thay đổi createdAt.

Sau khi sắp xếp toàn bộ sản phẩm phù hợp, Backend mới áp dụng limit. Trường total vẫn phản ánh tổng số sản phẩm phù hợp trước khi giới hạn.

### Bỏ đi thì test hoặc chức năng nào hỏng?

Nếu không kiểm tra trạng thái thanh toán, các đơn chưa thanh toán có thể làm tăng doanh số không chính xác.

Nếu không loại bỏ đơn đã hủy, sản phẩm có thể được xếp hạng cao dựa trên giao dịch không còn hợp lệ.

Nếu bỏ giới hạn 30 ngày, các sản phẩm từng bán nhiều trong quá khứ có thể tiếp tục đứng đầu dù hiện tại không còn bán chạy.

Nếu chỉ cộng doanh số theo SKU mà không tổng hợp về Product, các biến thể của cùng sản phẩm sẽ không được tính đầy đủ.

Nếu bỏ createdAt, Backend không thể xác định chính xác sản phẩm mới hơn để thực hiện fallback khi không có doanh số.

Nếu bỏ id khỏi tiêu chí cuối, các sản phẩm có cùng doanh số, isFeatured và createdAt có thể không có thứ tự ổn định.

Nếu áp dụng limit trước khi sắp xếp, Backend có thể bỏ sót sản phẩm thực sự bán chạy.

Các test bestseller, lọc đơn hợp lệ, tổng hợp nhiều SKU, fallback, sắp xếp ổn định và giới hạn kết quả sẽ không đạt.

Frontend thuộc task PRJ-P6-FD1-7 cũng không thể hiển thị chính xác danh sách sản phẩm bán chạy.

## 7. Chỗ khó nhất trong task

### Vấn đề gặp phải

Phần khó nhất đối với em là bước 6, vì chức năng bestseller không chỉ liên quan đến sắp xếp dữ liệu mà còn liên quan đến nhiều bảng trong database, migration và việc tích hợp code của các thành viên khác.

Ban đầu, model Product chưa có createdAt nên không thể thực hiện đầy đủ yêu cầu ưu tiên sản phẩm mới nhất khi chưa có doanh số.

Ngoài ra, trong quá trình review bản code ban đầu, Liêm phát hiện phiên bản của em chưa giữ đầy đủ các trường schema mới của BD1-5 và chưa đồng nhất việc chuyển đổi Decimal sang number trong response catalog.

Nếu sử dụng trực tiếp phiên bản đó, Prisma Client có thể thiếu các trường mà thành viên khác đang sử dụng. Kích thước SKU cũng có thể được trả về dưới dạng chuỗi thay vì số.

### Cách khắc phục

Em xử lý bằng cách:

1. Bổ sung Product.createdAt với giá trị mặc định now().
2. Tạo migration backfill cho 26 Product hiện có bằng cùng một mốc thời gian kỹ thuật.
3. Không tự tạo ngày lịch sử giả cho sản phẩm.
4. Tổng hợp doanh số qua quan hệ OrderItem, Order, SKU và Product.
5. Sắp xếp theo tổng quantity, isFeatured, createdAt và id.
6. Tích hợp main mới nhất vào nhánh thực hiện.
7. Giữ nguyên các trường ruleSetVersion, kitSnapshot, province và district của thành viên khác.
8. Sử dụng chung helper publicSku để chuyển Decimal sang number cho danh sách, chi tiết và sản phẩm liên quan.
9. Bổ sung test sử dụng Prisma Decimal thật và kiểm tra kết quả sau khi serialize JSON.
10. Xóa Product.updatedAt khỏi API contract theo quyết định của Liêm, vì trường này không được triển khai trong schema.

### Kiểm tra sau khi sửa

Em sử dụng một database PostgreSQL local riêng để kiểm tra, không chạy migration trên database Supabase dùng chung.

Kết quả:

- Migration: 10/10 đã áp dụng thành công.
- Đối chiếu dữ liệu trước và sau migration: 7/7 PASS.
- Giữ nguyên 26 Product và 30 SKU.
- Seed hai lần không làm thay đổi createdAt.
- PostgreSQL bestseller: 10/10 PASS.
- Catalog test: 34/34 PASS.
- Toàn bộ Backend: 464/464 test PASS.
- Lint: PASS.
- Build Backend và Frontend: PASS.
- TypeScript theo cấu hình build: PASS.

Lệnh TypeScript kiểm tra toàn bộ file test vẫn báo lỗi tại các file Kit và Me không thay đổi so với main. Em không tự sửa các file ngoài phạm vi task để tránh ảnh hưởng đến công việc của thành viên khác.

Commit triển khai bước 6:

`46b373e728d47e92987d1bdab81bcdc504fb56d3`

### ## Kết luận

Qua bước này, em hiểu rằng khi triển khai một tính năng Backend, không chỉ cần viết đúng logic nghiệp vụ mà còn phải bảo đảm tính nhất quán của database, API contract và khả năng tương thích với code của các thành viên khác.

Em cũng hiểu rằng migration cần được kiểm tra trên database riêng trước khi triển khai lên môi trường dùng chung.

Unit test giúp kiểm tra từng trường hợp nghiệp vụ, còn kiểm thử với PostgreSQL thật giúp xác nhận truy vấn, migration và dữ liệu hoạt động đúng trong môi trường database thực tế.

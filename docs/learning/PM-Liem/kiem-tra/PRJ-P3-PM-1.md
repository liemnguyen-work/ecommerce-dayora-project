# Kiểm tra kiến thức — PRJ-P3-PM-1

Task: PRJ-P3-PM-1.4 · Người thực hiện: PM Liêm · Phạm vi: thanh toán SePay.

Tự trả lời từ trí nhớ bằng lời của mình, mỗi câu 1–3 dòng; không nhìn lại code và không dán câu trả lời của AI. Trả lời xong câu nào thì tự đánh dấu [x] câu đó.

- [x] **Bước 1:** Soạn tài liệu mô tả luồng thanh toán SePay để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

  Trả lời: Để hiểu rõ luồng thanh toán từ lúc tạo đơn hàng, khách chuyển khoản, SePay gửi webhook đến khi hệ thống cập nhật trạng thái đơn hàng. Nếu bỏ qua, chức năng không trực tiếp bị hỏng nhưng dễ kiểm thử thiếu hoặc sai các trường hợp thanh toán thành công, sai số tiền và cập nhật trạng thái đơn hàng.

- [x] **Bước 2:** Phân tích xác thực webhook SePay, kiểm tra dữ liệu và chống xử lý lặp để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

  Trả lời: Việc phân tích giúp nhóm xác định các điều kiện cần kiểm tra khi nhận webhook từ SePay, đảm bảo giao dịch hợp lệ và không bị xử lý trùng. Nếu bỏ tài liệu phân tích thì chức năng không trực tiếp bị hỏng, nhưng nhóm sẽ thiếu cơ sở xây dựng và kiểm thử hệ thống. Nếu bỏ các cơ chế kiểm tra trong chương trình thì có thể dẫn đến ghi nhận sai thanh toán hoặc trừ tồn kho nhiều lần.

- [x] **Bước 3:** Tổng hợp kết quả kiểm thử module thanh toán và lập biên bản để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

  Trả lời: Để ghi nhận các test đã thực hiện, kết quả Pass/Fail, lỗi phát hiện và tình trạng xử lý. Nếu bỏ qua, chức năng không trực tiếp bị hỏng nhưng sẽ khó theo dõi lỗi, kiểm thử lại và đánh giá module đã đủ điều kiện nghiệm thu hay chưa.

- [x] **Chỗ khó nhất:** Trong task này, lúc đầu mình sai hoặc chưa hiểu ở đâu? Mình đã kiểm tra và sửa thế nào? Kể đúng việc bản thân đã trải qua.

  Trả lời: Ban đầu em nghĩ webhook chỉ được gửi một lần cho mỗi giao dịch. Sau khi tìm hiểu thêm, em nhận ra SePay có thể gửi lại webhook khi gặp lỗi hoặc timeout. Vì vậy, em bổ sung tình huống webhook trùng ID giao dịch vào báo cáo kiểm thử để lưu ý rủi ro xử lý lặp.

## Luyện hỏi đáp bổ sung

Phần trả lời dưới đây do Liêm cung cấp trong chat; đây là lượt luyện với AI, chưa thay cho reviewer hoặc trưởng nhóm hỏi trên PR.

### 1. Nếu API đã ghi nhận thanh toán nhưng SePay bị timeout rồi gửi lại cùng ID giao dịch, hệ thống cần xử lý thế nào để không trừ tồn hai lần?

Hệ thống cần áp dụng cơ chế **Idempotency (chống xử lý lặp)**. Khi nhận webhook, hệ thống kiểm tra ID giao dịch đã được xử lý thành công hay chưa. Nếu đã xử lý thì chỉ trả về HTTP 200 mà không cập nhật lại đơn hàng hoặc trừ tồn kho lần nữa.

Ở phía database, cần đặt ràng buộc UNIQUE cho ID giao dịch và thực hiện ghi nhận thanh toán, chuyển trạng thái đơn hàng, trừ tồn kho trong cùng một transaction để tránh xử lý trùng kể cả khi hai webhook đến đồng thời.

### 2. Vì sao 25/25 test đạt và Gửi thử HTTP 200 vẫn chưa đủ chứng minh đơn QA đã chuyển sang PAID?

Vì 25/25 test đạt chỉ chứng minh các trường hợp nằm trong phạm vi kiểm thử đã đạt yêu cầu. HTTP 200 chỉ cho biết API đã phản hồi thành công, không đồng nghĩa với việc nghiệp vụ thanh toán đã hoàn tất.

Để chứng minh đơn QA đã chuyển sang PAID, cần kiểm tra thêm:

- ID giao dịch, mã đơn hàng và số tiền có khớp hay không.
- Trạng thái đơn hàng trong database thực sự chuyển sang PAID.
- Tồn kho được cập nhật đúng và chỉ một lần.
- Log hệ thống xác nhận webhook đã được xử lý thành công.

**Tóm lại:** HTTP 200 chứng minh phản hồi ở tầng giao tiếp API, còn trạng thái PAID phải được xác nhận ở tầng nghiệp vụ và dữ liệu thực tế.

### Nhận xét của AI sau lượt luyện

- Bốn câu chính đã trả lời đúng trọng tâm sau khi Liêm tự sửa câu2 và câu4; câu4 ghi rõ đóng góp vào báo cáo kiểm thử.
- Câu bổ sung1 đúng nguyên tắc. Trong dự án, khóa chống trùng là cặp provider/txnNo; thao tác ghi nhận sự kiện và tác động nghiệp vụ cần nằm trong cùng transaction. Chỉ trả thành công cho trường hợp lặp khi xác nhận sự kiện cũ đã được lưu, không nuốt mọi lỗi database.
- Câu bổ sung2 đúng về giới hạn bằng chứng. Gọi chính xác là Order.paymentStatus = PAID; ở ca đơn còn giữ hàng thanh toán thành công, Order.status = CONFIRMED. Hai trường trạng thái khác nhau; đơn hủy đã nhận tiền có thể giữ CANCELLED và paymentStatus = PAID để đối soát/hoàn tiền.
- Các ô đã tích ở trên chỉ ghi nhận Liêm đã trả lời, không phải reviewer đã nghiệm thu. Chưa có kết quả giao dịch QA mới hoặc phê duyệt của reviewer trong lượt này.

## Điều kiện hoàn thành

Sau khi tự trả lời, có thể nhờ AI phản biện từng câu và hỏi thêm hai câu để luyện. Chỉ kết luận hoàn thành khi file đã commit/push trên nhánh prj/p3-pm-1, có trong PR nhóm và reviewer hoặc trưởng nhóm đã hỏi hai câu để Liêm giải thích được mà không mở code. Không đánh dấu thay reviewer.

# Kiểm tra kiến thức — PRJ-P2-QA-1.5

- [ ] **1. Vì sao cần viết ca giỏ hàng?**
  Tớ muốn kiểm tra khi khách thêm, tăng giảm số lượng hoặc xóa sản phẩm thì giỏ có cập nhật đúng không. Nếu bỏ qua, lỗi như thêm cùng một món mà số lượng không cộng dồn, hoặc giỏ cho chọn vượt tồn, có thể lọt qua.

- [ ] **2. Vì sao cần viết ca voucher và phí giao?**
  Tớ kiểm tra mã có được áp đúng điều kiện và tổng thanh toán có tính đúng không. Chẳng hạn, đơn nội thành sau khi trừ voucher còn 499.999 đ thì vẫn có phí giao. Nếu lấy tiền trước giảm để xét ngưỡng, hệ thống có thể miễn phí giao nhầm.

- [ ] **3. Vì sao cần viết ca tranh tồn?**
  Tớ cho hai khách đặt gần như cùng lúc khi cùng một SKU chỉ còn một món. Kỳ vọng là chỉ một khách tạo được đơn, khách còn lại nhận lỗi hết hàng `409`, và hệ thống chỉ giữ đúng một món. Bỏ ca này thì có thể sót lỗi bán cùng món cuối cho cả hai khách.

- [ ] **4. Vì sao cần chạy ca P2, ghi kết quả và kiểm lại lỗi?**
  Tớ chạy ca để xem hệ thống thực tế có làm đúng như Expected không, rồi ghi Actual và minh chứng để người khác đối chiếu được. Khi lỗi được sửa, tớ chạy lại đúng tình huống đã lỗi để xác nhận bản sửa có hiệu quả.

- [ ] **5. Chỗ khó nhất khi làm P2 là gì?**
  Tớ từng gắn mã yêu cầu chưa đúng ở bảng ca. Sau khi reviewer góp ý, tớ sửa riêng cột FR: giỏ hàng là `FR09`, voucher là `FR13`, còn phí giao ở checkout và tranh tồn là `FR10`. Tớ giữ nguyên dữ liệu, thao tác và Expected của các ca.

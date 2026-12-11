
# PRJ-P6-BD2-1 — Seed mô tả và hướng dẫn sử dụng cho sản phẩm

**Người thực hiện:** BD2 Châu

## Checklist kiến thức
## Câu 1. Thêm description và guide cho mọi sản phẩm trong seed để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Việc bổ sung description và guide giúp khách hàng hiểu đặc điểm và cách sử dụng của 26 sản phẩm. Sử dụng upsert theo slug giúp chạy lại seed mà không tạo sản phẩm trùng lặp.

Nếu bỏ đi, trang chi tiết sản phẩm có thể thiếu nội dung mô tả và hướng dẫn sử dụng, đồng thời không đạt kiểm thử về tính đầy đủ của dữ liệu sản phẩm.

## Câu 2. Áp dữ liệu lên Supabase demo để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Mục đích là đưa nội dung sản phẩm từ mã nguồn vào database thực tế của website demo. Thay vì chạy toàn bộ seed, em sử dụng script riêng để cập nhật đúng description và guide, tránh ảnh hưởng đến giá, tồn kho và các dữ liệu khác.

Nếu bỏ bước này, dữ liệu trong seed đã có nhưng API trên website demo vẫn có thể trả về description và guide bằng null.

## Câu 3. Chỗ khó nhất trong task là gì? Lúc đầu sai ở đâu và sửa thế nào?

Khó nhất là cập nhật nội dung sản phẩm mà không ảnh hưởng đến dữ liệu đang sử dụng chung. Ban đầu phương án chạy toàn bộ seed có nguy cơ tác động đến nhiều dữ liệu ngoài phạm vi task.

Em chuyển sang script cập nhật riêng, có backup, preview, xác nhận SHA256, kiểm tra database đích và transaction để rollback khi xảy ra lỗi. Kết quả kiểm thử local đạt 12/12 unit test, 6/6 PostgreSQL test và 10/10 kiểm thử bảo vệ CLI.

## Kết luận

Qua task này, em hiểu cách sử dụng seed và upsert để bổ sung nội dung sản phẩm, đồng thời hiểu rằng việc cập nhật database dùng chung cần xác nhận đúng môi trường, sao lưu dữ liệu và giới hạn phạm vi thay đổi để tránh ảnh hưởng đến các chức năng khác.

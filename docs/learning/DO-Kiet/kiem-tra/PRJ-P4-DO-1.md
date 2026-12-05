# Kiểm tra kiến thức PRJ-P4-DO-1

- [x] Bước 1 — Cấu hình build web để làm gì? Bỏ đi thì chức năng hoặc kiểm tra nào hỏng?

Cấu hình build web. vercel.json cho Vercel biết cách cài dependencies, build workspace web và lấy kết quả từ apps/web/dist. Bỏ cấu hình này có thể khiến Vercel build sai workspace hoặc tìm sai thư mục chứa index.html và assets.

- [x] Bước 2 — Cấu hình rewrite để làm gì? Bỏ đi thì chức năng hoặc kiểm tra nào hỏng?

Cấu hình rewrite. /api/* được chuyển tới API trên Render, còn các đường dẫn web như /san-pham được đưa về index.html để React Router xử lý. Bỏ rewrite API thì /api/health trên miền web có thể không trả JSON. Bỏ rewrite web thì mở trực tiếp hoặc tải lại /san-pham có thể gặp 404.

- [x] Bước 3 — Cấu hình API để làm gì? Bỏ đi thì chức năng hoặc kiểm tra nào hỏng?

Cấu hình API. render.yaml khai báo cách Render build và chạy NestJS, kiểm tra /api/health và nhận biến môi trường. Thiếu JWT_SECRET hoặc DATABASE_URL thì API dừng khi khởi động, nên health check không truy cập được.

- [x] Phần nào khó nhất? Lúc đầu mình sai ở đâu và đã sửa thế nào?

Chỗ khó nhất. Trong lần kiểm tra local, curl báo không kết nối được vì API đã dừng. Log lần lượt chỉ ra thiếu JWT_SECRET rồi thiếu DATABASE_URL. Kiệt tạo khóa JWT tạm, điền chuỗi kết nối database thử nghiệm vào apps/api/.env, khởi động lại và xác nhận /api/health trả HTTP 200.

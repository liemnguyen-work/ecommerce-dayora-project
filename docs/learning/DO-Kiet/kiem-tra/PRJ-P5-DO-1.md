1. Cấu hình proxy. API chạy sau reverse proxy của Render. Cấu hình trust proxy bằng 1 giúp Express nhận diện IP máy khách qua một tầng proxy. Nếu bỏ cấu hình, req.ip có thể là IP của proxy, khiến log ghi sai IP và rate limit theo IP có thể tính nhiều người dùng vào cùng một nhóm.

2. Ghi quy trình deploy. RUNBOOK giúp người triển khai biết cần cấu hình gì trên Render và Vercel, chạy migration ở đâu và kiểm tra /api/health thế nào. Thiếu quy trình, người triển khai có thể bỏ sót migration hoặc để web gọi nhầm API.

3. Ghi biên bản kiểm tra. Biên bản lưu thời điểm, URL, SHA và kết quả thực tế để reviewer biết chính xác bản nào đã được kiểm tra. Trong lần này, Production trả HTTP 200, còn req.ip ghi nhận IP công khai trên QA. Thiếu biên bản, hai kết quả dễ bị hiểu nhầm là đo trên cùng một bản.

4. Phần khó nhất. Vướng ở chỗ Production vẫn chạy SHA 60b7066, còn cấu hình trust proxy đã được push lên nhánh P5. Kiệt kiểm tra mục Source trên Render, triển khai bản P5 lên QA, gọi /api/health và xem req.ip trong log ứng dụng để lấy minh chứng trên đúng môi trường.

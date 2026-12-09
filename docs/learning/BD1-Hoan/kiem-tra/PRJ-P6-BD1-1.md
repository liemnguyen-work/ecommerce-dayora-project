# PRJ-P6-BD1-1 — Kiểm tra kiến thức

## 1. Mỗi ca trong kit-ai.spec.ts

- [x] Kiểm tra text: văn bản rỗng, khoảng trắng, quá ngắn hoặc 301 ký tự bị từ chối 400 và không gọi Gemini.
- [x] Gửi schema, key và văn bản: request có API key, schema JSON và văn bản; phản hồi giả lập trả picnic 4 người, ngân sách 800.000 đồng và 201.
- [x] Lọc useType lạ và cắt note: speaker không có trong RuleSet bị loại, ghi chú bỏ thẻ HTML và dài tối đa 200 ký tự.
- [x] Thiếu key, lỗi mạng, timeout hoặc Gemini trả 429: hệ thống trả 503.
- [x] Giới hạn IP: 10 lượt đầu được xử lý, lượt 11 trả 429 kèm Retry-After và không gọi Gemini thêm.
- [x] AI trả people: 12 ngoài khoảng 1–8: hệ thống trả 422.
- [x] Gemini trả JSON hỏng: hệ thống trả 502.

Các ca dùng fetch giả lập, không gọi Gemini thật. Ca 800k chưa chứng minh Gemini thật tự chuyển 800k thành 800.000.

## 2. Kiểm tra text

- [x] Em kiểm tra text để đảm bảo khách gửi mô tả chuyến đi hợp lệ trước khi gọi AI. Văn bản rỗng, khoảng trắng, quá ngắn hoặc quá dài bị từ chối bằng mã 400.

Nếu bỏ bước này, dữ liệu không hợp lệ có thể được gửi sang Gemini, gây tốn lượt gọi và làm kết quả trích xuất không đáng tin cậy; test kiểm tra text sẽ không đạt.

## 3. Gửi schema, key và văn bản

- [x] Văn bản là mô tả khách cần phân tích; schema quy định cấu trúc mong muốn; API key xác thực khi backend gọi Gemini thật.

Thiếu văn bản thì AI không có đủ nội dung; thiếu schema thì phản hồi có thể không đúng cấu trúc; thiếu key thì backend trả 503. Test dùng key và phản hồi giả lập để kiểm tra request và kết quả.

## 4. Lọc useType và cắt note

- [x] Em chỉ giữ loại đồ có trong RuleSet đang phát hành, loại speaker nếu không có trong RuleSet; làm sạch và giới hạn note tối đa 200 ký tự.

Nếu bỏ, Kit Engine có thể nhận loại đồ không hợp lệ, ghi chú quá dài hoặc chứa HTML không mong muốn; test tương ứng sẽ không đạt.

## 5. Xử lý 503

- [x] Mã 503 báo tính năng AI không khả dụng khi thiếu key, lỗi mạng, timeout hoặc Gemini trả 429; giao diện có thể báo thử lại hoặc chuyển sang form thủ công.

Nếu không xử lý, lỗi có thể thành 500 hoặc phản hồi không rõ ràng, khiến giao diện khó xử lý; test thiếu key và lỗi Gemini không đạt.

## 6. Giới hạn lượt theo IP

- [x] Em giới hạn 10 lượt trong 10 phút cho mỗi IP để giảm spam và tránh tốn quota, chi phí. Khi vượt giới hạn, hệ thống trả 429 kèm Retry-After.

Nếu bỏ, một IP có thể liên tục gọi AI; test lượt thứ 11 bị chặn sẽ không đạt.

## 7. Khó khăn

- [x] Em thắc mắc có cần gọi Gemini thật khi test và có cần cấu hình proxy ngay không. Test bước này giả lập Gemini bằng mock fetch, không cần key thật.

Cấu hình proxy để API nhận đúng IP khách chưa được xác nhận. Nhóm cần phối hợp với DO kiểm tra trên môi trường triển khai.

## Luyện thêm

1. Gemini trả 429 vì hết quota thì DAYORA trả 503. Nếu khách gửi lượt thứ 11 trong 10 phút từ cùng IP, DAYORA trả 429 kèm Retry-After và không gửi yêu cầu tới Gemini.
2. Test tự chuẩn bị phản hồi có budget: 800000; fetch không gửi câu văn tới Gemini thật. Muốn biết Gemini có hiểu 800k không, cần gọi Gemini thật với key hợp lệ và đối chiếu kết quả.

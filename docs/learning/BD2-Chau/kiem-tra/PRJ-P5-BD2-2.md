# PRJ-P5-BD2-2 — Kiểm tra kiến thức Bảo mật chung

**Người thực hiện:** BD2 Châu

## Checklist kiến thức

## Câu 1. Mỗi it(...) trong security.spec.ts kiểm điều gì?

1. `header bảo mật, CORS chỉ origin cho phép`: Kiểm tra các header bảo mật, ẩn X-Powered-By và chỉ cấp quyền CORS cho origin hợp lệ.
2. `5 lần sai, lần thứ 6 trả 429 và Retry-After`: Kiểm tra hệ thống cho phép 5 lần đăng nhập sai, chặn lần thứ 6 bằng HTTP 429 và trả header Retry-After.
3. `đăng nhập đúng xóa bộ đếm sai`: Kiểm tra đăng nhập thành công sẽ xóa số lần thất bại trước đó.
4. `từ chối trường thừa và body lớn`: Kiểm tra request chứa trường ngoài DTO trả HTTP 400 và body vượt giới hạn trả HTTP 413.
5. `lỗi 500 không tiết lộ chi tiết và stack`: Kiểm tra phản hồi HTTP 500 chỉ chứa thông báo chung, không tiết lộ lỗi nội bộ hoặc stack trace.

## Câu 2. Bước 1 – Viết configureSecurity để làm gì? Bỏ đi thì sao?

ConfigureSecurity thiết lập header bảo mật, CORS theo danh sách origin được phép và giới hạn kích thước request body. Nếu bỏ các cấu hình này, test header, CORS và giới hạn body sẽ không đạt, đồng thời API thiếu các lớp bảo vệ tương ứng.

## Câu 3. Bước 2 – Viết AuthRateLimit để làm gì? Bỏ đi thì sao?

AuthRateLimit giới hạn đăng nhập theo IP và email, khóa sau 5 lần sai trong cửa sổ theo dõi, trả 429 ở lần tiếp theo và reset bộ đếm khi đăng nhập thành công. Nếu bỏ đi, hệ thống không còn giới hạn số lần thử mật khẩu và các test rate limit sẽ thất bại.

## Câu 4. Bước 3 – Viết ValidationPipe và SafeExceptionFilter để làm gì? Bỏ đi thì sao?

ValidationPipe kiểm tra dữ liệu đầu vào và từ chối trường ngoài DTO. SafeExceptionFilter xử lý lỗi máy chủ mà không trả thông tin nội bộ cho client. Nếu bỏ đi, test chặn trường thừa và test bảo mật lỗi 500 sẽ không đạt.

## Câu 5. Bước 4 – Tích hợp configureSecurity vào bootstrap để làm gì? Bỏ đi thì sao?

Tích hợp configureSecurity trong bootstrap giúp các cấu hình bảo mật được áp dụng khi ứng dụng API thực tế khởi động. Nếu bỏ đi, các test gọi configureSecurity trực tiếp vẫn có thể đạt nhưng ứng dụng thực tế không được áp dụng đầy đủ các cấu hình bảo mật.

## Câu 6. Chỗ khó nhất trong task: lúc đầu sai ở đâu và sửa thế nào?

Lỗi khó nhất là không đồng nhất hai implementation AuthRateLimit: Controller sử dụng run() nhưng test cũ sử dụng class chỉ có attempt(), dẫn đến lỗi this.rateLimit.run is not a function.

Cách sửa là bổ sung run() gọi lại attempt(), thống nhất class thông qua re-export, giữ nguyên cơ chế giới hạn đăng nhập, Retry-After và các ca kiểm thử cũ. Sau khi sửa, cả 12 ca test AuthRateLimit và Security đều đạt.

## Kết luận

Qua task này, em hiểu cách kết hợp header bảo mật, CORS, rate limit, validation và xử lý ngoại lệ để bảo vệ API. Em cũng hiểu tầm quan trọng của việc thống nhất implementation giữa Controller, Module và test, đồng thời bảo toàn các điều kiện kiểm thử khi sửa lỗi.

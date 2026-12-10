# PRJ-P6-BD1-2 — Kiểm tra kiến thức

- [x] Mỗi ca trong auth.spec.ts
- [x] Xác thực DTO token
- [x] Xác minh token và tạo tài khoản
- [x] Dùng lại tài khoản đã tồn tại
- [x] Từ chối email chưa xác minh
- [x] Xử lý lỗi Supabase và mạng
- [x] Chặn tài khoản khóa và thiếu cấu hình
- [x] Khó khăn và cách xử lý

1. Mỗi ca it(...) kiểm tra điều gì?
Các ca auth có sẵn
1. allows admin roles and rejects unauthenticated users: Cho phép người có vai trò ADMIN và từ chối request không có thông tin người dùng.
2. registers successfully without returning a password hash: Đăng ký thành công nhưng không truy vấn hoặc trả passwordHash trong kết quả.
3. rejects a token with an unsupported algorithm and malformed token: Từ chối JWT có thuật toán không được hỗ trợ hoặc sai định dạng.
4. rejects inactive accounts when fetching the current user: Từ chối khi lấy thông tin tài khoản đã bị khóa.
5. rejects overly long login and registration fields with 400: Kiểm tra các trường đăng nhập, đăng ký quá dài bị từ chối với mã 400.
6. verifies a dummy hash when the email does not exist: Khi email không tồn tại, vẫn thực hiện kiểm tra mật khẩu với một hash giả và trả thông báo đăng nhập thất bại.
7. hashes with random salt and verifies passwords safely: Kiểm tra cùng mật khẩu tạo ra các hash khác nhau và xác minh đúng, sai hoặc hash lỗi.
8. requires a secret and rejects expired or incorrectly signed tokens: Yêu cầu có JWT_SECRET và từ chối token hết hạn, sai chữ ký hoặc bị sửa nội dung.
9. normalizes email and rejects duplicates including concurrent creates: Chuẩn hóa email và từ chối email trùng, kể cả khi có hai yêu cầu tạo đồng thời.
10. validates DTO and lowercases email: Kiểm tra DTO đăng nhập, chuẩn hóa email thành chữ thường và từ chối mật khẩu quá ngắn.
11. rejects wrong credentials and locked users with the same message: Trả cùng thông báo lỗi cho email không tồn tại, mật khẩu sai và tài khoản bị khóa.
12. authenticates cookie against active user and enforces admin roles: Kiểm tra Guard xác thực cookie, nạp user vào request, từ chối khi thiếu cookie và không cho CUSTOMER vào route yêu cầu ADMIN.
Các ca OAuth mới
1. validates the token DTO: Từ chối accessToken thiếu, rỗng, chỉ có khoảng trắng, sai kiểu hoặc quá dài bằng mã 400, không gọi Supabase.
2. verifies the token and creates a public user with a random password: Kiểm tra request xác minh token gửi đúng URL, header và có timeout; sau đó tạo user mới và không trả passwordHash.
3. returns an existing user without creating one: Nếu email đã có tài khoản, trả về tài khoản đó và không tạo thêm user.
4. reads the user after a concurrent creation: Nếu một yêu cầu khác vừa tạo cùng email, xử lý lỗi trùng và đọc lại tài khoản đã được tạo.
5. rejects missing or unverified email: Từ chối khi email thiếu, rỗng hoặc chưa xác minh bằng mã 401.
6. rejects Supabase errors and network failures: Kiểm tra các lỗi Supabase, lỗi mạng, timeout và JSON hỏng đều được xử lý với mã 401.
7. rejects missing configuration and locked users: Thiếu cấu hình Supabase thì trả 503; tài khoản đã khóa thì trả 401.
8. sets the DAYORA session cookie after OAuth login: Sau khi đăng nhập OAuth thành công, kiểm tra hệ thống đặt cookie access_token có cờ HttpOnly.
2. Xác thực DTO token để làm gì? Bỏ đi thì điều gì hỏng?
Trả lời:

Em xác thực DTO để đảm bảo accessToken được gửi lên đúng kiểu, không rỗng, không chỉ chứa khoảng trắng và không quá dài trước khi gọi Supabase.

Nếu bỏ bước này, dữ liệu không hợp lệ vẫn có thể đi vào luồng xử lý hoặc làm phát sinh lượt gọi Supabase không cần thiết. Ca test validates the token DTO sẽ không đạt vì test yêu cầu trả 400 và không gọi fetch.
3. Xác minh token và tạo tài khoản để làm gì? Bỏ đi thì điều gì hỏng?
Trả lời:

Em gửi accessToken đến Supabase để xác minh danh tính và nhận thông tin người dùng. Sau đó, hệ thống tìm tài khoản theo email; nếu chưa có thì tạo tài khoản DAYORA mới với mật khẩu ngẫu nhiên được băm, đồng thời không trả hash mật khẩu về cho client.

Nếu bỏ bước xác minh, hệ thống có thể chấp nhận token không hợp lệ và tạo rủi ro đăng nhập trái phép. Nếu bỏ bước tạo tài khoản, người dùng OAuth mới sẽ không có tài khoản nội bộ để đăng nhập và sử dụng các chức năng của DAYORA.
4. Vì sao cần dùng lại tài khoản đã tồn tại?
Trả lời:

Nếu email đã có trong DAYORA, em dùng lại tài khoản đó để người dùng tiếp tục sử dụng dữ liệu đã có, như thông tin cá nhân và lịch sử đơn hàng. Việc này cũng tránh tạo hai tài khoản trùng email hoặc phát sinh lỗi ràng buộc email duy nhất trong database.

Trước khi liên kết, hệ thống phải kiểm tra email từ Supabase đã được xác minh.
5. Vì sao cần từ chối email chưa xác minh?
Trả lời:

Vì hệ thống dùng email để tìm và liên kết tài khoản DAYORA. Nếu chấp nhận email chưa xác minh, một người có thể cung cấp email của người khác và có nguy cơ được liên kết vào tài khoản của họ.

Do đó, em yêu cầu Supabase trả về email hợp lệ và có email_confirmed_at; nếu thiếu hoặc chưa xác minh thì trả 401.
6. Xử lý lỗi Supabase và mạng để làm gì?
Trả lời:

Em xử lý lỗi để hệ thống không tiếp tục đăng nhập khi không xác minh được người dùng. Trong test, các trường hợp Supabase trả lỗi, mất mạng, timeout hoặc dữ liệu trả về bị hỏng đều nhận 401 và không tiếp tục tìm tài khoản.

Nếu bỏ xử lý, lỗi có thể bị văng ra thành 500 hoặc khiến phản hồi không nhất quán. Lưu ý, theo bộ test này, lỗi mạng cũng được trả 401, nên chỉ nhìn mã đó sẽ khó phân biệt lỗi kết nối với token không hợp lệ.
7. Vì sao phải chặn tài khoản bị khóa và báo thiếu cấu hình?
Trả lời:
- Chặn tài khoản bị khóa: Dù xác minh OAuth thành công, tài khoản DAYORA đã bị khóa vẫn không được đăng nhập. Nếu bỏ kiểm tra này, người bị khóa có thể tiếp tục vào hệ thống qua OAuth. Test yêu cầu trả 401.
- Báo thiếu cấu hình: Nếu thiếu SUPABASE_URL hoặc SUPABASE_ANON_KEY, backend không đủ thông tin để xác minh token. Hệ thống trả 503 để báo dịch vụ chưa sẵn sàng, thay vì tiếp tục gọi Supabase. Với trường hợp thiếu URL, test cũng kiểm tra rằng fetch không được gọi.
8. Bạn gặp khó khăn nào và đã xử lý thế nào?
Trả lời:

Trong task này, ban đầu em chưa rõ có bắt buộc phải dùng Supabase thật, OAuth thật và key thật để chạy test hay không. Khi xem bộ test, em hiểu rằng các ca hiện tại dùng Supabase và database giả lập, cùng thông tin cấu hình giả để kiểm tra cách backend xử lý.

Em quyết định thực hiện kiểm thử tích hợp thật sau, khi các phần cấu hình và thông tin cần thiết từ DO và OM đã sẵn sàng. Vì vậy, kết quả test giả lập hiện tại giúp kiểm tra logic backend, nhưng chưa đủ để kết luận luồng OAuth với Supabase và nhà cung cấp đăng nhập thật đã hoạt động hoàn chỉnh.

### Điều chỉnh sau khi đối chiếu

Ca đăng ký kiểm tra passwordHash không được chọn trong kết quả tạo user và không được trả về. Ngoài các test giả lập, hai lời gọi OAuth đồng thời đã được thử với database QA thật, còn Supabase trong ca đó vẫn giả lập; luồng đăng nhập với provider thật chưa được kiểm tra.

### Câu hỏi luyện thêm

1. Supabase xác minh thành công nhưng tài khoản DAYORA bị khóa: không cấp cookie. Token hợp lệ không thay thế việc kiểm tra trạng thái tài khoản nội bộ; nếu isActive là false, API trả 401.

2. Hai yêu cầu cùng tạo email có thể khiến một yêu cầu gặp P2002. Hệ thống đọc lại tài khoản theo email; nếu tài khoản đọc lại bị khóa thì từ chối với 401 và không cấp cookie. Ca P2002 hiện chỉ kiểm tra tài khoản đang hoạt động; chưa có ca test riêng cho tài khoản đọc lại bị khóa.

# Tái hiện bảng đóng góp PRJ-P5-PM-1.3

Snapshot Git: **4f574a2de8270bc7c752f45889d9a59fb9dc5eca**.

Từ root của repo có đầy đủ lịch sử:

~~~text
git shortlog -sn --no-merges 4f574a2de8270bc7c752f45889d9a59fb9dc5eca
node docs/report/evidence/PRJ-P5-PM-1.3/collect-contributions.mjs 4f574a2de8270bc7c752f45889d9a59fb9dc5eca <JSON-ngoài-repo>
~~~

Không cần npm install, database hoặc .env. Script chỉ dùng thư viện chuẩn Node và Git, không truy cập mạng hoặc ghi repo khi output là đường dẫn ngoài repo.

- contribution-snapshot.json: 674 commit không merge, 267 merge loại khỏi đếm; tám thành viên, aliases, SHA theo từng người, task phân công, mã log có thật và source hash.
- collect-contributions.mjs: thuật toán gộp Author đã xác minh. Author không khớp sẽ làm script dừng, không tự đoán người.
- github-evidence.json: đối chiếu tài khoản GitHub của commit mẫu/alias cũ và review PR. Đây là snapshot metadata đọc từ GitHub, không phải dữ liệu suy từ shortlog; không tự cập nhật khi chạy script Git.
- README.md: hướng dẫn này.

Kiểm tra tám số cộng đúng 674, từng Author khớp shortlog, tất cả mã log mẫu tồn tại và task chọn thuộc đúng role trong ROADMAP. JSON không có email, token, nội dung review hoặc toàn bộ nội dung nhật ký.

Tỷ trọng commit làm tròn hai chữ số cộng thành 100,01%; không dùng làm phần trăm công sức hoặc điểm. Liêm 78; Đạt 48; Thành 99; Phúc 52; Hoàn 193; Châu 106; Ngọc 50; Kiệt 48.

Các PR 761/794/792/800/777/765/789 được kiểm review Approved đúng head trước merge và merge commit có hai parent. PR803 còn Draft/Open ở thời điểm đối chiếu. PR777 được PM mở hộ; commit vẫn gán cho Author Châu. Không suy từ mẫu này thành mọi PR đều được duyệt hoặc mọi người đã tự hiểu toàn bộ code.

Commit tạo chính bảng .3 không nằm trong mốc thống kê; chạy trên HEAD sau đó sẽ cho số khác. Muốn thống kê mốc mới phải ghi nguồn mới, kiểm lại ánh xạ/task/log và quyết định đánh giá, không ghi đè bằng chứng cũ mà không nêu thay đổi.

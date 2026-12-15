# PRJ-P5-BD2-1 — Kiểm tra kiến thức Dashboard thống kê D10
**Người thực hiện:** BD2 Châu

## Checklist kiến thức

### 1. Mỗi `it(...)` trong `admin-dashboard.service.spec.ts` kiểm điều gì?

- `từ chối ngày không hợp lệ và khoảng đảo ngược`: Kiểm tra hệ thống từ chối ngày không hợp lệ và khoảng thời gian có ngày bắt đầu lớn hơn ngày kết thúc.
- `doanh thu PAID chưa hủy, top 5 và đủ ngày GMT+7`: Kiểm tra doanh thu chỉ tính đơn đã thanh toán và chưa hủy, lấy 5 sản phẩm bán chạy nhất và thống kê đầy đủ các ngày theo múi giờ GMT+7.

### 2. Mỗi `it(...)` trong `admin-rulesets.http.spec.ts` kiểm điều gì?

- `khách bị từ chối cả RuleSet và dashboard`: Kiểm tra người dùng có vai trò CUSTOMER không được truy cập API quản trị RuleSet và Dashboard, hệ thống trả lỗi 403.

### 3. Bước 1 — Viết DashboardQueryDto và kiểm tra khoảng ngày hợp lệ: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

DashboardQueryDto và logic kiểm tra ngày giúp bảo đảm ngày bắt đầu, ngày kết thúc đúng định dạng, hợp lệ và không bị đảo ngược trước khi thực hiện thống kê.
Nếu bỏ bước này thì hệ thống có thể truy vấn khoảng thời gian không hợp lệ, làm hỏng ca test `từ chối ngày không hợp lệ và khoảng đảo ngược`.

### 4. Bước 2 — Viết AdminDashboardService.dashboard() tổng hợp 6 chỉ số đúng công thức D10: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Hàm `dashboard()` giúp tổng hợp 6 chỉ số gồm doanh thu, đơn hàng theo trạng thái, 5 sản phẩm bán chạy, thống kê theo ngày, số lượng người dùng và đơn hàng chờ giao.
Nếu bỏ bước này thì Dashboard không có dữ liệu hoặc tính sai chỉ số kinh doanh, làm hỏng ca test `doanh thu PAID chưa hủy, top 5 và đủ ngày GMT+7`.

### 5. Bước 3 — Kết nối Dashboard Controller, Module và RolesGuard bảo vệ khu vực quản trị: Làm vậy để làm gì? Bỏ đi thì test hoặc chức năng nào hỏng?

Controller tiếp nhận yêu cầu thống kê, Module đăng ký Controller và Service, JwtAuthGuard xác thực người dùng và RolesGuard giới hạn quyền truy cập cho Admin.
Nếu bỏ bước này thì API Dashboard có thể không hoạt động hoặc khách hàng truy cập được dữ liệu quản trị, làm hỏng ca test `khách bị từ chối cả RuleSet và dashboard` nếu bỏ bảo vệ quyền truy cập.

### 6. Chọn một chỗ khó nhất trong task: Lúc đầu bạn sai ở đâu, sửa thế nào?

Phần khó nhất là tổng hợp dữ liệu thống kê theo D10. Ban đầu kết quả `topProducts` bị rỗng do chưa tổng hợp sản phẩm vào `productMap`, đồng thời doanh thu theo ngày chưa được cộng đầy đủ.
Cách sửa là bổ sung logic tổng hợp sản phẩm vào `productMap`, tích lũy doanh thu theo ngày và chuyển `createdAt` sang múi giờ GMT+7 trước khi phân nhóm dữ liệu.

## Kết luận

Qua task này, hiểu cách kiểm tra khoảng thời gian hợp lệ, tổng hợp các chỉ số thống kê bằng Prisma và bảo vệ API quản trị bằng Guard. Ngoài việc trả về đầy đủ dữ liệu, cần bảo đảm doanh thu chỉ tính đơn đã thanh toán và chưa hủy, thống kê đúng múi giờ GMT+7 và chỉ người có quyền Admin mới được truy cập.

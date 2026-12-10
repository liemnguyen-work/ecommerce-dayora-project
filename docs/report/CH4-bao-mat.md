# Chương 4 · Bảo mật

Phạm vi bản này: **PRJ-P5-PM-1.1 — Mô tả phân quyền**, kiểm tra ngày **11/12/2026** trên mã nguồn **edc2cbd292374a2749501fd3cd569cc7a1efbbf7** của repo nhóm. Mục 1 phân tích phần kiểm soát truy cập của [NFR04](../../REQUIREMENTS.md#nfr04-phân-quyền-và-bảo-mật-hệ-thống); không tự kết luận toàn bộ NFR04 hoặc các bước P5 còn lại đã đạt.

## 1. Kiểm soát truy cập và phân quyền

### 1.1. Authentication và Authorization

**Authentication — xác thực:** xác định người đang gửi request là ai. **Authorization — phân quyền:** sau khi biết danh tính, kiểm tra người đó được làm gì với tài nguyên cụ thể. Khách A đăng nhập hợp lệ vẫn không được xem đơn của B; CUSTOMER có phiên hợp lệ vẫn không được gọi API ADMIN.

DAYORA có vai trò lưu trong database là CUSTOMER và ADMIN. Khách chưa đăng nhập là trạng thái truy cập, không phải một giá trị Role riêng. [Schema](../../apps/api/prisma/schema.prisma) mặc định tài khoản mới là CUSTOMER. DTO đăng ký không có trường role và AuthService chỉ ghi các trường đăng ký cho phép; không lấy vai trò do trình duyệt tự khai.

Theo [auth.guard.ts](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/auth/auth.guard.ts) và [AuthService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/auth/auth.service.ts), luồng xác thực hiện tại:

1. JwtAuthGuard đọc cookie **access_token**, không lấy userId hoặc role từ body/query làm danh tính; guard này không đọc Bearer token từ header Authorization.
2. AuthService.verifyToken kiểm tra cấu trúc JWT, HMAC-SHA256, độ dài/chữ ký bằng timingSafeEqual, alg=HS256, sub có giá trị và exp chưa hết hạn.
3. Dùng sub đã xác thực để getUser từ database. Tài khoản không tồn tại hoặc isActive=false bị từ chối HTTP 401, kể cả cookie được ký trước khi tài khoản bị khóa.
4. Chỉ sau các bước trên mới gắn request.user. id và role dùng tiếp ở controller/guard lấy từ tài khoản được đọc lại, không dùng role tự khai trong token hoặc request.

[AuthController](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/auth/auth.controller.ts) lưu JWT trong cookie HttpOnly, SameSite=Lax, Secure khi NODE_ENV=production; thời hạn được cấu hình trong code là 7 ngày. Đây là mô tả cơ chế đang có, không thay thế kiểm thử toàn bộ CSRF hoặc phiên đăng nhập ở bước bảo mật tiếp theo. [K05 trong DECISIONS](../DECISIONS.md) mô tả hướng JWT/cookie nhưng bảng vẫn ghi đề xuất; báo cáo không tự đổi trạng thái quyết định.

| Người gửi | Dữ liệu công khai | Hồ sơ/giỏ/đơn cá nhân | API quản trị |
|---|---|---|---|
| Chưa đăng nhập | Theo route công khai | HTTP 401 tại JwtAuthGuard | HTTP 401 tại JwtAuthGuard |
| CUSTOMER đang hoạt động | Được dùng | Được thao tác dữ liệu của mình; kiểm quyền sở hữu | HTTP 403 tại RolesGuard |
| ADMIN đang hoạt động | Được dùng | Route cá nhân vẫn dùng chính id của tài khoản | Được qua Guard ADMIN; Service tiếp tục kiểm tra nghiệp vụ |

Ẩn menu hoặc nút quản trị ở React chỉ hỗ trợ giao diện; phân quyền phải thực thi ở API. Qua Guard không đồng nghĩa mọi thao tác nghiệp vụ được chấp nhận.

### 1.2. Chống IDOR — kiểm tra quyền sở hữu đối tượng

IDOR xảy ra khi đổi ID trong URL/body mà lấy hoặc sửa được tài nguyên không thuộc quyền của mình. UUID khó đoán chỉ hỗ trợ giảm khả năng đoán ID; vẫn phải kiểm quyền trên từng tài nguyên. Nguyên tắc truy vấn trong phạm vi người dùng được mô tả trong [OWASP IDOR Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html).

**Luồng xem và hủy đơn của khách hàng:**

~~~mermaid
flowchart TD
  A["Request xem hoặc hủy đơn"] --> B{"Cookie và tài khoản hợp lệ?"}
  B -->|Không| C["HTTP 401"]
  B -->|Có| D["Lấy userId từ request.user.id"]
  D --> E["Tìm đơn theo id VÀ userId"]
  E --> F{"Có đơn trong phạm vi người dùng?"}
  F -->|Không| G["HTTP 404: Không tìm thấy đơn hàng"]
  F -->|Có| H{"Xem hay hủy?"}
  H -->|Xem| I["Trả chi tiết đơn của chính người dùng"]
  H -->|Hủy| J{"PENDING_PAYMENT và UNPAID?"}
  J -->|Không| K["HTTP 409: Đơn không thể hủy"]
  J -->|Có| L["Transaction: cập nhật có điều kiện, trả giữ tồn, ghi log"]
~~~

[OrdersController](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/orders/orders.controller.ts) gắn JwtAuthGuard ở cấp controller. Các hàm nhận req.user.id và truyền cùng id đơn sang Service. Ví dụ cốt lõi trong [CheckoutService.detail](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/orders/checkout.service.ts):

~~~typescript
const order = await this.prisma.order.findFirst({
  where: { id, userId },
  include: { items: true, /* các quan hệ cần trả */ },
});
if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
~~~

Đây là trích đoạn minh họa điều kiện sở hữu, không phải toàn bộ hàm. Đơn không tồn tại và đơn của người khác cùng trả 404, không trả thông báo giúp phân biệt sự tồn tại của đơn B. Hàm detail và cancel còn từ chối userId trống trước khi truy vấn.

Khi hủy, cancel truyền userId vào release trong transaction. Cả bước tìm đơn lẫn updateMany đều có id và userId; update còn ràng buộc status=PENDING_PAYMENT, paymentStatus=UNPAID. Không tìm thấy đơn thuộc người gửi thì dừng trước cập nhật trạng thái, SKU và log. Hủy đúng chủ nhưng trạng thái không cho phép là lỗi nghiệp vụ 409, khác lỗi quyền sở hữu 404.

Hàm release có đường chạy nội bộ cho tác vụ tự hết hạn, trong đó userId không truyền. Đường này lấy đơn từ danh sách hết hạn do server chọn; controller hủy của khách luôn truyền req.user.id. Không diễn giải tham số tùy chọn đó thành việc khách có thể bỏ userId để hủy đơn bất kỳ.

**Những tài nguyên cá nhân được đối chiếu:**

| Route / thao tác | Nguồn danh tính và giới hạn truy vấn | Khi truy cập chéo |
|---|---|---|
| GET /api/orders | OrdersController → OrdersService.list(req.user.id); where: { userId } | Chỉ trả danh sách của người đang đăng nhập; không lấy userId từ query |
| GET /api/orders/:id | CheckoutService.detail; where: { id, userId } | Không có kết quả trong phạm vi thì 404 |
| POST /api/orders/:id/cancel | CheckoutService.cancel/release; tìm và cập nhật theo id, userId | 404 trước các ghi nhận nghiệp vụ nếu không đúng chủ |
| GET/POST/DELETE /api/cart và thêm dòng | CartController truyền req.user.id; giỏ được tìm/tạo theo userId | Không cho chọn chủ giỏ bằng dữ liệu từ khách |
| PATCH /api/cart/items/:id | CartService.update tìm id kèm cart: { userId }, rồi mới cập nhật dòng vừa xác nhận | Không tìm thấy thì 404 |
| DELETE /api/cart/items/:id | deleteMany có id và cart: { userId } | count=0 thì 404 |
| GET/PATCH /api/me/profile | MeController truyền request.user.id; Service tìm/cập nhật theo id đó | Không có tham số URL chọn hồ sơ người khác |
| POST /api/me/password | Cùng id từ phiên, kiểm mật khẩu cũ rồi mới ghi hash mới | Không dùng userId do khách tự gửi |

Nguồn: [OrdersService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/orders/orders.service.ts), [CartController](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/cart/cart.controller.ts), [CartService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/cart/cart.service.ts), [MeController](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/me/me.controller.ts), [MeService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/me/me.service.ts). DTO/ValidationPipe toàn cục loại quyền tự khai và từ chối trường không được cho phép; điều kiện sở hữu tại Service vẫn là lớp kiểm soát bắt buộc. Ví dụ gửi userId của B không thay được req.user.id của A.

### 1.3. Route quản trị — JwtAuthGuard, RolesGuard và Roles

Khai báo phổ biến ở controller quản trị:

~~~typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
~~~

JwtAuthGuard xác thực trước; RolesGuard đọc metadata roles ở handler rồi cấp class bằng Reflector.getAllAndOverride. Nếu thiếu metadata roles, guard hiện trả true; vì vậy chỉ viết RolesGuard mà quên Roles('ADMIN') là chưa đủ. Bản kiểm kê dưới đây kiểm tra cả hai Guard lẫn metadata, không suy quyền từ tiền tố URL.

Khi request.user.role không nằm trong danh sách cho phép, RolesGuard trả false; NestJS tạo ForbiddenException, trả **HTTP 403** trước khi controller gọi hàm nghiệp vụ của Service. Với request chưa đăng nhập, JwtAuthGuard trả **401** trước đó. Luồng xác thực vẫn có thể đọc User từ database; không diễn giải thành request bị chặn hoàn toàn không có truy vấn database. Cách Guard trả false được mô tả trong [tài liệu NestJS](https://docs.nestjs.com/guards).

Kiểm kê static bằng TypeScript AST tại SHA nguồn ghi ở đầu báo cáo tìm được **31 route quản trị thuộc 8 controller**, tất cả có JwtAuthGuard + RolesGuard và role ADMIN. Tiền tố /api do main.ts cấu hình.

| Controller | Route được khai báo | Cấp bảo vệ |
|---|---|---|
| AdminCatalogController | GET/POST /api/admin/categories; PATCH /categories/:id; GET/POST /products; PATCH /products/:id và /products/:id/hide; GET/POST /skus; PATCH /skus/:id và /skus/:id/hide (các đường rút gọn đều bắt đầu bằng /api/admin) | Cả controller, 11 route |
| AdminUsersController | GET /api/admin/users; PATCH /api/admin/users/:id | Cả controller, 2 route |
| AdminOrdersController | GET /api/admin/orders; GET /api/admin/orders/:id; PATCH /api/admin/orders/:id/status | Cả controller, 3 route |
| AdminVouchersController | GET/POST /api/admin/vouchers; PATCH /api/admin/vouchers/:id/active | Cả controller, 3 route |
| AdminPromotionsController | GET/POST /api/admin/promotions; PATCH /api/admin/promotions/:id và /:id/active | Cả controller, 4 route |
| AdminRuleSetsController | GET/POST /api/admin/rulesets; GET/PATCH /api/admin/rulesets/:id; POST /api/admin/rulesets/:id/publish | Cả controller, 5 route |
| AdminDashboardController | GET /api/admin/dashboard | Cả controller, 1 route |
| ReviewsController | GET /api/admin/reviews; DELETE /api/admin/reviews/:id | Riêng từng handler, 2 route; không áp ADMIN lên route đánh giá công khai |

[Danh sách đầy đủ từng HTTP method, URL, file, dòng và decorator](evidence/PRJ-P5-PM-1.1/admin-route-inventory.json) là bằng chứng kiểm kê. Đây là bằng chứng route **được bảo vệ trong code**, không phải đã gọi thực tế đủ 31 route hoặc mọi nghiệp vụ quản trị đã hoàn thành.

Ví dụ [AdminCatalogService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/edc2cbd292374a2749501fd3cd569cc7a1efbbf7/apps/api/src/admin-catalog/admin-catalog.service.ts) còn ném NotImplementedException cho createCategory, updateCategory, listSkus, createSku tại nguồn này. Route có Guard không chứng minh các chức năng đó chạy thành công. Route khách hàng vẫn phải kiểm sở hữu, kể cả tài khoản có role ADMIN; nhu cầu xem nhiều khách hàng đi qua API quản trị có quyền và kiểm tra nghiệp vụ riêng.

### 1.4. Kiểm thử đã chạy và mức bằng chứng

Lượt chạy cục bộ ngày 11/12/2026 trên đúng SHA nguồn:

~~~text
npm test -w api -- src/orders/checkout.service.spec.ts src/auth/auth.spec.ts src/auth/auth-active-cookie.http.spec.ts src/auth/auth-locked-cookie.http.spec.ts src/orders/orders-list.spec.ts src/cart/cart.service.spec.ts src/me/me.spec.ts src/admin-rulesets/admin-rulesets.http.spec.ts src/admin-catalog/admin-catalog.spec.ts src/reviews/reviews.http.spec.ts --reporter=json --outputFile=<tệp JSON ngoài repo>
~~~

Kết quả **10 file, 67/67 test Pass, 0 Fail, 0 Pending, exit 0**. Không viết lại test hoặc thay Expected. Mỗi suite có phạm vi rộng hơn phân quyền; không gọi 67 ca đều là test IDOR.

| File test | Kết quả | Bằng chứng liên quan |
|---|---:|---|
| orders/checkout.service.spec.ts | 18/18 | Ca “không xem hoặc hủy đơn của người khác” nhận 404 cho detail/cancel, không gọi cập nhật đơn/SKU; ca đơn đúng chủ kiểm query có id và userId |
| auth/auth.spec.ts | 20/20 | JWT sai/hết hạn, user khóa, Guard cookie và role; có test đăng nhập/OAuth mock khác, không phải OAuth thật |
| auth/auth-active-cookie.http.spec.ts | 1/1 | Cookie ký hợp lệ được chấp nhận, thiếu access_token bị 401 |
| auth/auth-locked-cookie.http.spec.ts | 1/1 | Khóa tài khoản sau đăng nhập làm cookie cũ nhận 401; tài khoản không tồn tại cũng 401 |
| orders/orders-list.spec.ts | 2/2 | Không cookie nhận 401 trước truy vấn đơn; trả đúng danh sách của người dùng và trường cho phép |
| cart/cart.service.spec.ts | 6/6 | Dòng giỏ người khác không sửa/xóa được, query update có cart.userId |
| me/me.spec.ts | 7/7 | Yêu cầu đăng nhập, khách bị chặn admin; profile/password theo id nhận từ controller |
| admin-rulesets/admin-rulesets.http.spec.ts | 1/1 | CUSTOMER nhận 403 ở rulesets và dashboard; hai hàm nghiệp vụ mock chưa được gọi |
| admin-catalog/admin-catalog.spec.ts | 10/10 | Chạy các ca catalog có sẵn; không coi cả suite là test Guard cho mọi route |
| reviews/reviews.http.spec.ts | 1/1 | CUSTOMER gọi admin/reviews nhận 403; có kiểm DTO rating |

Các test dùng Prisma mock, HTTP local và một số chỗ thay JwtAuthGuard bằng tài khoản thử để cô lập RolesGuard. Ví dụ test RuleSet/dashboard không kiểm chữ ký JWT thật; test active/locked cookie riêng dùng AuthService thực với khóa giả. Ca IDOR trong checkout.service.spec.ts giả lập query không tìm thấy kết quả thuộc chủ, không tạo hai người dùng thật trên PostgreSQL.

Lượt đầu chưa chạy đủ vì thiếu đường dẫn thư viện @nestjs/config của workspace API. Sau khi liên kết đúng thư viện đã có, chạy lại cùng lệnh thành công; mã nguồn, test và lockfile không thay đổi. Prisma client chỉ được sinh local, không chạy seed, migration hoặc kết nối database chung. [Biên bản kiểm chứng](evidence/PRJ-P5-PM-1.1/access-control-verification.json) lưu tên từng ca, kết quả, mốc chạy và hash nguồn.

**Bằng chứng QA đã có từ backend:** [Biên bản IDOR ngày 09/12](security/IDOR.md) do Hoàn ghi nhận bốn request truy cập chéo trên QA đều trả 404 và đã đối chiếu dữ liệu thử. Báo cáo nguồn cũng ghi chưa xác minh SHA API deploy. Mục này chỉ dẫn lại tài liệu đã có; PM không chạy lại các request đó trong lượt .1 và không gán kết quả lịch sử cho SHA hiện tại.

### 1.5. Kết luận và giới hạn

Đã mô tả luồng danh tính → vai trò → quyền sở hữu, sơ đồ IDOR, các điều kiện truy vấn và danh sách API quản trị đúng nguồn; có 67 test local đạt và danh sách 31 route bảo vệ trong code. Đây là bằng chứng cho **phần kiểm soát truy cập của NFR04**, đủ đầu ra tài liệu bước .1 để review.

Chưa nghiệm thu lại toàn bộ route trên QA/Production, chưa xác minh RLS/Storage hoặc kiểm thử bảo mật độc lập cho toàn ứng dụng. XSS, SQL injection, CSRF, headers và các biện pháp khác thuộc bước tiếp theo; bảng đóng góp từ Git chưa được tổng hợp trong bước .1. Không tự đánh dấu toàn bộ phase P5 đã hoàn thành hoặc reviewer đã duyệt.

## 2. Bảo vệ tầng truyền thông và chống tấn công

Chưa thực hiện trong PRJ-P5-PM-1.1; bổ sung theo task bước .2.

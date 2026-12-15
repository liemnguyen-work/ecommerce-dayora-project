# Chương 4 · Bảo mật

Phạm vi bản này: **PRJ-P5-PM-1.1 — Mô tả phân quyền** và **PRJ-P5-PM-1.2 — Mô tả bảo vệ ứng dụng**, kiểm tra ngày **11/12/2026**. Mục 1 giữ biên bản nguồn edc2cbd; mục 2 bổ sung bốn biện pháp tại nguồn 3bed36a, code thực thi không đổi so với edc2cbd. Đây là mô tả/bằng chứng có giới hạn cho [NFR04](../../REQUIREMENTS.md#nfr04-phân-quyền-và-bảo-mật-hệ-thống), không tự kết luận toàn bộ phase P5 đã đạt.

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

## 2. Bảo vệ tầng truyền thông và phòng chống tấn công mạng

### 2.1. Phạm vi và bảng biện pháp

Phần này phục vụ **PRJ-P5-PM-1.2**, kiểm tra ngày **11/12/2026** tại SHA **3bed36aa256ab95f4489a4027bfc9e3648b5df98**. Các file bảo mật thực thi khớp bản main edc2cbd dùng ở mục 1. Không thay đổi cấu hình triển khai hoặc code để viết báo cáo.

| # | Biện pháp | File thực thi | Rủi ro được giảm | Giá trị cụ thể và giới hạn |
|---|---|---|---|---|
| 1 | Cookie phiên HttpOnly, Secure, SameSite | auth/auth.controller.ts | JavaScript đọc trực tiếp JWT, truyền cookie qua HTTP, một phần CSRF | httpOnly=true, sameSite=lax, secure khi NODE_ENV=production; path=/; maxAge 7 ngày. Không thay thế phòng chống XSS/CSRF đầy đủ. |
| 2 | CORS theo allowlist WEB_ORIGIN | common/security.ts; main.ts | Trang ngoài origin được phép đọc phản hồi API có credential | Tách danh sách bằng dấu phẩy, trim, loại chuỗi trống và dấu *; credentials=true. CORS không thay xác thực/quyền và không chặn mọi request tại server. |
| 3 | Hạn chế đăng nhập sai | common/auth-rate-limit.ts → auth/auth-rate-limit.ts; auth.controller.ts | Dò mật khẩu tự động trên cùng cặp IP + email | 5 lần sai trong cửa sổ 15 phút; sau lần thứ 5 khóa 15 phút, request tiếp theo HTTP 429 + Retry-After. Hiện chưa gắn vào register. |
| 4 | ValidationPipe, giới hạn body, SafeExceptionFilter | common/security.ts; common/safe-exception.filter.ts | Trường ngoài DTO, dữ liệu quá lớn, lộ lỗi nội bộ qua response | whitelist=true, forbidNonWhitelisted=true, transform=true; JSON/form limit=100kb; body quá lớn 413; lỗi nội bộ trả 500 với thông báo chung. |

Các lớp này bổ sung cho phân quyền ở mục 1, không phải chứng nhận toàn bộ ứng dụng đã an toàn. [Biên bản T34](../../results/T34.md) được lập mới từ lượt kiểm tra local này; [bằng chứng chi tiết](evidence/PRJ-P5-PM-1.2/web-protections-verification.json) giữ nguồn, tên ca và giới hạn.

### 2.2. Cookie phiên — bảo vệ JWT và giới hạn XSS/CSRF

Trích [AuthController.cookieOptions](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/api/src/auth/auth.controller.ts):

~~~typescript
return {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: this.config.get<string>('NODE_ENV') === 'production',
  path: '/',
};
~~~

Sau đăng nhập thành công, server ghi access_token vào Set-Cookie với maxAge=7×24×60×60×1000; body trả thông tin tài khoản, không trả JWT phiên DAYORA. Logout xóa cookie bằng cùng bộ tùy chọn. Không ghi giá trị cookie vào bằng chứng.

[AuthProvider](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/web/src/lib/auth.tsx) gọi API và giữ thông tin user trong state; [hàm api](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/web/src/lib/api.ts) dùng fetch với credentials=include. Trong mã frontend đã rà, JWT phiên DAYORA không được ghi vào localStorage hoặc sessionStorage. Các chỗ sessionStorage giữ voucher/kit đang nhập không phải token đăng nhập.

Luồng OAuth có access_token của Supabase tạm thời ở URL fragment, được trang callback đọc vào bộ nhớ, xóa fragment bằng history.replaceState rồi trao đổi qua /auth/oauth để nhận cookie DAYORA. Đây là token đầu vào OAuth, khác cookie phiên DAYORA; báo cáo không mô tả thành “không có token nào đi qua JavaScript”.

Ý nghĩa các cờ:

- HttpOnly ngăn JavaScript đọc cookie qua document.cookie; trình duyệt vẫn có thể gửi cookie trong request do JavaScript khởi tạo. Vì vậy XSS còn có thể thao tác bằng phiên người dùng dù không đọc được JWT.
- Secure yêu cầu HTTPS khi dùng cookie trên môi trường deploy. Cờ này không tự cấu hình chứng chỉ TLS cho Render/Vercel.
- SameSite=Lax hạn chế gửi cookie trong nhiều request khác site, nhưng không bảo vệ mọi trường hợp CSRF. Khái niệm site không giống origin; không chỉ dựa vào CORS hoặc SameSite để khẳng định CSRF đã được xử lý đầy đủ.

Các giới hạn trên theo [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) và [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

Trong phạm vi API đã rà, chưa thấy middleware kiểm CSRF token hoặc xác minh Origin/Referer độc lập cho mọi request thay đổi trạng thái. Đây là phần cần rà bổ sung, không tự thêm cơ chế mới hoặc tắt bảo vệ. [vercel.json](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/vercel.json) và frontend production dùng /api qua rewrite cùng origin web; vẫn cần kiểm tra cookie/CSRF trên trình duyệt và cấu hình triển khai thực tế.

Kiểm tra HTTP local với NODE_ENV được ConfigService giả lập là production cho thấy Set-Cookie có **HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age=604800**; logout giữ cờ tương ứng và xóa cookie. AuthService trong probe là mock, nên đây là kiểm chứng cách serialize header, chưa chứng minh trình duyệt HTTPS hoặc đăng nhập người dùng thật.

### 2.3. CORS — cho phép origin cụ thể khi dùng cookie

[main.ts](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/api/src/main.ts) truyền WEB_ORIGIN cho configureSecurity; nếu thiếu biến thì mặc định http://localhost:5173. Không tự coi giá trị fallback đó là domain production đã cấu hình đúng.

Trích [configureSecurity](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/api/src/common/security.ts):

~~~typescript
const origins = webOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin !== '' && origin !== '*');

app.enableCors({ origin: origins, credentials: true });
~~~

Ví dụ local: WEB_ORIGIN=http://localhost:5173. Với web production, giá trị cần khớp origin HTTPS của web, chẳng hạn https://ecommerce-dayora-project.vercel.app, không thêm path. Đây là ví dụ cấu hình theo domain nhóm, không phải kết quả đọc biến môi trường Render trong lượt này.

Khi origin được phép, response trả Access-Control-Allow-Origin khớp origin và Access-Control-Allow-Credentials=true. Với origin ngoài danh sách, không trả header cho phép origin đó. Nếu cấu hình chỉ có dấu *, code loại nó khỏi allowlist; không tự chuyển thành cho phép mọi origin khi bật credential.

**CORS kiểm soát việc trình duyệt đọc phản hồi, không phải phân quyền API.** Một request đơn giản có thể vẫn đến handler; request từ công cụ ngoài trình duyệt cũng không bị chính sách CORS của trình duyệt ngăn lại. Probe local gửi POST form từ origin không được phép đến endpoint echo giả lập: server trả 201 và handler được gọi, nhưng không có Access-Control-Allow-Origin. Không phải một cuộc khai thác CSRF hoặc thao tác dữ liệu khách hàng; endpoint probe không có xác thực và không có database. Cách diễn giải CORS dựa trên [MDN CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).

### 2.4. Brute-force — giới hạn đăng nhập sai và thời gian chờ

File common/auth-rate-limit.ts hiện **re-export** lớp từ auth/auth-rate-limit.ts, không phải một limiter thứ hai. [AuthRateLimit](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/api/src/auth/auth-rate-limit.ts) dùng các hằng số:

~~~typescript
const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const identity = `${ip}|${email.trim().toLowerCase()}`;
~~~

IP lấy từ req.ip, dự phòng req.socket.remoteAddress. main.ts đặt trust proxy=1; độ tin cậy IP thực tế còn phụ thuộc đúng cấu hình proxy/deploy, không được suy từ test local.

Luồng xử lý:

1. Chuẩn hóa khóa IP + email và xếp tuần tự các request cùng khóa để giảm khả năng vượt bộ đếm khi gọi đồng thời.
2. Chỉ UnauthorizedException được cộng là thông tin đăng nhập sai; lỗi nội bộ/database không bị tính thành sai mật khẩu.
3. Năm lần sai đầu trả 401. Sau lần sai thứ 5, blockedUntil được đặt thêm 15 phút; request tiếp theo, kể cả cố nhập đúng khi đang bị khóa, nhận 429 trước khi gọi hàm đăng nhập.
4. Khi trả 429, run gắn Retry-After bằng số giây cần chờ, làm tròn lên.
5. Đăng nhập thành công trước khi bị khóa xóa bộ đếm. Cửa sổ quan sát hoặc thời gian khóa hết hạn cũng xóa trạng thái tương ứng. Không diễn giải thành mọi lần gọi API đều bị giới hạn tổng cộng 5 request.

AuthController.login dùng IP + email; auth/oauth dùng IP + chuỗi cố định oauth. **register hiện gọi thẳng auth.register, không đi qua limiter**; không ghi rằng lớp này đã bảo vệ cả đăng ký. Chặn dò mật khẩu phân tán nhiều IP hoặc bảo vệ đăng ký là phạm vi còn cần đánh giá.

Bộ đếm/queue lưu trong Map của process, tối đa 10.000 entry với cơ chế loại entry; không phải kho dùng chung giữa nhiều instance, khởi động lại có thể mất bộ đếm. DISABLE_RATE_LIMIT=1 chỉ bỏ qua run khi không phải production; báo cáo không bật biến này. Test hiện có chứng minh các nhánh được nêu ở mục 2.7, không thay cho đo tải hoặc bảo vệ phân tán.

### 2.5. Lọc đầu vào và phản hồi lỗi

Trích configureSecurity:

~~~typescript
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
}));
app.useGlobalFilters(new SafeExceptionFilter());
app.use(json({ limit: '100kb' }));
app.use(urlencoded({ extended: false, limit: '100kb' }));
~~~

whitelist xác định các trường thuộc DTO có decorator validation; forbidNonWhitelisted=true làm request có trường ngoài DTO nhận **400**, thay vì âm thầm bỏ trường rồi chấp nhận. transform chuyển dữ liệu theo DTO/cấu hình, không thay cho kiểm tra kiểu/ràng buộc. Hiệu lực còn phụ thuộc handler có DTO phù hợp, không tự làm mọi plain object đều được validate.

Ví dụ gửi { name: "fixture", extra: true } vào endpoint test có DTO chỉ cho name nhận 400; body 110KiB nhận 413 do vượt limit=100kb. Các phép thử này chạy trên HTTP local, không phải gửi body lớn vào API QA.

[SafeExceptionFilter](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/api/src/common/safe-exception.filter.ts) giữ mã và body các HttpException dưới 500. Lỗi 5xx hoặc lỗi nội bộ thông thường được log phía server và trả response chung:

~~~json
{"statusCode":500,"message":"Lỗi máy chủ"}
~~~

Test gây lỗi giả PRIVATE_SQL_ERROR xác nhận chuỗi nội bộ và stack không có trong response. Điều này không đồng nghĩa chi tiết lỗi biến mất khỏi log server hoặc mọi response 4xx tự được làm sạch; không đưa bí mật vào lỗi/log.

JSON sai cú pháp trong probe nhận **HTTP 400** và thông báo parser, không có stack: Nest chuyển lỗi parser thành HttpException trước khi filter bảo toàn response dưới 500. Không suy từ comment TODO trong filter thành việc mọi JSON hỏng đều trả 500. Probe đầu đã dự đoán sai 500; giữ rõ lần thử đó trong biên bản rồi sửa dự đoán để kiểm đúng yêu cầu 400, không sửa code hoặc test có sẵn.

### 2.6. Các lớp hỗ trợ và giới hạn kết luận

configureSecurity còn tắt X-Powered-By và đặt:

| Header | Giá trị tại nguồn đối chiếu |
|---|---|
| X-Content-Type-Options | nosniff |
| X-Frame-Options | DENY |
| Referrer-Policy | strict-origin-when-cross-origin |
| Cross-Origin-Resource-Policy | same-site |
| Strict-Transport-Security | max-age=31536000; includeSubDomains, chỉ khi production |

Bộ security.spec.ts đã đối chiếu các giá trị này. Kế hoạch SEC-11 trong TEST-CASES còn ghi SAMEORIGIN, khác code/test DENY; biên bản giữ **Actual=DENY**, không đổi Actual theo Expected cũ. Đồng bộ kế hoạch QA cần thực hiện riêng, không sửa hộ kết quả của QA trong task báo cáo.

Về XSS, [ProductPage](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/3bed36aa256ab95f4489a4027bfc9e3648b5df98/apps/web/src/pages/ProductPage.tsx) hiển thị review.comment bằng biểu thức text của React, không chèn HTML thô ở vị trí đã kiểm tra. Rà mã frontend không thấy dangerouslySetInnerHTML. Đây là kiểm tra code có giới hạn, chưa phải lượt chạy payload XSS trên trình duyệt. HttpOnly không được dùng làm bằng chứng “đã chặn mọi XSS”.

Về SQL injection, các truy vấn Prisma và các tagged template $queryRaw/$executeRaw được rà trong API dùng giá trị tham số, ví dụ voucherCode ở CheckoutService; không coi ValidationPipe hoặc ẩn lỗi 500 là biện pháp thay thế tham số hóa. Chưa chạy kiểm thử SQLi/penetration test độc lập hoặc xác minh cấu hình DB trong bước này.

### 2.7. Kết quả kiểm tra, T34 và trạng thái còn chờ

Ngày 11/12/2026 chạy hai lệnh trên bản nguồn được ghi ở mục 2.1:

~~~text
npm test -w api -- security --reporter=json --outputFile=<JSON ngoài repo>
npm test -w api -- src/auth/auth-rate-limit.spec.ts src/auth/auth.spec.ts src/common/pm-web-protection-probe.spec.ts --reporter=json --outputFile=<JSON ngoài repo>
~~~

| Nhóm kiểm tra | Kết quả | Phạm vi |
|---|---:|---|
| common/security.spec.ts | 5/5 Pass | Headers/CORS, 5 lần sai rồi 429, reset khi thành công, trường thừa/body lớn, ẩn lỗi nội bộ |
| auth/auth-rate-limit.spec.ts | 7/7 Pass | Chuẩn hóa, cửa sổ/khóa 15 phút, reset, đồng thời, Retry-After, lỗi khác và tách IP |
| auth/auth.spec.ts | 20/20 Pass | Test Auth có sẵn, gồm token/cookie và OAuth mock; không phải 20 ca tấn công mới |
| Probe phục vụ báo cáo | 3/3 Pass | Header cookie production/logout, giới hạn CORS với POST đơn giản, JSON hỏng trả 400 |
| **Tổng lượt cuối** | **35/35 Pass, 0 Fail, 0 Pending** | 32 ca có sẵn + 3 probe; không cộng thêm 67 ca của lượt .1 |

Probe ban đầu có 1 Fail do dự đoán JSON hỏng phải 500, trong khi Actual đúng là 400; 29 ca còn lại của lượt đó Pass. Bản cuối thay dự đoán bổ sung này thành yêu cầu 400 và không sửa assertion của bất kỳ test có sẵn nào. Bằng chứng giữ riêng kết quả ban đầu và lý do sửa; 35 Pass không chứng minh rằng mọi rủi ro đã được xử lý.

Repo ở SHA nguồn chưa có results/T34.md. Lượt này lập mới [T34 — rà soát có giới hạn](../../results/T34.md), không trình bày nó như biên bản QA đã có từ trước. [Manifest và kết quả](evidence/PRJ-P5-PM-1.2/web-protections-verification.json), [quan sát HTTP đã bỏ giá trị cookie](evidence/PRJ-P5-PM-1.2/probe-observations.json), [harness](evidence/PRJ-P5-PM-1.2/pm-web-protection-probe.spec.ts) và [cách tái hiện](evidence/PRJ-P5-PM-1.2/README.md) được lưu cùng báo cáo. Harness được chuyển ra thư mục bằng chứng sau kiểm tra, không thêm vào bộ test API hoặc code chạy production.

Các ca SEC-08–11 trong [kế hoạch QA](../testing/TEST-CASES.md) có phần tương ứng được đối chiếu local; không tự đổi trạng thái Chưa chạy trong kế hoạch thành QA Pass. Cookie/CORS trên trình duyệt HTTPS, CSRF đầy đủ, XSS/SQLi runtime và quét bí mật SEC-12 chưa được thực hiện trong lượt này.

**Kết luận bước .2:** đã mô tả đủ bốn biện pháp với giá trị thực tế, đoạn code minh họa, kết quả test và biên bản rà soát; sẵn sàng review tài liệu. Chưa kết luận toàn bộ NFR04 hoặc phase P5 đã nghiệm thu. Bảng đóng góp ở bước .3 chưa thực hiện.

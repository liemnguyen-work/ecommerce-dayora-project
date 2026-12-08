# Chương 4. Kiểm thử

Chương này trình bày phạm vi, phương pháp và kế hoạch kiểm thử DAYORA. Các kết quả đã có được ghi theo đúng mốc và nguồn minh chứng. Kết quả của lượt kiểm thử P5 sẽ được bổ sung ở bước PRJ-P5-QA-1.4.

## 4.1 Phạm vi và phương pháp

| Phương pháp | Phạm vi | Căn cứ đánh giá |
| --- | --- | --- |
| Kiểm thử tự động với Vitest | Kiểm thử đơn vị và tích hợp cho xác thực, giỏ hàng, checkout, Kit Builder và xử lý sự kiện SePay. | Kết quả từng bộ test, phiên bản mã nguồn và log chạy. |
| Kiểm thử chức năng thủ công | Điều hướng, tìm kiếm, chi tiết sản phẩm, tạo và điều chỉnh bộ, giỏ, voucher, checkout, thanh toán, giao hàng, đánh giá và quản trị. | Giao diện, phản hồi API và trạng thái dữ liệu được đối chiếu với Expected của từng ca. |
| Kiểm thử bảo mật | Phân quyền theo vai trò và chủ sở hữu, giới hạn đăng nhập, cookie phiên, CORS, header bảo mật và quét bí mật. Tiêu chí rà soát tham chiếu OWASP và yêu cầu NFR04 của DAYORA. | Phản hồi API, trạng thái dữ liệu, cookie, header và báo cáo quét từ môi trường kiểm thử. |
| Kiểm thử trải nghiệm người dùng | Các tác vụ tìm sản phẩm, tạo bộ, thay món, áp voucher, đặt hàng, thanh toán và xem lại đơn theo kịch bản P6. | Tỷ lệ hoàn thành, thời gian, lỗi thao tác và phản hồi người tham gia theo [kịch bản thử nghiệm người dùng](../testing/USABILITY.md). |

Kế hoạch thực hiện theo thứ tự: chốt SHA và chuẩn bị dữ liệu thử, chạy bộ tự động, kiểm tra thủ công theo nhóm ca, ghi minh chứng và mở issue lỗi nếu cần. Sau khi có bản sửa, chạy lại ca lỗi và các ca hồi quy liên quan. Kết quả được ghi theo từng lượt chạy để truy vết về đúng SHA.

## 4.2 Môi trường kiểm thử

| Thành phần | Môi trường hoặc cấu hình dự kiến | Thông tin ghi khi chạy |
| --- | --- | --- |
| Máy và trình duyệt | Kiểm tra giao diện trên Chrome hoặc Edge. Windows là môi trường đối chiếu dự kiến. Khung viewport gồm 1366 px và 390 px. | Hệ điều hành, phiên bản trình duyệt, kích thước viewport và thiết bị thực tế. |
| API và kiểm thử tự động | Node.js 24 và workspace `api`. GitHub Actions dùng Ubuntu và Node.js 24.16.0 theo cấu hình tại mốc lập báo cáo. | SHA, phiên bản Node.js, lệnh chạy, mã thoát và link CI nếu có. |
| Cơ sở dữ liệu | Supabase PostgreSQL trên môi trường QA tách biệt. Dùng dữ liệu thử cho các ca đơn hàng, voucher và tồn kho. | Môi trường, mã dữ liệu thử và trạng thái trước, sau thao tác. |
| Thanh toán | SePay Test mode. Đối chiếu hợp đồng API và trạng thái đơn sau khi webhook được xử lý. | Mã đơn thử, thời điểm xử lý, phản hồi API và trạng thái thanh toán. |

Khi ghi kết quả, dùng cấu hình thực tế của từng lượt chạy và tránh đưa thông tin xác thực vào log hoặc ảnh.

## 4.3 Ma trận truy vết yêu cầu

Ma trận đối chiếu với [REQUIREMENTS](../../REQUIREMENTS.md). Mã ca dẫn về [TEST-CASES](../testing/TEST-CASES.md), trừ các ca SePay, chuyển trạng thái đơn và đánh giá dẫn tới [bản ca P3 tại PR #745](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/65c5446d2063e9026a42deef258153a8d064cc15/docs/testing/TEST-CASES.md).

| Yêu cầu | Nội dung kiểm tra | Căn cứ kiểm thử | Kết quả hoặc tình trạng |
| --- | --- | --- | --- |
| FR01 | Trang chủ và điều hướng | `TC-P1-24`, `TC-P1-34`–`TC-P1-39` | Có ca thủ công. Đối chiếu kết quả theo từng ca và SHA. |
| FR02 | Tìm kiếm, lọc và sắp xếp | `TC-P1-07`–`TC-P1-16`, `TC-P1-25`–`TC-P1-27` | Có ca thủ công. Đối chiếu kết quả theo từng ca và SHA. |
| FR03 | Chi tiết sản phẩm và biến thể | `TC-P1-17`–`TC-P1-19` | Có ca thủ công. Đối chiếu kết quả theo từng ca và SHA. |
| FR04 | Tài khoản, xác thực và hồ sơ | [auth.spec.ts](../../apps/api/src/auth/auth.spec.ts), `TC-P1-01`–`TC-P1-06`, `TC-P1-28`–`TC-P1-33` | Có bộ tự động và ca thủ công. Chưa tổng hợp lượt chạy P5. |
| FR05 | Đánh giá sau mua | `TC-P3-22`–`TC-P3-28` tại PR #745 | Bản ca tham chiếu ghi **Chưa chạy**. |
| FR06 | Nhập nhu cầu tạo bộ | [kit-dto.spec.ts](../../apps/api/src/kit/kit-dto.spec.ts), `KB-15`–`KB-24` | Ca KB **Chưa chạy** tại mốc lập báo cáo. |
| FR07 | Tạo và giải thích bộ | [kit-engine.spec.ts](../../apps/api/src/kit/kit-engine.spec.ts), `KB-01`–`KB-09` | Ca KB **Chưa chạy** tại mốc lập báo cáo. |
| FR08 | Thay món và kiểm soát ngân sách | [kit-integration.spec.ts](../../apps/api/src/kit/kit-integration.spec.ts), `KB-10`–`KB-14` | Ca KB **Chưa chạy** tại mốc lập báo cáo. |
| FR09 | Thêm, sửa và lưu giỏ hàng | [cart.service.spec.ts](../../apps/api/src/cart/cart.service.spec.ts), `TC-P2-01`–`TC-P2-10` | Bảng P2 ghi 10/10 ca thủ công **Pass**. |
| FR10 | Checkout và tạo đơn | [orders.service.spec.ts](../../apps/api/src/orders/orders.service.spec.ts), `TC-P2-32`, `KB-R07-01`–`KB-R07-02` | P2 ghi `TC-P2-32` **Pass**. Hai ca KB liên quan **Chưa chạy**. |
| FR11 | Thanh toán SePay Test mode | [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts), `TC-P3-01`–`TC-P3-07` và `TC-P3-SP-01`–`TC-P3-SP-05` tại PR #745 | Có test tự động. Bản ca P3 tham chiếu ghi 12 ca thủ công **Chưa chạy**. |
| FR12 | Phí và trạng thái giao hàng | [orders.service.spec.ts](../../apps/api/src/orders/orders.service.spec.ts), `TC-P2-22`–`TC-P2-31`, `TC-P3-08`–`TC-P3-19` tại PR #745 | Bảng P2 ghi 10/10 ca phí giao **Pass**. Ca chuyển trạng thái P3 tham chiếu ghi **Chưa chạy**. |
| FR13 | Khuyến mãi và voucher | [orders.service.spec.ts](../../apps/api/src/orders/orders.service.spec.ts), `TC-P2-11`–`TC-P2-21` | Bảng P2 ghi 11/11 ca voucher **Pass**. |
| FR14 | Quản trị dữ liệu cửa hàng | `TC-P1-20`–`TC-P1-23`, `TC-P1-40`–`TC-P1-45` | Có ca cho quyền quản trị, SKU, tài khoản và sản phẩm. Cần đối chiếu độ bao phủ theo từng chức năng. |
| FR15 | Quản lý đơn và tồn kho | `TC-P2-32`, `TC-P3-08`–`TC-P3-19` tại PR #745, `KB-R07-02` | Có kết quả P2 cho tranh SKU cuối. Ca P3 và ca KB tham chiếu ghi **Chưa chạy**. |
| FR16 | Quản trị phiên bản RuleSet | `RS-01`–`RS-03`, `KB-R06-01` | Ca `KB-R06-01` **Chưa chạy**. |
| FR17 | Dashboard quản trị | Kế hoạch đối chiếu các chỉ số dashboard với dữ liệu QA theo cùng kỳ thống kê và cùng quy ước trạng thái đơn. | Chưa xác nhận mã ca hoặc file test tương ứng. |
| FR18 | Checklist và email nhắc | Kế hoạch kiểm tra checklist, đăng ký, đổi hoặc hủy lịch, xử lý hủy đơn và chống gửi trùng. | Yêu cầu nâng cao có điều kiện. Xác nhận phạm vi triển khai trước khi xếp lịch chạy. |
| NFR01 | Giao diện đáp ứng | Kiểm tra thủ công các màn hình chính ở 1366 px và 390 px theo AC08. | Chưa tổng hợp kết quả đối chiếu hai viewport. |
| NFR02 | Tương tác hỗ trợ người dùng | `KB-10`–`KB-14`, `KB-15`–`KB-24`, `KB-R07-01`. Đối chiếu riêng biểu mẫu, cảnh báo giá và xác nhận lại khi checkout trên giao diện. | Có ca nghiệp vụ liên quan, chờ đối chiếu trên giao diện. |
| NFR03 | Kiểm tra dữ liệu đầu vào | [kit-dto.spec.ts](../../apps/api/src/kit/kit-dto.spec.ts), [orders.service.spec.ts](../../apps/api/src/orders/orders.service.spec.ts), `KB-18`–`KB-24`, `SEC-01c` | Có test và ca kiểm tra ở API. Cần ghi kết quả tương ứng phía giao diện. |
| NFR04 | Phân quyền và bảo mật | [auth.spec.ts](../../apps/api/src/auth/auth.spec.ts), các ca P5 ở mục 4.5. | 10 ca P5 **Chưa chạy**. Các yêu cầu bảo mật còn lại cần được đối chiếu riêng. |
| NFR05 | Nhất quán và toàn vẹn dữ liệu | `TC-P2-32`, `KB-R06-01`, `KB-R07-02`, [sepay-webhook.spec.ts](../../apps/api/src/payments/sepay-webhook.spec.ts) | Có minh chứng P2 cho tranh SKU cuối. Chưa tổng hợp kết quả P5 và SePay trên QA. |

## 4.4 Kết quả kiểm thử tự động

| Đợt kiểm | Ngày và SHA | Số file đạt / tổng | Số ca đạt / tổng | Độ bao phủ backend API | Minh chứng |
| --- | --- | --- | --- | --- | --- |
| Phase 1 | 2026-11-16, `1a54984` | 7/7 | 51/51 | Chưa có số liệu | Mục Tổng kết kiểm thử tự động Phase 1 trong [TEST-CASES](../testing/TEST-CASES.md) và [CI #209](https://github.com/liemnguyen-work/ecommerce-dayora-project/actions/runs/43885217965/job/133361401276). |
| Lượt tổng hợp P5 | Chờ ghi ngày và SHA đã chạy | Chưa chạy | Chưa chạy | Chưa đo | Bổ sung log Vitest và link CI tại bước `.4`. |

Ở lượt P5, dùng `npm test -w api` để chạy workspace API. Ghi số file, số ca đạt, lỗi hoặc bỏ qua và mã thoát từ output thực tế. Khi có báo cáo độ bao phủ, ghi phạm vi đo và tỷ lệ dòng, nhánh, hàm, câu lệnh. Tỷ lệ ca đạt và độ bao phủ được báo cáo riêng.

## 4.5 Kết quả kiểm thử thủ công và ca đặc thù

| Nhóm | Mã ca và quy mô | Kết quả ghi nhận | Minh chứng hoặc nội dung cần bổ sung |
| --- | --- | --- | --- |
| Kit Builder (AC02) | `KB-01`–`KB-24`, 24 ca | 24 ca **Chưa chạy** trong bảng thiết kế. | Ghi kết quả từng ca và đính kèm minh chứng cho các trường hợp biên về sức chứa, ngân sách, đồ đã có và tồn kho. |
| Tranh chấp tồn kho (AC04) | `TC-P2-32` và `KB-R07-02` | `TC-P2-32` **Pass** ngày 2026-11-22. `KB-R07-02` **Chưa chạy**. | Ca P2 ghi một yêu cầu trả HTTP `201`, yêu cầu còn lại trả `409`. Sau lượt kiểm tra, `stock = 1` và `reserved = 1`. |
| Webhook SePay (AC05) | `TC-P3-01`–`TC-P3-07` và `TC-P3-SP-01`–`TC-P3-SP-05`, 12 ca | Bản ca tại PR #745 ghi 12 ca **Chưa chạy**. | Đối chiếu API, trạng thái đơn và sự kiện webhook theo [hợp đồng API](../API-CONTRACT.md) và [quyết định D12](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/744). Ghi minh chứng Test mode riêng với kết quả mock. |
| Voucher (AC06) | `TC-P2-11`–`TC-P2-21`, 11 ca | Bảng P2 ghi 11/11 ca **Pass** ngày 2026-11-21. | Minh chứng theo từng ca voucher trong [TEST-CASES](../testing/TEST-CASES.md). |
| Phân quyền và an toàn hệ thống (AC07, NFR04) | 10 ca P5 liệt kê bên dưới | 10 ca **Chưa chạy**. | Khi chạy, ghi kết quả theo mã ca, SHA, môi trường và minh chứng. |

**Minh chứng lịch sử P2 cho ca tranh SKU cuối**

![Phản hồi API của ca TC-P2-32](../testing/evidence/P2/TC-P2-32-API.png)

[Đối chiếu tồn kho sau ca TC-P2-32 trên Supabase](../testing/evidence/P2/TC-P2-32-Supabase.png).

**Danh sách ca P5 chờ chạy**

| Mã ca | Nội dung | Trạng thái |
| --- | --- | --- |
| `SEC-01` | Khách không xem được đơn của khách khác | Chưa chạy |
| `SEC-01b` | Khách không hủy được đơn của khách khác | Chưa chạy |
| `SEC-01c` | Từ chối cập nhật giỏ có định danh của khách khác | Chưa chạy |
| `SEC-02` | Khách đăng nhập không có quyền đọc API quản trị | Chưa chạy |
| `SEC-02b` | Phiên chưa đăng nhập bị chặn ở API cần xác thực | Chưa chạy |
| `SEC-08` | Giới hạn số lần đăng nhập sai | Chưa chạy |
| `SEC-09` | Thuộc tính bảo mật của cookie phiên | Chưa chạy |
| `SEC-10` | API chỉ cho phép origin đã cấu hình | Chưa chạy |
| `SEC-11` | Header bảo mật trong phản hồi API | Chưa chạy |
| `SEC-12` | Quét bí mật trong các tệp Git theo dõi | Chưa chạy |

Khi kiểm tra `SEC-11`, xác nhận cấu hình header của API tại SHA được chạy. Với `SEC-12`, xác nhận bộ test quét bí mật có trong workspace `api` và thực sự được thực thi. Nếu thiếu điều kiện để chạy, ghi **Blocked** kèm lý do và công việc phụ thuộc.

## 4.6 Bảng lỗi (Defect Log)

Bổ sung một dòng cho mỗi lỗi đã được xác nhận. Ghi mã ca, SHA phát hiện, kết quả mong đợi, kết quả thực tế và minh chứng trong issue lỗi. Khi kiểm tra lại, ghi SHA bản sửa, ngày chạy và kết quả retest.

| Issue lỗi | Mã ca | Nội dung và minh chứng | Ưu tiên | Người khắc phục | Trạng thái | Kết quả retest |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa tổng hợp lỗi cho lượt P5 | — | Bổ sung từ issue lỗi đã xác nhận khi có kết quả thực thi. | — | — | Chưa có dữ liệu | — |

## 4.7 Giới hạn còn tồn tại

- Test dùng Prisma mock kiểm tra logic nghiệp vụ và phản hồi ứng dụng trong phạm vi dữ liệu giả lập. Tính nhất quán của transaction, giữ tồn và xử lý đồng thời cần được đối chiếu thêm trên PostgreSQL QA.
- Minh chứng SePay Test mode phụ thuộc vào cấu hình tài khoản thử và khả năng nhận webhook của API QA. Phạm vi của lượt kiểm tra gồm giao dịch thử, trạng thái đơn và dữ liệu đối soát quan sát được trên QA.
- Nếu cấu hình giới hạn đăng nhập dùng bộ đếm trong RAM, kết quả chỉ áp dụng cho instance được kiểm tra. Hành vi khi khởi động lại, qua proxy hoặc chạy nhiều instance cần có ca và minh chứng riêng.
- Kết quả P1 và P2 phản ánh các lượt đã ghi trong tài liệu. Kết luận P5 cần gắn với SHA, ngày chạy, dữ liệu và môi trường tương ứng.

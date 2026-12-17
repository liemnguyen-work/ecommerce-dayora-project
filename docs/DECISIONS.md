---
tags: [decisions]
---
# DECISIONS — Quyết định nghiệp vụ và kỹ thuật

Mỗi dòng một quyết định. Trạng thái: **đề xuất** (chờ nhóm duyệt ở P0) → **chốt** (đã duyệt, ghi ngày và người duyệt) → **thay đổi** (ghi [CHANGELOG](CHANGELOG.md)). Quyết định lớn có thể viết ADR theo [mẫu](adr/_TEMPLATE.md). Về [HOME](../HOME.md).

Những dòng có trạng thái **đề xuất** cần được nhóm duyệt; khi chốt, ghi ngày và người duyệt. Các dòng khác được mô tả theo trạng thái tại bảng.

## Kỹ thuật
| Mã | Quyết định đề xuất | Trạng thái |
|---|---|---|
| K01 | Stack: React + TypeScript + Tailwind + Vite (web) / NestJS (API) / PostgreSQL trên Supabase / SePay Test mode (QR chuyển khoản và webhook; theo K12) | đề xuất |
| K02 | Monorepo npm workspaces `apps/web`, `apps/api` | đề xuất |
| K03 | ORM và migration (ví dụ Prisma + `prisma migrate`); mọi thay đổi schema qua migration | đề xuất |
| K04 | Deploy: web Vercel, API Render, DB Supabase | đề xuất |
| K05 | Auth: JWT trong cookie httpOnly; mật khẩu băm có salt (bcrypt hoặc scrypt) | đề xuất |
| K06 | Animation: tôn trọng `prefers-reduced-motion` | đề xuất |
| K07 | Test: Vitest hoặc Jest (API); CI GitHub Actions chạy lint + test + build mỗi PR | đề xuất |
| K09 | Giao diện dùng được trên desktop 1366×768 và mobile 390×844; đối chiếu yêu cầu responsive AC08 | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh |
| K10 | Phương án giao diện mang phong cách portfolio; được thay bằng K11 để phù hợp mục tiêu bán hàng | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh; thời điểm thay thế chưa xác minh |
| K11 | Dùng bố cục giao diện phù hợp website bán hàng thay cho phương án K10 | áp dụng theo xác nhận của QA do Liêm cung cấp; ngày và người duyệt chưa xác minh |
| K12 | Thay VNPay Sandbox bằng **SePay** (QR VietQR và webhook). Lý do: nhóm không tự đăng ký được VNPay Sandbox. Dùng Test mode khi phát triển; xác thực webhook bằng khóa API, giữ nguyên nguyên tắc giữ tồn, xử lý đến muộn và ba trục trạng thái D06–D08. ZaloPay, MoMo và giả lập nội bộ là phương án dự phòng; payOS không được chọn vì cần gắn tài khoản ngân hàng thật. | chốt 26/11/2026 theo quyết định nhóm |
| K13 | Tách phần CSS giỏ hàng từ `catalog.css` sang `cart.css` do FD1 phụ trách; phần quản trị sang `admin.css` do FD2 phụ trách; màu và token chung ở `index.css` do PD phụ trách. Mỗi file có một người sửa theo phân công; thay đổi dùng chung phối hợp trước để tránh ghi đè hoặc xung đột. | **chốt theo PRJ-P6-PM-2.2**; PM Liêm ghi nhận ngày 11/12/2026 |
| K14 | Nghiệm thu riêng đợt bổ sung catalog/giỏ ngày 13/12/2026: PM Liêm tự kiểm tra và chấp nhận, không cần thêm vòng review hoặc QA kiểm thử lại. Xem chi tiết bên dưới. | **chốt ngày 15/12/2026 theo xác nhận trực tiếp của PM Liêm** |

<a id="k14-catalog-cart-acceptance-20261215"></a>

### K14 — PM tự kiểm tra và chấp nhận phần bổ sung ngày 15/12/2026

PM Liêm đã tự kiểm tra và chấp nhận ba phần bổ sung: nhãn phần trăm giảm giá trên thẻ sản phẩm, gợi ý sản phẩm bổ sung trong giỏ hàng và quản trị Product/Category gồm tạo/sửa sản phẩm, quản lý nhóm hàng và tồn kho.

Đối với đúng đợt bổ sung này, không cần thêm vòng review hoặc yêu cầu QA kiểm thử lại. Quyết định không mở rộng sang các thay đổi mới hoặc các phần khác của hệ thống.

- Nguồn xác nhận: PM Liêm nêu đã tự kiểm tra và yêu cầu cập nhật quyết định trong cuộc trao đổi ngày 15/12/2026.
- Quyết định này thay trạng thái chờ review/nghiệm thu riêng của đợt bổ sung trong D14, hai tài liệu CATALOG-CART-COMPLETION và mục tiến độ tương ứng.
- Giữ nguyên số liệu, môi trường và giới hạn của các lượt kiểm tra đã lưu. Ghi người chấp nhận là **PM Liêm**, không đổi thành QA đã kiểm thử hoặc đã Pass các ca mới.
- Khi dùng checklist PR cho phần đã được chấp nhận này, ghi mục review/QA bổ sung là **Không áp dụng theo K14**, dẫn quyết định thay vì yêu cầu chạy lại. CI hiện hành và kết quả QA của các phần khác được giữ nguyên.
- Đây là cập nhật quyết định và tài liệu. Không tự thay đổi mã ứng dụng, dữ liệu, triển khai, trạng thái issue hoặc quyền merge/push.

## Nghiệp vụ (bảng 2.6 — câu hỏi cần chốt trước khi code)
| Mã | Câu hỏi | Phương án đề xuất | Trạng thái |
|---|---|---|---|
| D01 | Đếm SKU, định mức Kit | 30 SKU = 30 biến thể bán. Định mức + danh sách thiết yếu/tùy chọn mỗi tình huống lưu trong RuleSet v1 (JSON), PM + BD2 chốt | đề xuất |
| D02 | Phí giao và vùng giao hàng | Tạm tính khi chưa đủ địa chỉ: 30.000 ₫. Trong TP. Hồ Chí Minh: “Phường …” là nội thành 20.000 ₫; “Xã …” hoặc “Đặc khu …” là ngoại thành 30.000 ₫. Tỉnh/thành khác: 40.000 ₫. Miễn phí trong TP. Hồ Chí Minh khi tiền hàng sau giảm ≥ 500.000 ₫. Vùng lấy từ tỉnh/thành và phường/xã/đặc khu khách chọn, không có ô tự tích nội/ngoại thành. | **chốt 10/12/2026**; ghi nhận theo PRJ-P6-PM-2.1 |
| D03 | Kết hợp ưu đãi | Giá sale trên SKU + **1** voucher/đơn. Voucher tính trên tiền hàng sau sale, không trên phí giao. Giảm % làm tròn xuống, có trần `maxDiscount` | đề xuất |
| D04 | Đăng nhập khi mua | Khách vãng lai xem hàng + thử Kit Builder; giỏ/checkout cần đăng nhập; bộ kit đang dở lưu `sessionStorage` và đưa vào giỏ sau khi đăng nhập | đề xuất |
| D05 | Điều kiện đánh giá | Chỉ khi đơn đã thanh toán và đã giao; mỗi (user, sản phẩm, đơn) 1 đánh giá | đề xuất |
| D06 | Giữ/trừ tồn | Tạo đơn: `reserved += qty` trong transaction (kiểm `stock - reserved ≥ qty`). Webhook thanh toán thành công: `stock -= qty, reserved -= qty`. Thất bại/hủy/hết hạn 15 phút: `reserved -= qty` | đề xuất |
| D07 | Callback đến muộn | Webhook thanh toán thành công sau khi đơn đã hết hạn: còn tồn → giữ lại và xác nhận đơn; hết → đánh dấu đã trả tiền + cần hoàn tiền thủ công, ghi log | đề xuất |
| D08 | Trạng thái đơn | Tách 3 trục: `status`, `paymentStatus`, `shippingStatus`. Admin chỉ chuyển theo sơ đồ, mỗi lần ghi log | đề xuất |
| D09 | Bộ kit nháp khi có quy tắc mới | Kit gắn `ruleSetVersion`. Checkout so phiên bản; khác thì báo và yêu cầu khách xác nhận lại | đề xuất |
| D10 | Dashboard | Doanh thu = tổng `total` của đơn đã thanh toán, chưa hủy; bán chạy theo số lượng; mặc định 30 ngày gần nhất | đề xuất |
| D11 | Innovation | FR18 (checklist + email nhắc) chỉ làm nếu cuối P5 core đạt; quyết định ở buổi chốt P5. Có thể thay bằng phương án khác nếu nhóm chốt và ghi CHANGELOG | đề xuất |
| D12 | Đối soát webhook chưa tìm thấy đơn | Bổ sung bảng `PaymentWebhookEvent` độc lập, chống trùng `(provider, txnNo)`, lưu giao dịch đã xác thực ở trạng thái `UNMATCHED` trước khi trả HTTP 200. Giữ `Payment.orderId` và `OrderStatusLog.orderId` bắt buộc; không tạo đơn giả. Lỗi lưu trả 5xx; giao dịch lặp không phát sinh tác động lần hai. | chốt phương án 01/12/2026 bởi PM Liêm; Hoàn triển khai, Châu review model/migration/hợp đồng trước merge |
| D13 | Khối “Bán chạy” trên trang chủ | Làm theo FR01; xếp theo tổng số lượng bán của đơn đã thanh toán (`paymentStatus = PAID`), chưa hủy, trong 30 ngày gần nhất, dùng cùng định nghĩa số lượng/thời gian của D10. Không xếp theo doanh thu hoặc số lượt xem. | **chốt theo PRJ-P6-PM-2.2**; PM Liêm ghi nhận ngày 11/12/2026 |
| D14 | “Gợi ý bổ sung” ở giỏ | **Trong phạm vi bổ sung ngày 13/12/2026:** tối đa bốn Product đang bán, còn SKU khả dụng, loại Product đã có trong giỏ; ưu tiên nhóm hàng/tình huống, fallback ổn định; khách chủ động thêm dòng mua lẻ, không dùng AI. Lỗi gợi ý độc lập với checkout/voucher. Xem lịch sử D14 bên dưới. | PM Liêm giao bổ sung ngày 13/12/2026 và xác nhận đã tự kiểm tra, chấp nhận ngày 15/12/2026 theo K14. Không cần thêm review hoặc QA kiểm thử lại đợt bổ sung này |
| D15 | Điều hướng quản trị | Header hiện mục **“Quản trị”** khi tài khoản đã đăng nhập có role `ADMIN`; khách chưa đăng nhập và tài khoản khác không thấy mục này. API quản trị vẫn kiểm tra quyền tại backend; hiển thị/ẩn điều hướng không thay thế phân quyền. | **chốt theo PRJ-P6-PM-2.2**; PM Liêm ghi nhận ngày 11/12/2026 |
| D16 | Giữ các API hiện có | Giữ `DELETE /cart` cho nút **“Xóa giỏ”** và `POST /kits/ai-chat` cho hội thoại Kit Builder. Với tiền tố API hiện tại, URL công khai tương ứng là `/api/cart` và `/api/kits/ai-chat`. Không loại bỏ hai API khi đồng bộ phạm vi/tài liệu. | **chốt theo PRJ-P6-PM-2.2**; PM Liêm ghi nhận ngày 11/12/2026 |

### D14 — Lịch sử và phạm vi điều chỉnh ngày 13/12/2026

Quyết định cũ được ghi ngày 11/12/2026 theo PRJ-P6-PM-2.2: **Ngoài phạm vi** phiên bản hiện tại. Lý do: tập trung hoàn thiện luồng giỏ–checkout–thanh toán và khối Bán chạy đã có trong FR01; tránh mở thêm luồng gợi ý và ca kiểm thử chưa thuộc phạm vi đã chốt. Quyết định này chỉ áp dụng gợi ý ở giỏ, không loại bỏ Kit Builder hoặc AI chat.

Ngày 13/12/2026, PM Liêm yêu cầu bổ sung quản trị Product/Category, gợi ý giỏ và nhãn phần trăm giảm để đáp ứng đồ án. Chỉ nội dung loại gợi ý giỏ khỏi phạm vi ở D14 được thay thế; không coi tính năng đã có hoặc đã nghiệm thu từ ngày 11/12. Chi tiết mới nằm ở FR09 và [ca bổ sung độc lập](testing/CATALOG-CART-COMPLETION.md). Việc này không cho phép sửa kết quả QA cũ, seed/migration dùng chung hoặc triển khai production.

### D02 — Quy tắc vùng giao hàng đã chốt ngày 10/12/2026

| Tỉnh/thành khách chọn | Phường/xã/đặc khu khách chọn | Vùng do server xác định | Phí giao cơ bản |
|---|---|---|---:|
| TP. Hồ Chí Minh | “Phường …” | HCM_INNER — nội thành | 20.000 ₫ |
| TP. Hồ Chí Minh | “Xã …” hoặc “Đặc khu …” | HCM_OUTER — ngoại thành | 30.000 ₫ |
| Tỉnh/thành khác | Theo địa chỉ khách chọn | OTHER | 40.000 ₫ |

- **Miễn phí:** cả hai vùng trong TP. Hồ Chí Minh được miễn khi **tiền hàng sau giảm từ 500.000 ₫ trở lên**. Tính theo giá sale hợp lệ của SKU rồi trừ giảm voucher hợp lệ; không cộng phí giao vào ngưỡng. Tỉnh/thành khác vẫn 40.000 ₫ tại ngưỡng này.
- **Xác định vùng:** lấy tỉnh/thành và phường/xã/đặc khu trong địa chỉ khách chọn. Không có ô khách tự tích nội thành hoặc ngoại thành; server tính và kiểm tra lại vùng/phí, không tin cờ vùng do khách tự khai.
- **Chưa đủ địa chỉ:** phí giao tạm tính 30.000 ₫, chưa áp ngưỡng miễn phí của địa chỉ đã xác định; tính lại khi có địa chỉ hợp lệ và trước khi chốt đơn. Địa chỉ trong TP. Hồ Chí Minh thiếu tiền tố nhận diện không được tự coi là nội thành.
- **Biên kiểm thử:** 499.999 ₫ sau giảm vẫn chịu phí theo vùng; 500.000 ₫ sau giảm được miễn tại TP. Hồ Chí Minh. Nếu trước giảm đạt ngưỡng nhưng sau giảm thấp hơn ngưỡng thì chưa được miễn.

Đối chiếu ngày 11/12/2026 tại [fad8a70](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/fad8a7003e31b5aab7d7ce675f33ac9b5d359414): [xác định vùng/phí](../apps/api/src/pricing/shipping.ts), [tính tiền sau giảm](../apps/api/src/pricing/pricing.ts), [cấu hình phí trong seed](../apps/api/prisma/seed.ts), [địa chỉ checkout](../apps/web/src/pages/CheckoutPage.tsx). Code đọc phí/ngưỡng từ ShippingRate; bước tài liệu này không chạy seed hoặc xác nhận cấu hình database triển khai đã đồng bộ.

### Phạm vi P6 — các quyết định K13, D13–D16

Các dòng trên ghi lại phạm vi đã chốt trong PRJ-P6-PM-2.2, không phải biên bản nghiệm thu chức năng. D13 dùng định nghĩa bán chạy của D10; không tự chuyển toàn bộ dòng D10 hoặc các dòng còn ở trạng thái đề xuất sang đã duyệt.

Đối chiếu mã nguồn ngày 11/12/2026 tại [fad8a70](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/fad8a7003e31b5aab7d7ce675f33ac9b5d359414):

- **Bán chạy (D13):** [FR01](../REQUIREMENTS.md#fr01-trang-chủ-và-điều-hướng) có yêu cầu khối bán chạy. [HomeSections](../apps/web/src/components/home/HomeSections.tsx) hiện lấy danh sách từ `/products`; [CatalogService](../apps/api/src/catalog/catalog.service.ts) chưa xếp danh sách này theo lượng bán trong 30 ngày. Cần triển khai/kiểm thử trước khi ghi đã đạt D13.
- **Phân công CSS (K13):** [cart.css](../apps/web/src/cart.css), [admin.css](../apps/web/src/admin.css) và [index.css](../apps/web/src/index.css) đã tồn tại, được nạp trong [main.tsx](../apps/web/src/main.tsx). FD1/FD2/PD tiếp tục sửa theo file được giao; không gom lại vào [catalog.css](../apps/web/src/catalog.css). Phân công là trách nhiệm sửa file, không phải kết luận mọi style/token đã được chuyển đầy đủ.
- **Điều hướng (D15):** [SiteHeader](../apps/web/src/components/SiteHeader.tsx) chưa có mục “Quản trị” tại bản đối chiếu. Quyết định chốt hành vi cần bổ sung; chưa xác nhận giao diện desktop/mobile đã nghiệm thu.
- **API giữ lại (D16):** [CartController](../apps/api/src/cart/cart.controller.ts) có `@Delete()` trong controller `cart` và kiểm tra đăng nhập; [KitController](../apps/api/src/kit/kit.controller.ts) có `@Post('ai-chat')` với giới hạn tần suất gọi. Bước này giữ nguyên code, không xác nhận kết nối AI hoặc hành vi nút trên bản triển khai.

## Ghi chú dữ liệu
- Chỗ dữ liệu sản phẩm mâu thuẫn (xem [PITFALLS](learning/PITFALLS.md#b1)): ghi ngày, quyết định, người duyệt ở đây.


## PM giao trang chi tiết ưu đãi và duyệt local trước push — 16/12/2026

Liêm chấp thuận đề xuất Xem ưu đãi mở trang chi tiết rồi mới chuyển tới sản phẩm. Yêu cầu kết nối dữ liệu quản trị, thêm sản phẩm có giá gạch thực từ salePrice, giữ các chức năng khác/phần QA, cập nhật tài liệu và kiểm tra. Migration chỉ bổ sung thông tin chương trình và liên kết Voucher. Không tạo công thức giảm giá mới hoặc tự nâng giá gốc.

PM yêu cầu duyệt localhost trước khi push. Chưa có xác nhận chấp nhận bản đang bàn giao. Không sửa dữ liệu QA/production, chưa chạy migration hoặc áp giá lên DB thật. [Chi tiết](testing/PROMOTION-DETAIL.md).


## PM yêu cầu ba ưu đãi và chỉnh giao diện catalog — 16/12/2026

Liêm yêu cầu thêm hai chương trình liên kết đúng voucher/sản phẩm, cập nhật trang sản phẩm và căn giữa chữ trong ô mã giảm giá. Dùng voucher hiện có, đích category GN/BL và nội dung giải thích rõ giới hạn dùng chung của DAYORA10. Chỉ chỉnh giao diện catalog và dữ liệu chương trình trong phạm vi này, giữ QA. Tiếp tục duyệt localhost trước push. Chưa có phản hồi PM chấp nhận kết quả. [Biên bản](testing/PROMOTION-CATALOG-REFINEMENT.md).


## PM điều chỉnh trải nghiệm trang sản phẩm, About và banner — 16/12/2026

Liêm yêu cầu hover và nhấn thêm giỏ rõ như giao diện DAYORA, trang Về chúng tôi cùng bố cục đã điều chỉnh, chữ trang chủ theo ảnh, các nút nổi bật hơn. Phạm vi là giao diện, giữ kiểm tra login/tồn/biến thể và kết quả API. Không đổi các luồng giao dịch hoặc giao thêm việc QA. Tiếp tục duyệt localhost trước push, chưa có xác nhận chấp nhận kết quả mới. [Biên bản](testing/STOREFRONT-EXPERIENCE.md).


## PM yêu cầu gom thay đổi và tạo PR — 16/12/2026

Liêm yêu cầu làm phần dưới trang chủ giống giao diện DAYORA, hỏi đáp About đúng nội dung/hiệu ứng mẫu và cập nhật tài liệu tới phần đã làm. Đồng thời cho phép commit/push/tạo PR một lần cho toàn bộ sửa đổi của phiên ưu đãi/catalog/storefront. Đây là chỉ đạo công bố nhánh và PR, không phải chỉ đạo merge, deploy hoặc áp DB. Giữ QA và các PR riêng đã có. [Phạm vi và minh chứng](testing/STOREFRONT-DELIVERY.md).


## PM yêu cầu chốt hai khối trang chủ và push cùng nhánh — 16/12/2026

Liêm yêu cầu bỏ thẻ “Chưa có sản phẩm phù hợp” khỏi minh họa trang chủ, làm nền/hover theo ảnh, phối hợp kiểu story cũ đẹp hơn với hiệu ứng hiện tại. Ba ví dụ được soạn đủ món thiết yếu thay các mục tùy chọn rỗng, không chỉnh Kit Engine hoặc dữ liệu thật. Giá minh họa và cơ chế tính lại được ghi rõ trên giao diện. Chỉ đạo mới cho phép commit/push tiếp vào feat/promotion-detail-preview-20261216 và cập nhật PR #1015, không tạo nhánh mới. Không có chỉ đạo merge/deploy/ghi DB. [Biên bản](testing/HOME-DEMO-REFINEMENT.md).


## PM yêu cầu điều hướng theo yêu cầu PM và push cùng nhánh — 16/12/2026

Liêm yêu cầu nút về đầu trang dùng trên các trang, header/menu theo ba ảnh, bìa riêng trang chủ nằm dưới header trong suốt và tiêu đề tab dùng -. Chỉ đạo tiếp tục push nhánh hiện có, không tạo nhánh mới. Giữ quyền ADMIN, tài khoản/giỏ/API và QA. Không có chỉ đạo merge/deploy hoặc ghi dữ liệu thật. [Chi tiết](testing/NAVIGATION-REFINEMENT.md).
<a id="kit-ai-experience-20261215"></a>

## PM chấp thuận cải thiện trải nghiệm Kit AI — 15/12/2026

Liêm giao triển khai cả bốn mục sau trải nghiệm website: giữ ngữ cảnh khi đổi nhu cầu, hỏi lại dữ liệu còn thiếu, tóm tắt thông tin có thể chỉnh và giải thích hạng mục đã mang đủ. Giữ chức năng khác và tránh tệp QA đang sửa. Liêm xác nhận đã review hướng cải thiện và không yêu cầu thêm vòng QA cho đúng đợt thay đổi này. Codex vẫn chạy các kiểm tra kỹ thuật liên quan, cập nhật tài liệu và báo kết quả thực tế.

Quyết định này không ghi rằng QA đã kiểm thử phiên bản mới, không đổi kết quả hay trạng thái task QA và không tắt CI/bảo vệ nhánh. Chưa có xác nhận PM đã trực tiếp chạy bản mới sau triển khai. Kết quả và giới hạn: [KIT-AI-EXPERIENCE](testing/KIT-AI-EXPERIENCE.md). Không thay quyết định chấp nhận catalog/giỏ ở PR tài liệu riêng.


### Điều chỉnh bố cục Kit AI theo yêu cầu trình bày sau phản hồi PM

Liêm cho biết bản local chưa phù hợp và yêu cầu điều chỉnh phần tạo bộ. Chỉ đạo này thay hướng bố cục AI lớn ở đầu trang của đợt bổ sung, không hủy bốn mục cải thiện xử lý đã giao. Dùng trợ lý và form gọn bên trái, danh sách món ở giữa, tổng tiền bên phải. Tóm tắt mở khi cần và dữ liệu còn thiếu được hỏi lần lượt. Backend, dữ liệu và phạm vi giao dịch giữ nguyên. [Kết quả và minh chứng](testing/KIT-AI-EXPERIENCE.md). Chưa ghi PM đã chấp nhận bản local sau lần chỉnh này.


### PM chấp nhận giao diện đã chỉnh và cho phép commit/push

Sau khi xem khung AI theo ảnh mẫu, Liêm phản hồi “oke á” và yêu cầu commit rồi push. Chấp nhận này áp dụng phần giao diện vừa trình bày và cho phép bàn giao toàn bộ đợt cải thiện Kit AI trên nhánh feat/kit-ai-experience-20261215. Không suy thành Gemini thật hoặc môi trường triển khai đã được kiểm thử. Giữ quyết định không giao thêm QA cho đợt bổ sung. Commit/push nhánh riêng, không tự merge main, triển khai hoặc thay đổi các PR QA. Nhật ký nối mục LIEM-20261215-AI-UX-7B31-006.

## Lịch sử AI và điểm khách hàng thân thiết

PM Liêm xác nhận phạm vi phát sinh từ yêu cầu vấn đáp: lưu lượt hỏi/kết quả AI cho Guest và tài khoản, khách xem lịch sử riêng và Admin xem lịch sử chung. PM chốt 100.000đ tiền hàng sau giảm giá được 1 điểm và 1 điểm đổi 1.000đ. Quy tắc này thay đề xuất tích theo 1.000đ trong bước hỏi yêu cầu ban đầu. Cộng khi PAID và DELIVERED, một lần theo đơn mới. Đổi tại checkout, hoàn khi hủy/hết hạn, không tự cộng đơn cũ. Không phát sinh API cộng điểm thủ công. Thay đổi ở nhánh feat/ai-history-loyalty, không chỉnh kết quả QA cũ hoặc tự phát hành lên website. [Chi tiết và minh chứng](testing/AI-HISTORY-LOYALTY.md).

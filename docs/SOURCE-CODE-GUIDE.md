# Hướng dẫn đọc mã nguồn DAYORA

## 1. Cách đọc chú thích

Mỗi tệp nguồn của ứng dụng có phần giới thiệu vai trò bằng tiếng Việt. Các hàm có tên, phương thức và thành phần giao diện được giải thích ngay phía trên khai báo. Các bước cần chú ý về quyền truy cập, giá, tồn kho, phiên bản quy tắc và thanh toán có giải thích tại phần xử lý tương ứng.

Trong VS Code, nhấn `Ctrl + P`, nhập đường dẫn tương đối trong các bảng dưới đây rồi nhấn Enter. Nhấn `Ctrl + F` để tìm tên hàm. Có thể rê chuột lên tên hàm có chú thích JSDoc để đọc giải thích.

Chú thích mô tả mục đích và điều kiện cần giữ, không lặp lại từng câu lệnh. Tên biến, tên hàm, đường dẫn API, trạng thái như `PAID`, thuộc tính thư viện và chỉ thị công cụ vẫn giữ đúng tên kỹ thuật để tra cứu và chạy chương trình.

## 2. Môi trường và điểm vào

| Tệp | Vai trò |
| --- | --- |
| [package.json](../package.json) | Các lệnh dùng chung của npm workspaces cho `apps/web` và `apps/api` |
| [apps/web/src/main.tsx](../apps/web/src/main.tsx) | Khởi tạo React, bộ định tuyến và ngữ cảnh tài khoản |
| [apps/web/src/App.tsx](../apps/web/src/App.tsx) | Ghép bố cục, định tuyến và xử lý tiêu đề/vị trí cuộn |
| [apps/web/src/lib/api.ts](../apps/web/src/lib/api.ts) | Gọi REST API, gửi cookie phiên và xử lý lỗi |
| [apps/api/src/main.ts](../apps/api/src/main.ts) | Khởi động NestJS, tiền tố `/api` và cấu hình bảo mật |
| [apps/api/src/app.module.ts](../apps/api/src/app.module.ts) | Đăng ký các mô-đun nghiệp vụ của máy chủ |
| [apps/api/src/common/security.ts](../apps/api/src/common/security.ts) | Kiểm tra đầu vào, nguồn truy cập và các header bảo vệ |
| [apps/api/src/common/safe-exception.filter.ts](../apps/api/src/common/safe-exception.filter.ts) | Trả lỗi phù hợp, tránh lộ thông tin lỗi nội bộ |

Hướng dẫn cài đặt, biến môi trường và lệnh chạy nằm tại [SETUP](SETUP.md). Không ghi mật khẩu, khóa API hoặc chuỗi kết nối thật vào chú thích hay commit.

## 3. Giao diện và tương tác

| Nhóm giao diện | Tệp chính cần đọc |
| --- | --- |
| Điều hướng và chân trang | `components/SiteHeader.tsx`, `components/SiteFooter.tsx`, `components/BackToTop.tsx` |
| Trang chủ | `pages/HomePage.tsx`, `components/home/HomeSections.tsx`, `HomeStory.tsx`, `KitPreview.tsx` |
| Giới thiệu và hỏi đáp | `pages/AboutPage.tsx`, `components/home/AboutFaqItem.tsx`, `about-faqs.ts` |
| Danh sách và thẻ sản phẩm | `pages/CatalogPage.tsx`, `components/catalog/ProductCard.tsx`, `lib/catalog.ts`, `lib/product-price.ts` |
| Chi tiết và đánh giá sản phẩm | `pages/ProductPage.tsx` |
| Đăng nhập, đăng ký và hồ sơ | `pages/LoginPage.tsx`, `RegisterPage.tsx`, `AccountPage.tsx`, `lib/auth.tsx` |
| Giỏ, checkout và đơn | `pages/CartPage.tsx`, `CheckoutPage.tsx`, `OrderPage.tsx`, `PaymentResultPage.tsx`, `lib/cart.ts` |
| Tạo bộ và nhập bằng AI | `pages/KitBuilderPage.tsx`, `components/KitAiPrompt.tsx`, `KitLineQuantity.tsx`, `lib/kit-ai-state.ts` |
| Lịch sử tư vấn và điểm thưởng | `components/CustomerActivity.tsx` hiển thị `AiHistoryPanel` và `LoyaltyPanel`. `pages/AccountPage.tsx` mở nội dung cá nhân, `pages/AdminPage.tsx` mở lịch sử tư vấn dành cho quản trị viên. |
| Chi tiết ưu đãi | `pages/PromotionPage.tsx`, `lib/promotions.ts` |
| Quản trị | `pages/AdminPage.tsx`, `components/admin/ProductEditor.tsx`, `CategoryDeleteButton.tsx` |

Các đường dẫn trong bảng này tính từ `apps/web/src/`. Tệp CSS đặt cạnh thành phần hoặc trong thư mục `src/`, có chú thích nêu phạm vi áp dụng. Chú thích của thành phần giải thích vai trò giao diện, phần nghiệp vụ được kiểm tra lại tại API.

## 4. API và cơ sở dữ liệu

Trong mỗi mô-đun NestJS, `*.controller.ts` tiếp nhận yêu cầu HTTP, `*.dto.ts` khai báo các trường được phép nhập và điều kiện kiểm tra, `*.service.ts` thực hiện nghiệp vụ. `*.module.ts` đăng ký các thành phần và phụ thuộc.

| Nhóm xử lý trong `apps/api/src/` | Nội dung chính |
| --- | --- |
| `auth/` | Đăng nhập, đăng ký, OAuth, băm mật khẩu, cookie, xác thực và vai trò |
| `catalog/` | Sản phẩm công khai, SKU, bộ lọc, bán chạy và gợi ý giỏ |
| `cart/` | Giỏ theo tài khoản, kiểm tra số lượng và dữ liệu bộ đồ |
| `pricing/` | Tiền hàng, voucher, phí giao và tổng thực trả |
| `orders/` | Tính thử, tạo/hủy đơn, giữ hàng, hết hạn và quyền sở hữu đơn |
| `payments/` | Tạo QR, xác thực webhook, chống giao dịch trùng và đối soát SePay |
| `kit/` | Tạo bộ theo quy tắc, lựa chọn thay thế, AI và ngữ cảnh chuyến đi |
| `customer-activity/` | Ghi câu hỏi và kết quả AI, giới hạn quyền xem lịch sử theo tài khoản, đối chiếu giỏ và đơn hàng |
| `loyalty/loyalty.ts` | Kiểm tra số điểm được đổi, ghi sổ tích điểm, trừ điểm và hoàn điểm |
| `me/`, `reviews/`, `promotions/` | Hồ sơ, lịch sử xem, đánh giá sau mua và ưu đãi công khai |
| `admin-*/`, `promotions/admin-promotions.*` | Các nghiệp vụ quản trị và nhật ký thay đổi |
| `prisma/` | Vòng đời kết nối và Prisma Client được sinh từ schema |

Luồng kết nối dữ liệu:

```text
Trang React → lib/api.ts → Controller → Service → PrismaService → PostgreSQL
                    ← JSON kết quả hoặc lỗi nghiệp vụ ←
```

[schema.prisma](../apps/api/prisma/schema.prisma) mô tả thực thể, quan hệ, chỉ mục và khóa duy nhất. `PrismaService` sử dụng lớp `PrismaClient` sinh từ schema. Các lệnh như `findMany`, `create`, `update` được Prisma chuyển thành thao tác PostgreSQL. Các vùng cần khóa hoặc cập nhật nguyên tử còn dùng SQL qua `$queryRaw`/`$executeRaw` với tham số của Prisma.

[prisma.config.ts](../apps/api/prisma.config.ts) cấu hình Prisma CLI. `DATABASE_URL` dùng cho ứng dụng và `DIRECT_URL` phục vụ tác vụ dữ liệu theo cấu hình môi trường. Lịch sử thay đổi cấu trúc nằm trong `apps/api/prisma/migrations/`. Không chỉnh lại migration đã áp dụng chỉ để dịch chú thích vì sẽ thay dấu kiểm lịch sử.

## 5. Các luồng chính và hàm cần giải thích

| Luồng | Hàm và tệp cần đọc | Điều kiện quan trọng |
| --- | --- | --- |
| Xác thực | `AuthProvider` trong `lib/auth.tsx` → `AuthController.login` → `AuthService.login/signToken`, `auth.guard.ts` | Cookie HttpOnly, trạng thái tài khoản và quyền được kiểm tra ở máy chủ. Phản hồi cũ không được khôi phục phiên đã đăng xuất |
| Tra cứu sản phẩm | `CatalogPage`, `ProductPage` → `CatalogService.list/detail/publicSku` | Lọc SKU phù hợp, dùng giá đang áp dụng và tồn khả dụng. `stock`/`reserved` nội bộ không được trả nguyên dạng công khai |
| Cập nhật giỏ | `CartPage.change` → `CartController.update` → `CartService.update` | Dòng giỏ phải thuộc tài khoản, tổng lượng cùng SKU không vượt tồn khả dụng |
| Tạo đơn | `CheckoutForm.submit/placeOrder` → `CheckoutService.create` | Tính lại báo giá, xác nhận thay đổi, khóa voucher và phiên bản quy tắc, giữ hàng bằng cập nhật có điều kiện rồi lưu bản chụp đơn |
| Thanh toán | `OrderDetails.pay` → `SepayQrService.create` → `SepayWebhookService.process` | QR không đồng nghĩa đã trả tiền. Webhook kiểm tra khóa, tài khoản, số tiền, mã đơn và giao dịch trùng trước khi cập nhật |
| Theo dõi đơn | `OrderDetails.load/poll`, `PaymentResult` | Giao diện đọc trạng thái từ API. HTTP 200 của webhook không tự chứng minh đơn đã được xác nhận thanh toán |
| Tạo và chỉnh bộ | `KitBuilderPage.buildKit/adjustLine` → `KitService.build` → `buildKitSnapshot` | Tính phần thiếu từ số người và đồ đã có, giới hạn theo công dụng, tồn và ngân sách. Không tự tăng ngân sách hoặc bỏ món thiết yếu |
| Giảm số lượng bộ | `KitLineQuantity` → `adjustLine` → bộ tính Kit | Khóa nút tại `minimumQuantity`, giải thích lý do theo hạng mục. Máy chủ vẫn kiểm tra lại mọi yêu cầu điều chỉnh |
| Nhập nhu cầu bằng AI | `KitAiPrompt.submit` → `KitAiService.parse` → `declaredTripFields`/`mergeTripPatch` | AI trích thông tin và ghép ngữ cảnh. Giá, SKU và tồn kho do luồng quy tắc quyết định. Có giới hạn tần suất và thời gian chờ |
| Từ tư vấn đến mua hàng | `AiHistoryInterceptor.intercept` → `CartService.add` → `CheckoutService.create` → `withAiPurchases` | Chỉ ghi mốc thêm giỏ sau khi kiểm tra tài khoản hoặc phiên khách. Tạo đơn lấy nguồn từ dòng giỏ. Xác nhận thanh toán dựa vào trạng thái đơn và nhật ký máy chủ. |
| Tra cứu lịch sử | `CustomerActivityController.history`, `AdminAiHistoryController.list` → `aiPurchaseInclude` | Khách chỉ thấy lượt hỏi và đơn của mình. Quản trị viên có thể xem cả lượt hỏi của khách vãng lai. |
| Điểm thưởng | `pointDiscount`, `redeemPoints`, `refundPoints`, `earnPoints` → `CustomerActivityController.loyalty` | Đổi 1 điểm giảm 1.000 đồng tiền hàng. Đơn đủ điều kiện được tích 1 điểm cho mỗi 100.000 đồng tiền hàng thực trả sau khi thanh toán và giao hàng. Phí giao hàng không tính điểm. |
| Voucher và phí giao | `OrdersService.preview` → `calculatePricing`, `resolveShippingZone`, `shippingFee` | Kiểm tra điều kiện voucher và vùng giao. Checkout đối chiếu lại để tránh tổng tiền bị cũ |
| Ưu đãi | `PromotionPage` → `PromotionsService.detail` và `AdminPromotionsService` | Nội dung, lịch hiển thị và voucher liên kết do quản trị cấu hình. Sao chép mã chưa áp dụng giảm giá vào đơn |
| Quản trị đơn | `OrderDetailPanel.move` → `AdminOrdersService.update` | Kiểm tra bước chuyển và trạng thái kỳ vọng, ghi nhật ký cùng cập nhật trong giao dịch |
| Quản trị quy tắc | `RuleSetDetail` → `AdminRuleSetsService.update/publish` | Chỉ sửa bản nháp, kiểm tra phiên bản, phát hành có khóa và ghi lịch sử |
| Đánh giá | `ReviewForm.submit` → `ReviewsService.create` | Chỉ đánh giá sản phẩm thuộc đơn của chính khách, đã thanh toán và đã giao, có ràng buộc ngăn trùng |

Các tệp giao diện trong bảng tính từ `apps/web/src/`, tệp dịch vụ tính từ `apps/api/src/`. Tên hàm được giữ nguyên để tìm trực tiếp trong VS Code.

## 6. Dữ liệu khởi tạo, công cụ và kiểm thử

- `apps/api/prisma/seed.ts` kiểm tra danh mục rồi khởi tạo dữ liệu theo cấu hình. Đây là tác vụ ghi dữ liệu, không chạy chỉ để đọc hoặc chụp mã.
- `prepare-kit-p4.ts`, `apply-kit-p4*.ts`, `update-product-content*.ts` giải thích cơ chế xem trước, kiểm tra phạm vi, sao lưu và áp dụng được duyệt.
- `apps/api/scripts/` chứa công cụ dữ liệu ưu đãi và giá giảm. Chỉ chạy chế độ áp dụng khi đã kiểm tra môi trường đích và được giao thao tác dữ liệu.
- `scripts/preview-*.cjs` phục vụ xem thử bằng dữ liệu riêng trong bộ nhớ. `scripts/roadmap-*.mjs` hỗ trợ theo dõi công việc. `scripts/smoke-live.mjs` kiểm tra tuyến có phản hồi, không thay cho kiểm thử toàn bộ nghiệp vụ.
- `*.spec.ts`, `*.test.ts` và `apps/web/tests/` chứa kiểm thử tự động. Chú thích trong ca thử mô tả điều kiện cần chứng minh, không thay cho kết quả chạy.
- `tools/contract-check.mjs` đối chiếu schema và tuyến API với hợp đồng tài liệu.
- `scripts/check-ai-purchases-local.cjs` kiểm tra nguồn AI qua giỏ, đơn và thanh toán. Công cụ gọi Gemini và giữ dữ liệu thử trong PostgreSQL cục bộ. `scripts/demo-ai-payment-local.cjs` mô phỏng thông báo thanh toán cho một đơn ở máy cục bộ.
- `scripts/check-loyalty-postgres.cjs` ghi dữ liệu thử trong một giao dịch rồi hoàn tác để đối chiếu số dư với sổ điểm. `apps/api/prisma/test-*-postgres.ts` phục vụ các môi trường thử riêng cho quy tắc, xếp hạng bán chạy và nội dung sản phẩm.

### Đọc lại các kịch bản lưu cùng báo cáo

Năm tệp sau lưu phiên bản dùng để tái hiện các lần kiểm tra trước. Một số biên bản đã ghi mã băm của tệp. Nhóm giữ nguyên bản gốc và đặt phần giải thích tại đây để có thể đối chiếu lại.

| Tệp lưu trữ | Mục đích và cách đọc |
| --- | --- |
| [r05-http-review.spec.ts](report/evidence/PRJ-P4-PM-1.2/r05-http-review.spec.ts) | Kiểm tra đổi món theo ngân sách. `sku` tạo thảm cùng sức chứa với các mức giá khác nhau. `line` mô tả biến thể và số lượng đã chọn. `post` gửi yêu cầu tạo hoặc chỉnh bộ và ghi lại phản hồi HTTP. |
| [current-http-review.spec.ts](report/evidence/PRJ-P4-PM-1.2/current-http-review.spec.ts) | Dùng `sku`, `line` và `post` như trên. Các ca bổ sung kiểm tra cách giao diện gửi dòng hàng cũ khi đổi SKU hoặc số lượng và đối chiếu 21 quy tắc của phiên bản đầu. |
| [kit-report-cross-check.spec.ts](report/evidence/PRJ-P4-PM-1.3/kit-report-cross-check.spec.ts) | `sku` tạo biến thể theo công dụng, quy cách và sức chứa. `inputFor` thay số người trong cùng chuyến picnic. Các ca đối chiếu số lượng, giá và phí giao với bảng tính tay độc lập. Lớp truy vấn dữ liệu dùng dữ liệu giả lập. |
| [pm-web-protection-probe.spec.ts](report/evidence/PRJ-P5-PM-1.2/pm-web-protection-probe.spec.ts) | `get` cung cấp cấu hình thử cho môi trường triển khai. `echo` đếm số lần yêu cầu đến được hàm xử lý và trả lại tên mẫu để kiểm tra phản hồi HTTP cùng chính sách truy cập khác nguồn. |
| [collect-contributions.mjs](report/evidence/PRJ-P5-PM-1.3/collect-contributions.mjs) | `git` đọc lịch sử và nội dung tệp tại phiên bản được chọn. `hash` tính mã băm để đối chiếu nguồn. Công cụ so sánh số commit với thống kê của Git và tra mã công việc, nhật ký theo thành viên. |

## 7. Phạm vi Việt hóa và bảo toàn hành vi

Việt hóa lời giải thích trong mã TypeScript/JavaScript, CSS, HTML, schema Prisma, cấu hình và công cụ do nhóm quản lý. Bổ sung chú thích cho các hàm có tên và luồng chính. Phần lời giải thích đã bằng tiếng Việt được giữ khi phù hợp.

Giữ nguyên mã thực thi, tên kỹ thuật, tuyến API, giá trị cấu hình, thông báo nghiệp vụ đang dùng, chuỗi chỉ dẫn gửi AI, lược đồ phản hồi AI và chỉ thị như `eslint-disable`. Không sửa mã sinh tự động, thư viện, tệp khóa phiên bản, migration đã lưu hoặc minh chứng QA cũ. Các phần này không được dịch như chú thích tự nhiên vì có thể ảnh hưởng chương trình hoặc tính toàn vẹn lịch sử.

Kết quả đối chiếu trước/sau và các kiểm tra đã chạy được ghi tại [biên bản kiểm tra chú thích](testing/VIETNAMESE-SOURCE-COMMENTS.md).

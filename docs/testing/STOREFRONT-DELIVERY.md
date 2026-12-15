# Bàn giao ưu đãi và trải nghiệm cửa hàng DAYORA — 16/12/2026

## Phạm vi bản gom theo yêu cầu PM

Liêm yêu cầu hoàn thiện toàn bộ phần dưới trang chủ theo [web mẫu](https://dayora-iota.vercel.app/), hỏi đáp tại [Về chúng tôi](https://dayora-iota.vercel.app/ve-chung-toi) đúng nội dung/hiệu ứng mẫu, cập nhật tài liệu trong quá trình làm và gom các chỉnh sửa của phiên này để commit/push/tạo một PR. Không có chỉ đạo merge, deploy hoặc ghi dữ liệu thật.

Biên bản này tổng hợp phiên ưu đãi/storefront. Bổ sung mới nhất về header/menu, bìa và nút dùng chung nằm tại [tinh chỉnh điều hướng](NAVIGATION-REFINEMENT.md). [Kit demo/story](HOME-DEMO-REFINEMENT.md) được giữ, tiếp tục trong PR #1015. [Ưu đãi](PROMOTION-DETAIL.md), [ba chương trình/catalog](PROMOTION-CATALOG-REFINEMENT.md) và [banner/About/hover](STOREFRONT-EXPERIENCE.md) giữ kết quả các lượt trước. Các ghi chú chờ push hoặc công cụ preview ngoài repo trong biên bản cũ là lịch sử, công cụ chạy lại hiện nằm trong scripts/preview-storefront.cjs.

| Phần được gom | Nội dung |
| --- | --- |
| Chi tiết ưu đãi | GET promotions/:id, description/terms/voucherId, nội dung công khai từ quản trị, điều kiện mã, copy mã và đích mua sắm |
| Dữ liệu ưu đãi | Ba chương trình, hai chương trình mới dùng PICNIC50K/GN và DAYORA10/BL. Chia sẻ hạn mức DAYORA10, không tạo giới hạn giảm theo SKU mà hệ thống không có |
| Giá giảm | Đề xuất tám SKU/sáu Product, giữ giá gốc. Seed chỉ tạo dữ liệu mới, script mặc định dry-run giữ giá quản trị |
| Catalog | Thẻ không khung trắng, ảnh bo góc, giá gạch, nút rộng, hover/pressed/pending/success theo response. Select nhóm phản ánh đúng URL khi dữ liệu tải xong |
| Banner | Kiểu chữ và nhấn vàng theo ảnh PM, số liệu từ API, ví dụ nhu cầu bốn người. Video intro và bỏ qua được giữ |
| Phần dưới trang chủ | Dải nhóm có ảnh chạy ngang và dừng hover/focus, câu chuyện bốn bước theo cuộn, nút chuyển bước và fallback cuộn ngang |
| Minh họa tạo bộ | Bố cục câu mẫu/lộ trình, gõ chữ và hiện các bước, ảnh sản phẩm, tổng mẫu, chọn lại câu để phát lại. Ba ví dụ món thiết yếu, tổng tiền tính từ số lượng × đơn giá, không có thẻ tùy chọn rỗng. Giá minh họa ghi rõ, mở Tạo bộ tính lại theo dữ liệu thật, xem HOME-DEMO-REFINEMENT.md |
| Sản phẩm/chuyến đi | Lọc nhóm, giá gạch và liên kết catalog giữ dữ liệu thật. Giữ Bán chạy. Ba thẻ chuyến đi trên nền tối, hover ảnh và thẻ, link scenario |
| Cuối trang | Ba ưu đãi giữ liên kết chi tiết. Phí giao giữ chính sách đang có. CTA, footer sáng theo mẫu, các link riêng tư/xóa dữ liệu giữ nguyên. Nút về đầu trang có vòng tiến độ |
| Về chúng tôi | Bố cục theo mẫu, tám thành viên. Đúng bốn FAQ của mẫu, nút aria-expanded/aria-controls, vùng trả lời và animation height/opacity, dấu cộng xoay và phản hồi hover |

Giữ giá, tổng tiền, stock, auth/role, cart API client, checkout, SePay và Kit Engine. Không sửa test nghiệm thu cũ, TEST-CASES.md, log Ngọc, package/lockfile, CI hoặc cấu hình deploy. Các test mới .preview.ts chạy theo cấu hình riêng, không kéo preview vào bộ QA mặc định.

## Chạy localhost độc lập từ repo

Từ gốc repo, cài dependencies theo README, tạo Prisma Client và build API. Chạy node scripts/preview-storefront.cjs. Công cụ chỉ bind 127.0.0.1:4181, envDir=false, không tải .env, không nối DB hoặc dịch vụ thanh toán. Có React và các service catalog/promotions thật trên Prisma fixture bộ nhớ, phiên admin mẫu và cart bộ nhớ để thử nhãn thêm giỏ. Không phải tài khoản admin hoặc backend giao dịch production. Dừng rồi mở lại sẽ mất dữ liệu thử.

Đường dẫn: [trang chủ](http://127.0.0.1:4181/), [sản phẩm](http://127.0.0.1:4181/san-pham), [Về chúng tôi](http://127.0.0.1:4181/ve-chung-toi), [quản trị ưu đãi mẫu](http://127.0.0.1:4181/admin?muc=khuyen-mai).

Chạy UI bản local bằng npm run test:ui -w web -- --config playwright.storefront-preview.config.ts và npm run test:ui -w web -- --config playwright.promotion-preview.config.ts sau khi preview đã mở. Các ca xác nhận health in-memory trước khi tương tác. UI ưu đãi dùng playwright.promotions.config.ts và stub theo từng page. Hồi quy giữ nguyên catalog-completion.spec.ts.

## Kiểm tra bản gom đầu tiên tại 6fd42fb

| Kiểm tra | Kết quả |
| --- | --- |
| Backend | 578/578, 62 tệp |
| Frontend unit | 20/20 |
| UI trang chủ/About/hover | 26/26 |
| UI chi tiết ưu đãi | 20/20 |
| UI local ba ưu đãi/catalog | 6/6 |
| Hồi quy catalog/cart/admin cũ | 36/36 |
| Lint/build | Hai ứng dụng đạt |
| Schema và type check seed/scripts | Đạt, chưa áp DB |
| API contract strict | 0 lỗi, 0 ghi chú |
| Rà trình duyệt | 320/390/768/1366/1918 px, không lỗi trang, không lỗi tài nguyên, không tràn ngang |

Tổng UI là 88 ca, không bỏ qua hoặc đánh lại QA đã nghiệm thu. Kiểm tra đặc biệt gồm pause marquee, keyboard focus, lọc nhóm, giá gạch, cảnh báo bộ mẫu, scroll/chuyển bước, mobile swipe, bốn FAQ mở độc lập bằng bàn phím, footer riêng tư, back-to-top, pending/error/success và Guest về login. Giảm chuyển động bỏ typing/tween/dịch chuyển, thao tác chạm và nội dung vẫn dùng được. Trong bộ backend, log lỗi giả lập của ca security/webhook là dữ liệu thử có chủ đích, toàn bộ test đạt.

Minh chứng gắn source hashes tại thời điểm trước commit. Khi đưa lên PR đối chiếu các hashes với commit và diff tệp QA so với origin/main. Không gán các kết quả mock/local thành kiểm chứng PostgreSQL hoặc thanh toán triển khai.

## Áp dụng lên môi trường thật sau khi PR được xử lý

1. Áp migration 20261216003000_promotion_details trên đúng DB trước API mới. Thay đổi chỉ thêm cột nullable và FK SetNull tới Voucher.
2. Triển khai API/frontend theo quy trình hiện có. Không tự seed lại để sửa dữ liệu quản trị đã có.
3. Điền nội dung/voucher cho chương trình cũ qua quản trị. Chạy create-additional-promotions.mts mặc định dry-run để xem hai chương trình còn thiếu, chỉ --apply khi PM chỉ đạo đúng môi trường. Script giữ chương trình theo ID/tiêu đề đã có, bỏ qua voucher/nhóm không khả dụng.
4. Xem kế hoạch apply-picnic-sale-prices.mts mặc định dry-run. Chỉ --apply khi PM chỉ đạo áp giá trên đúng DB. Giá gốc khác dự kiến hoặc salePrice đã có được giữ nguyên.

Lượt này chỉ được phép commit/push/tạo PR. Không merge, deploy, chạy migration, seed hoặc hai script ghi DB thật. PR Kit AI #1013 và tài liệu README #1014 là các PR riêng đã có trước, không tự merge/đóng hoặc thay nội dung chúng.

## Ảnh và nguồn

- [Danh mục](evidence/home-lower-20261216/categories-1366.png), [minh họa tạo bộ](evidence/home-lower-20261216/kit-1366.png), [sản phẩm](evidence/home-lower-20261216/products-1366.png), [ba chuyến đi](evidence/home-lower-20261216/trips-1366.png).
- [Ưu đãi mobile](evidence/home-lower-20261216/offers-390.png), [cuối trang](evidence/home-lower-20261216/cta-1366.png), [footer](evidence/home-lower-20261216/footer-1366.png), [FAQ desktop](evidence/home-lower-20261216/faq-1366.png), [FAQ mobile](evidence/home-lower-20261216/faq-390.png).
- [Browser checks](evidence/home-lower-20261216/browser-checks.json), [kết quả UI](evidence/home-lower-20261216/storefront-experience-results.json), [verification và hashes](evidence/home-lower-20261216/verification.json).

Nguồn thiết kế là web mẫu và ảnh PM. Ảnh/logo lấy tài nguyên sẵn trong repo. Minh chứng do Codex chụp và đọc localhost bằng Playwright, có banner phân biệt dữ liệu mẫu. Source: [HomeSections](../../apps/web/src/components/home/HomeSections.tsx), [HomeStory](../../apps/web/src/components/home/HomeStory.tsx), [KitPreview](../../apps/web/src/components/home/KitPreview.tsx), [FAQ](../../apps/web/src/components/home/AboutFaqItem.tsx), [preview portable](../../scripts/preview-storefront.cjs).


## Bổ sung sau PR #1015 — 16/12/2026

Đã tinh chỉnh Kit demo và story theo hai ảnh PM. Frontend unit 24/24, UI storefront 26/26, lint/build đạt. Năm độ rộng không lỗi trang/tài nguyên/tràn ngang. Các kết quả backend/ưu đãi/hồi quy phía trên thuộc bản gom đầu tiên. [Phạm vi, ảnh và kiểm tra mới nhất](HOME-DEMO-REFINEMENT.md). PM yêu cầu push tiếp cùng nhánh, không tạo PR mới.


## Bổ sung điều hướng cùng nhánh — 16/12/2026

Header/menu theo ảnh PM, bìa riêng trang chủ dưới header trong suốt, back-to-top dùng chung và tiêu đề tab dùng dấu -. Lint/build, 24 unit và 100 UI đạt, rà 70 lượt route/viewport không lỗi tràn/tài nguyên. Backend và tệp QA giữ nguyên. [Phạm vi, ảnh và kết quả mới nhất](NAVIGATION-REFINEMENT.md).

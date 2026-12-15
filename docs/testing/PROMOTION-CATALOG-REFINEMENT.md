# Ba chương trình ưu đãi và giao diện catalog — 16/12/2026

## Yêu cầu và phạm vi

Liêm yêu cầu thêm hai chương trình nối đúng voucher/sản phẩm, chỉnh trang sản phẩm theo [web mẫu](https://dayora-iota.vercel.app/san-pham) và căn giữa mã voucher. Giữ phần QA và các chức năng khác. Xem localhost trước push. Đây là bản nối tiếp [trang chi tiết ưu đãi](PROMOTION-DETAIL.md), thay thế mô tả một chương trình và hai ca localhost ở biên bản trước bằng ba chương trình/sáu ca hiện tại.

## Dữ liệu chương trình

| Chương trình | Voucher liên kết | Đích mua sắm |
| --- | --- | --- |
| Ưu đãi mùa picnic | DAYORA10 | Danh mục sản phẩm |
| Giữ mát cho ngày đi chơi | PICNIC50K | /san-pham?category=GN, túi giữ nhiệt |
| Uống mát, mang gọn | DAYORA10 | /san-pham?category=BL, bình nước và ly |

Nguồn đề xuất là [picnic-promotions.ts](../../apps/api/prisma/picnic-promotions.ts). Nội dung được lưu trong Promotion, chọn Voucher qua voucherId và sửa bằng quản trị, không hardcode vào trang React. Bộ lọc nhóm hàng dùng mã Category thực và được kiểm tra với CatalogService trong preview. Không tạo voucher giả hoặc một công thức giảm giá mới. PICNIC50K hiện giảm 50.000 đ cho đơn từ 500.000 đ, DAYORA10 hiện giảm 10% cho đơn từ 300.000 đ và tối đa 50.000 đ trong dữ liệu mẫu.

Nhóm hàng là gợi ý mua sắm, không phải phạm vi giảm giá riêng theo SKU. Voucher hiện kiểm tra trên đơn hàng. Hai chương trình dùng DAYORA10 chia sẻ cùng giới hạn tài khoản của voucher, không được hiểu là thêm lượt sử dụng. Điều kiện và kết quả cuối vẫn do giỏ/checkout kiểm tra. Chương trình hết hạn hoặc tắt không được công khai.

## Giao diện

Trang catalog có tiêu đề gọn bên cạnh bộ lọc, nền kem, ảnh vuông bo góc và thẻ không có khung trắng. Có tên nhóm, tên sản phẩm, giá bán/giá gốc cùng cụm, huy hiệu giảm giá trên ảnh và nút thêm giỏ rộng. Mức giảm vẫn tính từ salePrice/price của cùng SKU, giữ tám SKU/sáu Product có giá giảm đã đề xuất ở biên bản trước. Không tăng giá gốc hoặc sửa thuật toán chọn SKU có giá thấp nhất.

ProductCard có appearance=catalog chỉ được chọn bởi CatalogPage. Trang chủ, gợi ý giỏ và sản phẩm liên quan giữ kiểu mặc định. Giữ xử lý chặn nhấn lặp, đăng nhập trước thêm giỏ, tồn khả dụng, phản hồi thêm giỏ và chuyển tới trang chi tiết khi nhiều biến thể. Liên kết chi tiết giữ các tham số lọc. Bổ sung key cho select nhóm để giá trị URL được chọn đúng sau khi danh sách category tải xong, không đặt lại các trường khác.

Ô mã voucher có chiều cao 64 px, padding trên/dưới bằng nhau và chữ căn giữa. Vẫn là input chỉ đọc, chọn mã được bằng bàn phím và giữ tính năng sao chép/fallback.

## Cách áp dữ liệu sau duyệt

Lượt này chưa ghi DB hoặc deploy. Seed chỉ tạo hai Promotion theo ID ổn định với update rỗng, giữ nội dung quản trị đã có. Không chạy seed để cập nhật production. Với dữ liệu hiện có, [script riêng](../../apps/api/scripts/create-additional-promotions.mts) kiểm tra voucher còn khả dụng, nhóm có sản phẩm đang bán và trùng ID/tiêu đề. Mặc định chỉ đọc kế hoạch, không sửa voucher/giá. Từ gốc repo có thể dùng npm exec -w api -- tsx scripts/create-additional-promotions.mts trên DB đã xác nhận. Chỉ thêm --apply sau khi PM duyệt bản local và chỉ đạo áp đúng môi trường. Script giữ chương trình đã có, không ghi đè quản trị, lấy thời gian từ voucher. Migration chi tiết ở biên bản trước phải được áp trước script này.

## Kết quả kiểm tra

| Kiểm tra trong lượt bổ sung | Kết quả |
| --- | --- |
| UI ưu đãi, desktop/mobile | 20/20 |
| Hồi quy catalog, giỏ, quản trị giữ nguyên ca cũ | 36/36 |
| Localhost với service thật và dữ liệu bộ nhớ | 6/6 |
| Unit frontend | 20/20 |
| Lint hai ứng dụng, build web | Đạt |
| Type check seed và script thêm chương trình | Đạt, không kết nối DB |
| API contract strict | 0 lỗi, 0 ghi chú |
| Kiểm tra tràn ngang/căn mã | Đạt ở 320, 390, 1440, 1918 px |

Đã đọc ảnh trực tiếp, đối chiếu Git để giữ QA log/cases/tests cũ, Kit, cart, checkout, pricing, payments và cấu hình deploy. Kết quả 578 backend của lượt triển khai API trước được lưu trong biên bản trước, không coi là chạy lại trong lượt chỉ sửa dữ liệu seed/giao diện này. Ca localhost được đặt ở promotion-preview.preview.ts và chạy riêng bằng playwright.promotion-preview.config.ts, không tự lọt vào bộ QA mặc định cần môi trường khác.

Các vòng đầu phát hiện lỗi select nhóm tải bất đồng bộ, đã sửa. Bộ thử local cũng được sửa tên sản phẩm theo seed, mở bộ lọc trước khi kiểm tra mobile và thêm findFirst cho Prisma fixture của trang chi tiết. Cache Vite của preview được tách riêng để không xung đột khi chạy server kiểm tra khác. Không sửa test QA cũ để làm đạt. Bản local dùng dữ liệu bộ nhớ/phiên admin mẫu. Chưa kiểm tra DB thật hoặc được PM chấp nhận bản mới.

## Localhost và minh chứng

- [Trang sản phẩm mới](http://127.0.0.1:4181/san-pham).
- [Ba ưu đãi ở trang chủ](http://127.0.0.1:4181/#promotions).
- [Túi giữ nhiệt](http://127.0.0.1:4181/uu-dai/b96eeb81-0465-4862-948c-2e7c7aa50a01).
- [Bình nước và ly](http://127.0.0.1:4181/uu-dai/b96eeb81-0465-4862-948c-2e7c7aa50a02).
- [Quản trị chương trình mẫu](http://127.0.0.1:4181/admin?muc=khuyen-mai).
- [Catalog desktop](evidence/promotion-refinement-20261216/catalog-1440.png), [mobile](evidence/promotion-refinement-20261216/catalog-390.png), [mã căn giữa](evidence/promotion-refinement-20261216/voucher-390.png).
- [Ảnh ba ưu đãi](evidence/promotion-refinement-20261216/desktop-1366-three-offers-local-preview.png), [chi tiết PICNIC50K](evidence/promotion-refinement-20261216/desktop-1366-GN-offer-detail.png), [chi tiết DAYORA10](evidence/promotion-refinement-20261216/desktop-1366-BL-offer-detail.png).
- [Kết quả và source hashes](evidence/promotion-refinement-20261216/verification.json), [UI](evidence/promotion-refinement-20261216/ui-results.json), [local](evidence/promotion-refinement-20261216/preview-results.json), [viewport](evidence/promotion-refinement-20261216/viewport-checks.json).

Nguồn ảnh: Codex chụp và đọc giao diện localhost bằng Playwright, dữ liệu mẫu. Nguồn mã: [ProductCard](../../apps/web/src/components/catalog/ProductCard.tsx), [CatalogPage](../../apps/web/src/pages/CatalogPage.tsx), [catalog-page.css](../../apps/web/src/pages/catalog-page.css), [promotion-page.css](../../apps/web/src/pages/promotion-page.css).

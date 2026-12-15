# Chi tiết ưu đãi và dữ liệu giá giảm — 16/12/2026

## Phạm vi PM giao

PM yêu cầu trang chi tiết theo đề xuất, kết nối đúng dữ liệu quản trị, thêm sản phẩm có giá gốc/giá giảm, giữ chức năng khác và phần QA, cập nhật tài liệu và kiểm tra. Bàn giao localhost trước khi push. Nhánh feat/promotion-detail-preview-20261216 từ main 6aef82c. Không thay PR Kit AI #1013 hoặc PR tài liệu #1014.

## Hành vi

- Thẻ Xem ưu đãi tại trang chủ chuyển tới /uu-dai/:id. Trang đọc GET /api/promotions/:id, không chứa nội dung chương trình hardcode trong component.
- Quản trị nhập description/terms và chọn voucherId. Link nội bộ cũ tiếp tục là đích mua sắm ở bước sau trang chi tiết. Có tìm voucher theo mã, giữ lựa chọn khi danh sách thay đổi.
- Public chỉ đọc chương trình bật, đã bắt đầu/chưa hết hạn. Không tồn tại, tắt, tương lai hoặc hết hạn trả 404 với đường về ưu đãi đang có.
- Mức giảm/đơn tối thiểu/tối đa/hạn/lượt mỗi người lấy từ Voucher liên kết qua khóa ngoại. available xét trạng thái, thời gian và tổng lượt, không thay kiểm tra theo tài khoản ở checkout. Không lộ lịch sử sử dụng của khách.
- Nút Sao chép mã không tự áp dụng. Nếu quyền clipboard lỗi, có thông báo và ô mã có thể chọn thủ công. Mã không khả dụng không cho sao chép bằng nút.
- Nội dung render dạng text. Không dùng dangerouslySetInnerHTML. Link ngoài/không hợp lệ không được đưa vào nút mua sắm, dữ liệu cũ không voucher vẫn đọc được.

## Schema và triển khai sau khi PM duyệt

Migration [20261216003000_promotion_details](../../apps/api/prisma/migrations/20261216003000_promotion_details/migration.sql) chỉ thêm ba cột nullable description, terms, voucherId cùng FK SetNull tới Voucher. Các chương trình cũ có null và tiếp tục hoạt động. DTO PATCH không gửi trường mới thì giữ giá trị cũ. Không đổi model Order/Sku hoặc thuật toán giảm giá.

Đã validate schema và dùng prisma migrate diff giữa hai tệp schema, SQL khớp nội dung migration. Chưa chạy migration lên PostgreSQL thật. Sau duyệt, người triển khai xác nhận DB đích, áp dụng migration bằng migrate deploy trước khi chạy API mới, rồi triển khai frontend. Điền nội dung và liên kết voucher cho các chương trình hiện có bằng quản trị. Không chạy seed chỉ để sửa chương trình hiện có.

## Nhiều sản phẩm có giá giảm

Dữ liệu đề xuất nằm tại [picnic-sale-prices.ts](../../apps/api/prisma/picnic-sale-prices.ts). Giá gốc giữ nguyên theo seed, chỉ điền salePrice thấp hơn. Bản preview có 8 SKU thuộc 6 Product:

| SKU | Giá gốc | Giá giảm đề xuất |
| --- | ---: | ---: |
| DAY-TM-001 | 149.000 | 129.000 |
| DAY-TM-002, DAY-TM-005 | 229.000 | 199.000 |
| DAY-BL-001 | 159.000 | 139.000 |
| DAY-BL-002, DAY-BL-005 | 79.000 | 69.000 |
| DAY-HD-001 | 89.000 | 79.000 |
| DAY-GN-001 | 249.000 | 219.000 |

Seed chỉ dùng giá này khi tạo SKU mới. Nhánh update của seed giữ giá/tồn/ảnh đã có. Đối với catalog đang có, thao tác giá là [script vận hành riêng](../../apps/api/scripts/apply-picnic-sale-prices.mts), mặc định chỉ đọc kế hoạch. Sau khi PM duyệt localhost và xác nhận môi trường, có thể xem kế hoạch từ gốc repo bằng:

```bash
npm exec -w api -- tsx scripts/apply-picnic-sale-prices.mts
```

Chỉ thêm --apply khi có chỉ đạo áp dụng đúng DB. Script bỏ qua SKU không bán, không tìm thấy, giá gốc đã khác hoặc đã có giá giảm của quản trị. Cập nhật có điều kiện trong transaction, nếu dữ liệu thay đổi thì hủy đợt thay vì ghi đè. Không tăng giá gốc, không đổi tồn hoặc đơn đã chốt. Lượt này chưa chạy script trên DB thật. Các SKU bị skip phải được xem lại, không coi tám SKU đã áp thành công trên môi trường triển khai.

## Kiểm tra và giới hạn

| Kiểm tra | Kết quả |
| --- | --- |
| Backend, 62 tệp | 578/578 |
| Unit frontend | 20/20 |
| UI ưu đãi, 1366×900 và 390×844 | 20/20 |
| Hồi quy catalog/giỏ/quản trị | 36/36 |
| UI localhost dùng service thực trên dữ liệu bộ nhớ | 2/2 |
| Lint/build cả hai ứng dụng | Đạt |
| API contract strict | 0 lỗi, 0 ghi chú |
| Prisma schema / so sánh SQL migration | Đạt, không kết nối database |
| Kiểu script vận hành | Đạt |

Đã phát hiện và sửa validate voucher ở update. Fixture lỗi mạng ban đầu phục hồi quá sớm trong StrictMode, đã chuyển sang phục hồi có điều khiển. Test form textarea dùng accessible role/name để không lẫn giá trị mặc định trong text label. Script vận hành dùng .mts phù hợp module ESM của dữ liệu Prisma. Không sửa các tệp test QA để làm đạt kết quả.

Test backend dùng Prisma mock. Preview dùng giao diện React, các service catalog/promotion và DTO thật trên dữ liệu riêng trong bộ nhớ. Phiên quản trị của preview là giả lập cục bộ, không phải tài khoản hoặc quyền trên production. Test HTTP riêng kiểm tra JwtAuthGuard/RolesGuard/DTO với danh tính thử. Chưa kiểm tra PostgreSQL thật, chưa áp migration/giá, chưa commit/push/deploy hoặc được PM duyệt phiên bản vừa làm.

## Cách PM xem thử

- [Chi tiết ưu đãi](http://127.0.0.1:4181/uu-dai/0d3797d7-c916-4e43-aead-0667f73ad032).
- [Catalog giá giảm](http://127.0.0.1:4181/san-pham).
- [Quản trị khuyến mãi mẫu](http://127.0.0.1:4181/admin?muc=khuyen-mai), đã mở quyền mẫu riêng, không cần tài khoản thật.

Sửa nội dung/điều kiện hoặc chọn voucher trong quản trị mẫu, lưu rồi mở lại chi tiết để xem. Thay đổi chỉ nằm trong phiên preview và mất khi khởi động lại. Các thao tác đặt hàng/giao dịch thật không mở trong preview. Script khởi động nằm ngoài repo, tmp/promotion-local-preview.cjs trong workspace ChatGPT, không cần đưa vào bản ứng dụng.

## Minh chứng và nguồn

- [Desktop, chi tiết](evidence/promotion-detail-20261216/desktop-1366-promotion-detail-local-preview.png).
- [Mobile, chi tiết](evidence/promotion-detail-20261216/mobile-390-promotion-detail-local-preview.png).
- [Desktop, catalog](evidence/promotion-detail-20261216/desktop-1366-promotion-catalog-local-preview.png).
- [Desktop, quản trị](evidence/promotion-detail-20261216/desktop-1366-promotion-admin-local-preview.png).
- [Kết quả và dấu vết](evidence/promotion-detail-20261216/verification.json), [UI](evidence/promotion-detail-20261216/ui-results.json), [localhost](evidence/promotion-detail-20261216/preview-results.json).

Nguồn ảnh: Codex chụp localhost bằng Playwright, giao diện thật với dữ liệu bộ nhớ, không phải ảnh production hoặc nghiệm thu QA. Nguồn code: [PromotionPage](../../apps/web/src/pages/PromotionPage.tsx), [PromotionsService](../../apps/api/src/promotions/promotions.service.ts), [AdminPromotionsService](../../apps/api/src/promotions/admin-promotions.service.ts), [AdminPage](../../apps/web/src/pages/AdminPage.tsx), [ProductCard giữ nguyên](../../apps/web/src/components/catalog/ProductCard.tsx), [hợp đồng](../API-CONTRACT.md).


## Cập nhật tiếp theo trong phiên 16/12/2026

Bản local đã thêm hai chương trình và đổi catalog/căn mã theo phản hồi PM. Xem [biên bản bổ sung](PROMOTION-CATALOG-REFINEMENT.md) cho ba chương trình, sáu ca localhost và minh chứng mới. Biên bản trên giữ kết quả của lượt triển khai API trước.

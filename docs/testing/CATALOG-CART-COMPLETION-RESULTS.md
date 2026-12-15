# Kết quả local và bàn giao catalog/giỏ — 13/12/2026

## Trạng thái hiện hành — 15/12/2026

**PM Liêm đã tự kiểm tra và chấp nhận. Không cần thêm vòng review hoặc QA kiểm thử lại ba phần bổ sung của đợt này.** Phạm vi và cách ghi nhận theo [K14](../DECISIONS.md#k14-catalog-cart-acceptance-20261215).

Ba phần được chấp nhận gồm nhãn phần trăm giảm giá trên thẻ sản phẩm, gợi ý sản phẩm trong giỏ và quản trị Product/Category. Nguồn xác nhận là PM Liêm trong cuộc trao đổi ngày 15/12/2026. Các kết quả kiểm tra và giới hạn minh chứng bên dưới giữ nguyên nguồn, không chuyển thành kết quả QA mới.

## Lịch sử bàn giao — ghi nhận ngày 13/12/2026

Các trạng thái chờ review/QA trong phần lịch sử dưới đây đã được thay bằng quyết định K14 đối với đúng ba phần bổ sung. Chúng không còn là việc QA phải thực hiện để chấp nhận đợt này.

Trạng thái: **đã triển khai cục bộ và được PM Liêm duyệt demo giao diện; còn chờ review kỹ thuật/nghiệm thu với DB riêng**. PM đã cho phép commit local, sau đó yêu cầu push nhánh và mở PR để review vào main. Không tự merge/deploy, seed hoặc migration lên cơ sở dữ liệu dùng chung. Không sửa Word/Figma/mục lục báo cáo.

## Nguồn và thay đổi

- Repo nhóm: `liemnguyen-work/ecommerce-dayora-project`.
- Nhánh riêng: `feat/catalog-cart-completion`.
- Commit nguồn đã xác minh khi bắt đầu: `7e0bafd3fdeee0bac0f4a032eceb3dfd3deb3e46`. Mã commit bàn giao lấy bằng `git log -1` trên nhánh sau khi tạo commit; không thay mốc nguồn bằng mã chưa tồn tại.
- QA xác nhận chỉ đang sửa local `docs/testing/TEST-CASES.md` trong `dayora-p6-qa-1.5`, nhánh `prj/p6-qa-1.5`. Tệp đó, test nghiệm thu có sẵn và các worktree khác được giữ nguyên. Không hợp nhất thay đổi của QA vào lượt này, không ghi công việc QA của người khác đã xong.

Đã thêm biểu mẫu tạo/sửa Product với trường DTO hiện có; Product chưa có SKU được báo rõ và chọn sẵn để tạo SKU. Giữ ẩn/hiện Product và kiểm tra giá/tồn/SKU cũ. Category có dialog xác nhận và DELETE có điều kiện tại backend, chặn nhóm còn Product (kể cả đã ẩn), trả 404/409 khi không còn tồn tại hoặc phát sinh liên kết.

Giỏ có khối gợi ý tối đa bốn Product active, loại Product đã có, lọc SKU theo tồn khả dụng; ưu tiên category/scenario và fallback ổn định. Một SKU thì thêm nhanh, nhiều SKU thì chuyển chi tiết. Add mua lẻ dùng cờ chống cộng Product đã có; giữ Kit snapshot/version, tải lại giỏ và preview/voucher. Lỗi tải gợi ý không ảnh hưởng checkout/voucher.

ProductCard dùng chung có badge giảm tính từ chính SKU hiển thị giá, làm tròn xuống và xử lý mức dưới 1%, sale=0, null/không hợp lệ. Không thay giá lưu trữ.

## Kiểm tra thực tế

| Lệnh | Môi trường và kết quả quan sát |
|---|---|
| `npm test -w api` | **522/522 PASS**, 55 tệp; 11:35:03 ngày 13/12, UTC+7. Test backend hiện có cùng các ca bổ sung; không phải lượt chạy trên DB Supabase thật. Log PRIVATE_SQL_ERROR/database unavailable do ca cố ý gây lỗi, kết thúc exit 0. |
| `npm test -w api -- catalog-completion cart-recommendations admin-catalog` | **79/79 PASS**, 3 tệp; 11:38:24, sau khi thêm minPrice cho response và làm rõ thông báo nhóm hàng. Nest HTTP thật, guards/validation/service thật; Prisma được mock. |
| `npm test -w web` | **18/18 PASS**, các biên chọn SKU/giảm giá. |
| `npm run test:ui -w web` | **36/36 PASS**, 0 skipped/flaky/unexpected; 11:34:58–11:35:41, Chromium, desktop 1366×900 và mobile 390×844. React/Vite thật, API giả local độc lập theo test. |
| `npm run lint` | Đạt trên API và web. |
| `npm run build` | Đạt trên API và web; Prisma generate chỉ sinh client cục bộ, không migrate DB. |
| `node tools/contract-check.mjs apps/api --strict-routes` | **0 lỗi, 0 ghi chú** sau cập nhật hai route mới trong contract. |

Lượt UI đầu phát hiện tên truy cập của select lẫn nội dung option; đã bổ sung nhãn rõ cho chọn nhóm/Product. Test trang chủ cần thao tác “Bỏ qua giới thiệu” trước khi tìm card; đã bổ sung thao tác đó thay vì thay kỳ vọng. Các lượt lỗi không được coi là PASS; chỉ lượt chạy lại đầy đủ ở trên mới được ghi đạt.

## Ảnh và kết quả lưu kèm

Ảnh dưới đây là **ảnh chụp giao diện đang chạy với dữ liệu/API giả local**, không phải ảnh mô phỏng vẽ lại và không phải chứng cứ deploy QA. Chưa có ảnh trước thay đổi; nguồn trước đối chiếu bằng commit gốc. Ảnh toàn trang có thể giữ header cố định ở vị trí chụp khi trang đang cuộn.

| Nội dung | Desktop 1366 | Mobile 390 |
|---|---|---|
| Tạo SKU/sửa Product | [Ảnh](evidence/catalog-cart-completion/admin-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/admin-mobile-390-local-mock.png) |
| Form giữ dữ liệu khi trùng slug | [Ảnh](evidence/catalog-cart-completion/admin-error-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/admin-error-mobile-390-local-mock.png) |
| Xác nhận xóa nhóm | [Ảnh](evidence/catalog-cart-completion/category-dialog-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/category-dialog-mobile-390-local-mock.png) |
| Gợi ý giỏ + nhãn giảm | [Ảnh](evidence/catalog-cart-completion/cart-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/cart-mobile-390-local-mock.png) |
| Gợi ý lỗi, checkout vẫn dùng được | [Ảnh](evidence/catalog-cart-completion/cart-error-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/cart-error-mobile-390-local-mock.png) |
| Card catalog dùng chung | [Ảnh](evidence/catalog-cart-completion/catalog-card-desktop-1366-local-mock.png) | [Ảnh](evidence/catalog-cart-completion/catalog-card-mobile-390-local-mock.png) |

[Danh mục ảnh + SHA256](evidence/catalog-cart-completion/manifest.json) · [Kết quả Playwright chi tiết](evidence/catalog-cart-completion/playwright-results.json).

## Tệp và điểm đối chiếu của phần bổ sung

| Nhóm | Tệp/hàm quan trọng |
|---|---|
| Product admin | `apps/web/src/components/admin/ProductEditor.tsx` (submit/giữ dữ liệu); `CategoryDeleteButton.tsx` (dialog, focus, remove); `catalog-editor.css`; tích hợp `pages/AdminPage.tsx` |
| Backend admin | `admin-catalog.controller.ts` (DELETE); `admin-catalog.service.ts` (`deleteCategory`, lỗi Product); `admin-catalog.dto.ts` (slug, null/required) |
| Truy vấn gợi ý | `catalog/catalog.service.ts` (`recommendationsForCart`, dùng projection publicSku); `catalog.module.ts` export; `cart/cart-recommendations.controller.ts`; `cart.module.ts` |
| Thêm mua lẻ | `cart/cart.dto.ts`, `cart.controller.ts`, `cart.service.ts` (onlyIfProductAbsent, Serializable/409); `web/src/lib/cart.ts`; `pages/CartPage.tsx` (thêm/refresh) |
| Khối gợi ý UI | `web/src/components/cart/CartRecommendations.tsx`, `cart-recommendations.css` (loading/rỗng/lỗi độc lập) |
| Card giảm giá | `web/src/lib/product-price.ts` (`hasSale`, `cardSku`, `discountLabel`); `components/catalog/ProductCard.tsx`, `product-discount.css` |
| Test mới | `api/src/admin-catalog/catalog-completion.spec.ts`, `api/src/catalog/cart-recommendations.spec.ts`; `web/tests/product-price.spec.ts`, `web/tests/ui/catalog-completion.spec.ts`; `web/vitest.config.ts`, `web/playwright.config.ts` |
| Công cụ | `apps/web/package.json`, `package-lock.json` (Playwright dev), `.gitignore` (runtime browser output) |
| Tài liệu | `REQUIREMENTS.md` (FR03/FR09/FR14), `docs/DECISIONS.md` (D14 mới + giữ lịch sử cũ), `docs/API-CONTRACT.md`, `docs/PROGRESS.md`, hai tệp bổ sung kiểm thử này và minh chứng, nối thêm `docs/ai-logs/liem.md` |

## Giới hạn minh chứng và kế hoạch tại mốc bàn giao 13/12/2026

- Chưa kết nối DB PostgreSQL riêng và chưa dùng tài khoản/dữ liệu QA dùng chung. Các lỗi FK/serialization đã kiểm bằng mock nhánh lỗi, **chưa chứng minh cuộc đua thực trên PostgreSQL**. Máy không có lệnh docker/psql trong PATH tại lần kiểm tra; chưa có cấu hình DB thử riêng được bàn giao. Không tự dùng DATABASE_URL của môi trường thật để lấp phần này.
- UI test kiểm thao tác và số hiển thị từ stub; chưa nghiệm thu pricing/voucher/ShippingRate hoặc dữ liệu deployed bằng DB thật. Tại mốc bàn giao 13/12 đã đề xuất [kế hoạch đối chiếu môi trường riêng](CATALOG-CART-COMPLETION.md#qa-cần-kiểm-tra-tiếp-trên-môi-trường-riêng). Theo K14, kế hoạch này được giữ làm tham khảo và không còn là yêu cầu QA phải chạy tiếp cho đợt bổ sung đã được PM chấp nhận.
- Cơ chế gợi ý tải các ứng viên active rồi lọc/xếp; cần tối ưu DB khi catalog lớn. Không thêm AI hoặc dịch vụ gợi ý mới.
- Không có migration/biến môi trường runtime mới; API và web cần được review/phát hành cùng nhau vì web dùng route gợi ý mới và cờ add mới. PM đã duyệt demo, yêu cầu commit rồi push nhánh/mở PR; CI và review tiếp tục trên GitHub. Chưa có yêu cầu tự merge hoặc triển khai production.
- Reviewer và Ngọc chưa duyệt các ca mới; chưa đổi trạng thái issue, không ghi QA hoàn tất. Giữ các kết quả cũ của `TEST-CASES.md` khi tích hợp.

Sau nghiệm thu, cập nhật nội dung báo cáo tại **3.2.1** (badge giảm giá), **3.2.4** (gợi ý giỏ), **3.4.1** (quản trị Product/Category) và **Chương 4** (ca/kết quả). Chưa sửa các mục đó trong Word ở lượt này.

## Cập nhật trước PR sau khi tích hợp main

Commit feat gốc b4a957d58508b83a9798772c8c09fb3539f93958 được giữ nguyên. Tích hợp main 9acdc5bac8de1daae8214b56ba8d32c770d8362e bằng merge, không conflict; main chỉ thêm bản sửa và test Kit AI cùng log của người thực hiện. Không sửa lại bản sửa đó. Kiểm lại sau tích hợp: backend **525/525 PASS**, 56 tệp; web unit **18/18 PASS**; lint/build đạt; strict contract **0 lỗi, 0 ghi chú**. Phần apps/web không đổi so với commit feat đã đạt 36/36 UI; dùng lại ảnh và kết quả UI gốc, không coi đó là lượt UI mới. Test nghiệm thu hiện có và TEST-CASES.md giữ đúng main. [Kết quả kiểm trước PR](evidence/catalog-cart-completion/pr-validation.json). PM yêu cầu push/mở PR; reviewer/QA và CI GitHub chưa được ghi đạt trước khi có kết quả.

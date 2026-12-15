# Giao diện và tương tác cửa hàng — 16/12/2026

## Phạm vi PM yêu cầu

Liêm yêu cầu hiệu ứng hover/nhấn thêm giỏ trên catalog giống [web mẫu](https://dayora-iota.vercel.app/san-pham), bố cục [Về chúng tôi](https://dayora-iota.vercel.app/ve-chung-toi) theo mẫu và banner trang chủ theo hai ảnh PM cung cấp. Các nút cần phản hồi nổi bật. Tiếp tục bản local [ưu đãi/catalog](PROMOTION-CATALOG-REFINEMENT.md), chưa commit/push/deploy hoặc thay dữ liệu thật.

## Nội dung đã thay đổi

| Thành phần | Hành vi |
| --- | --- |
| Banner trang chủ | Chữ gọn hai dòng, nhấn vàng cuộc vui, mô tả mới, CTA tạo bộ và link sản phẩm, số liệu lấy API và ví dụ bộ bốn người |
| Số liệu | Tổng sản phẩm từ products?limit=1, số nhóm từ categories, lỗi tải hiển thị dấu gạch thay vì bịa số. Khoảng 1–8 khớp giới hạn nhập của Kit Builder |
| Ví dụ bộ | Mô tả nhu cầu bốn người, không phải báo giá hoặc bộ đã tạo. Nút tùy chỉnh mở tao-bo với scenario=PICNIC và people=4 |
| Video intro | Giữ phát video, bỏ qua, kết thúc, poster và chế độ giảm chuyển động |
| Về chúng tôi | Chữ/logo hai cột, ảnh/câu chuyện, ba cam kết, tám thành viên và FAQ hai cột. Giữ dữ liệu thành viên và hai FAQ cũ, thêm giải thích phí giao/mã từ hành vi hiện có |
| Thẻ sản phẩm | Hover phóng ảnh nhẹ, tên đổi màu, nút xanh chuyển đỏ và có bóng, nhấn co nhẹ. Phản hồi đang thêm/thành công dựa trên kết quả addToCart có sẵn |
| Thêm giỏ | Chưa nhận thành công thì không hiện dấu xác nhận. Lỗi giữ thông báo và cho thử lại. Nhiều biến thể vẫn mở chi tiết, khách chưa đăng nhập vẫn chuyển về login với món chờ |
| Nút công khai | CTA trang chủ, catalog, Về chúng tôi, ưu đãi và header có hover/focus/pressed rõ. Không chọn nút admin hoặc checkout bằng CSS |

Không thêm thư viện. Không thay backend, schema, công thức giá, voucher, stock, cart API client, checkout, SePay hoặc thuật toán Kit trong lượt này. Chỉ thêm lớp CSS cho SiteHeader, không đổi menu/auth/cart logic. Quyền giảm chuyển động tắt phần dịch chuyển/animation, vẫn giữ màu và focus. Hover dịch chuyển chỉ áp cho con trỏ chính xác, điện thoại dùng phản hồi chạm. FAQ có vùng chạm tối thiểu 44 px.

## Tự kiểm

| Kiểm tra | Kết quả |
| --- | --- |
| Bộ UI mới, desktop và mobile | 14/14 |
| Hồi quy catalog/cart/admin nguyên ca cũ | 36/36 |
| UI ưu đãi | 20/20 |
| Local ba ưu đãi và biến thể | 6/6 |
| Lint và build web | Đạt |
| Ba trang tại 320/390/768/1440/1918 px | 15 tổ hợp không tràn ngang |
| Chạm thêm giỏ và mở FAQ trên context điện thoại | Đạt |

Bộ mới kiểm tra dữ liệu hero thực từ API mẫu, lỗi tải số liệu, intro bỏ qua, tám thành viên, mở/đóng FAQ bằng Enter, hover/pressed, trạng thái pending, thành công sau response và lỗi 409 không hiện thành công, cùng luồng Guest về login. Test add phản hồi được cô lập bằng route stub theo từng page, không ghi đơn hoặc cart trên DB. Các ca .preview.ts chạy riêng qua playwright.storefront-preview.config.ts, không nhập vào bộ QA mặc định.

Đã xem ảnh desktop/mobile và đối chiếu web mẫu trực tiếp. Nền banner mobile được làm tối hơn sau khi xem ảnh để tăng độ rõ chữ. Git xác nhận các tệp nghiệp vụ và QA cũ không đổi. Các kết quả backend/đơn hàng trước đó không phải được chạy lại trong lượt sửa giao diện này, không gán tự kiểm thành nghiệm thu QA.

## Localhost

- [Trang chủ](http://127.0.0.1:4181/).
- [Sản phẩm](http://127.0.0.1:4181/san-pham).
- [Về chúng tôi](http://127.0.0.1:4181/ve-chung-toi).

Localhost dùng service catalog/promotion thực với dữ liệu bộ nhớ và phiên quản trị mẫu. Có cart bộ nhớ riêng để PM thử phản hồi thêm giỏ, mất khi restart, không phải backend/DB thật và không mở checkout/thanh toán. Dữ liệu website thật chưa thay đổi. Kết quả chỉnh trang chủ/About giữ header/footer dùng chung của DAYORA hiện tại.

## Minh chứng và nguồn

- [Banner desktop](evidence/storefront-experience-20261216/home-1440.png), [mobile](evidence/storefront-experience-20261216/home-390.png).
- [Về chúng tôi](evidence/storefront-experience-20261216/about-1440.png), [mobile](evidence/storefront-experience-20261216/about-390.png).
- [Nút đang nhấn](evidence/storefront-experience-20261216/desktop-1366-catalog-button-pressed.png), [thêm thành công](evidence/storefront-experience-20261216/desktop-1366-catalog-add-feedback.png).
- [Kết quả UI](evidence/storefront-experience-20261216/ui-results.json), [viewport/chạm](evidence/storefront-experience-20261216/viewport-checks.json), [verification/hashes](evidence/storefront-experience-20261216/verification.json).

Nguồn ảnh: Codex chụp và xem localhost bằng Playwright với dữ liệu mẫu. Nguồn thiết kế tham khảo là web mẫu và ảnh PM gửi, tài nguyên ảnh/logo dùng tệp sẵn có trong repo. Mã: [HomePage](../../apps/web/src/pages/HomePage.tsx), [HeroOverview](../../apps/web/src/components/home/HeroOverview.tsx), [AboutPage](../../apps/web/src/pages/AboutPage.tsx), [ProductCard](../../apps/web/src/components/catalog/ProductCard.tsx), [CSS tương tác công khai](../../apps/web/src/storefront-interactions.css).

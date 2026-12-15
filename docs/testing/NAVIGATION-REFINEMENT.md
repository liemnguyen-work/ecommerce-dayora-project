# Điều hướng dùng chung và ảnh bìa trang chủ

## Phạm vi theo PM

Liêm yêu cầu nút về đầu trang như trang chủ xuất hiện trên các trang, thanh điều hướng/menu giống web mẫu và sáu ảnh gửi, ảnh bìa nằm trọn dưới thanh trong suốt riêng trang chủ, tiêu đề tab dùng dấu - thay dấu gạch dài. PM chỉ đạo tiếp tục push nhánh feat/promotion-detail-preview-20261216 của [PR #1015](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1015), không tạo nhánh mới.

## Thay đổi

| Thành phần | Hành vi sau điều chỉnh |
| --- | --- |
| Header | Logo riêng, navigation có trạng thái chọn, tài khoản, giỏ dạng tròn có số món, CTA Tạo bộ ngay và nút menu trên cả desktop/mobile |
| Riêng trang chủ | Header fixed trong suốt ở đầu trang, chữ trắng trên bìa. Cuộn quá 16 px đổi nền sáng/chữ xanh. Bìa bắt đầu tại y=0, phủ chiều cao màn hình, chừa vị trí nội dung dưới header |
| Trang khác | Header sticky nền sáng, nằm trong luồng bố cục, không phủ bìa như trang chủ |
| Menu | Panel phải bo góc, backdrop, logo/nút đóng, link chữ lớn và mũi tên đỏ. Có Ba chuyến đi, giỏ, tài khoản, About và phần cuối. Panel tự cuộn, animation mở/đóng, hover/focus |
| Quyền và điều hướng | Quản trị chỉ hiện cho ADMIN. Guest đi tới đăng nhập từ mục Tài khoản, khách đã đăng nhập đi tới hồ sơ. Giữ số món/cập nhật cart:changed. Ba chuyến đi dẫn /#trips-title đúng ID đang có |
| Khả năng thao tác | Native dialog, focus vào nút đóng khi mở, Tab/Shift+Tab giữ trong menu, Esc/backdrop/nút đóng đều dùng được. Đóng trả focus về nút mở. Khóa cuộn root, không xóa khóa body của intro |
| Nút về đầu trang | Một instance ở App cho các route, bỏ instance riêng Home/About. Hiện sau 240 px cuộn, vòng tiến độ cập nhật theo chiều cao trang, hover nâng/shadow, có bàn phím và reduced-motion |
| Tiêu đề tab | Toàn bộ pageTitles/fallback và index.html dùng dấu - thay em dash. Không thay nội dung nghiệp vụ hoặc các dấu phân khoảng số trên giao diện |
| Responsive | Header biến thể 96/84/72 px, menu mở rộng trên tablet/mobile. Các khối story dùng biến chiều cao header. CatalogLayout cho chuỗi dài xuống dòng để email chính sách không kéo ngang màn hình 320 px |

Ảnh bìa desktop giữ video mở đầu, poster, chữ/CTA, số liệu API và ví dụ bốn người. Trên điện thoại, nội dung được phép cao hơn một màn hình để không ép/cắt chữ. Nút/menu chung không thay auth, cart, checkout, order, SePay hoặc quyền API.

## Kiểm tra

| Nhóm | Kết quả |
| --- | --- |
| Frontend lint/build | Đạt |
| Frontend unit | 24/24 |
| Storefront và điều hướng | 38/38, gồm 12 ca menu/header/back-to-top mới trên hai viewport |
| Hồi quy catalog/cart/admin cũ | 36/36, giữ nguyên tệp test |
| Chi tiết ưu đãi | 20/20 |
| Ba ưu đãi/catalog trên local | 6/6 |
| Tổng UI cuối | 100/100 |
| Rà trình duyệt | 14 route/view tại 320/390/768/1366/1918 px, không page error, lỗi ảnh/JS/CSS hoặc tràn ngang |

Lượt đầu phát hiện focus nút đóng chưa đúng và About còn instance back-to-top riêng. Đã sửa, chạy lại ca lỗi và toàn bộ 38 ca đạt. Rà 320 px phát hiện email dài ở trang chính sách, đã sửa wrap và chạy lại năm độ rộng. Bài kiểm tra mới ban đầu có lỗi escape regex, đã sửa trước lần chạy hợp lệ. Không bỏ qua hay đổi kỳ vọng để che các lỗi giao diện này.

Đã xem ảnh desktop 1918 và mobile 390. Các bài kiểm tra dùng mock/in-memory và API fixture riêng. Không xác nhận kết quả QA hoặc giao dịch DB/production từ kết quả này. Backend không đổi trong lượt này và không chạy lại bộ service test cục bộ. Không áp migration, dữ liệu ưu đãi hoặc giá thật, không merge/deploy production.

## Minh chứng và nguồn

- [Bìa desktop](evidence/navigation-refinement-20261216/home-cover-1918.png), [bìa mobile](evidence/navigation-refinement-20261216/home-cover-390.png).
- [Menu desktop](evidence/navigation-refinement-20261216/menu-top-1918.png), [cuối menu](evidence/navigation-refinement-20261216/menu-bottom-1918.png), [menu mobile](evidence/navigation-refinement-20261216/menu-top-390.png).
- [Header khi cuộn](evidence/navigation-refinement-20261216/header-scrolled-1918.png), [nút về đầu trang trên About](evidence/navigation-refinement-20261216/back-top-about-390.png).
- [Browser checks](evidence/navigation-refinement-20261216/browser-checks.json), [verification/hashes](evidence/navigation-refinement-20261216/verification.json), các JSON kết quả UI cùng thư mục.

Nguồn thiết kế: sáu ảnh PM gửi và [web mẫu DAYORA](https://dayora-iota.vercel.app/), đã mở trực tiếp bằng trình duyệt để xem header/menu. Ảnh/logo dùng tài nguyên sẵn trong repo. Minh chứng do Codex chụp localhost, banner dưới cùng phân biệt bản dùng dữ liệu mẫu. Các đoạn dữ liệu không đủ/403 khi xem route bằng Guest trên preview không phải kết luận lỗi nghiệp vụ production.

Mã nguồn: [SiteHeader](../../apps/web/src/components/SiteHeader.tsx), [CSS header/menu](../../apps/web/src/components/SiteHeader.css), [BackToTop](../../apps/web/src/components/BackToTop.tsx), [App](../../apps/web/src/App.tsx), [CSS bìa](../../apps/web/src/pages/home-hero.css), [kiểm tra mới](../../apps/web/tests/ui/navigation-preview.preview.ts).

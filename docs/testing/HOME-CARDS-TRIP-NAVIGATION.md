# Thẻ sản phẩm trang chủ và điều hướng Ba chuyến đi

## Phạm vi theo yêu cầu PM

Liêm yêu cầu giữ trọn logo trong ảnh của hai khối Tự chọn từng món/Bán chạy, làm rõ tên và giá tương tự catalog, đồng thời sửa hiện tượng menu Ba chuyến đi tới vị trí đích rồi nhảy ngược. Nhánh làm việc: fix/home-cards-trip-navigation, xuất phát từ origin/main 7260f61.

## Hiện trạng và điều chỉnh

- Khung ảnh trang chủ trước đây có tỷ lệ 4/5 trong khi ảnh sản phẩm vuông, object-fit:cover làm cắt hai mép. Đổi về khung vuông/object-fit:contain. Hover nâng khung và tăng bóng, không phóng ảnh gây cắt logo.
- Hai khối dùng cùng ProductCard hiện có: nhóm hàng hiện rõ, tên đậm hai dòng, giá hiện hành nổi bật, giá gốc gạch ngang khi có giảm. Footer dùng grid để giá/mũi tên và nút thêm thẳng hàng. Nút thêm dùng luồng kiểm tra phiên, SKU và tồn hiện có. Không thay công thức giá.
- Menu cũ chuyển route trước khi dialog đóng, có thể bị native focus kéo về nút mở menu. Điều hướng sau sự kiện đóng dialog và trả focus, đồng thời trả khóa cuộn trước khi tìm anchor.
- Anchor đợi danh mục/sản phẩm phía trên và font sẵn sàng trước khi cuộn. Theo dõi navigation key khi có hash để bấm lại cùng mục vẫn tới đích. Mở trang chủ có hash sẽ bỏ qua video giới thiệu đang khóa cuộn.
- Các tệp nguồn sửa: App.tsx, SiteHeader.tsx, home/HomeSections.tsx, home/home-sections.css và pages/HomePage.tsx thuộc apps/web/src.

## Kiểm tra đã thực hiện

| Nhóm kiểm tra | Kết quả |
|---|---|
| Ca mới cho thẻ/menu trên desktop 1366 và mobile 390 | 10/10 qua |
| Hồi quy catalog-completion và customer-activity | 46/46 qua |
| Unit frontend | 35/35 qua |
| ESLint frontend | Qua |
| Build frontend TypeScript/Vite | Qua |
| API localhost và website | Health ok, frontend 5173 hoạt động |
| Dữ liệu local thật, hai kích thước | Mở được sản phẩm/Bán chạy và điều hướng từ catalog tới Ba chuyến đi |

Ca mới bao gồm: ảnh vuông/contain và giá giảm trên cả hai khối, hover không cắt ảnh, thêm giỏ một lần, API trả chậm, bấm lại cùng anchor, quay lại/tiến trong lịch sử, video đang phát, mở trực tiếp hash, Escape, bàn phím và giảm chuyển động. Kiểm tra dao động vị trí đích trong 35 khung hình dưới 3px, vị trí đích cách đỉnh viewport 96px.

Các ca Playwright tự động dùng API giả lập cô lập, không tạo đơn/giỏ trên DB thật. Lượt chụp local thật chỉ đọc danh mục/sản phẩm/ưu đãi và điều hướng bằng phiên Guest. Không gán kết quả này cho QA trước đó.

## Xem thử

- http://localhost:5173/#products - Tự chọn từng món, kéo xuống xem Bán chạy.
- http://localhost:5173/san-pham - mở menu, chọn Ba chuyến đi và thử chọn lại.
- http://localhost:5173/#trips-title - mở trực tiếp phần ba chuyến đi.

Minh chứng nằm trong [evidence/home-cards-trip-navigation](evidence/home-cards-trip-navigation). Ảnh products/bestsellers chỉ chụp thành phần sản phẩm, tạm ẩn header cố định và nút về đầu trang để không che nội dung. Ảnh trips-anchor chụp viewport đầy đủ, giữ header và nút điều hướng thật.

PM Liêm đã duyệt bản localhost và cho phép commit, push, tạo PR trên nhánh `fix/home-cards-trip-navigation`. Phạm vi chỉ gồm thẻ sản phẩm trang chủ, điều hướng Ba chuyến đi và các kiểm tra/tài liệu liên quan. Việc tạo PR không đồng nghĩa đã merge hoặc triển khai production. Trạng thái publication trong verification.json là ảnh chụp tại thời điểm kiểm tra trước khi PM duyệt, được giữ nguyên để bảo toàn minh chứng.

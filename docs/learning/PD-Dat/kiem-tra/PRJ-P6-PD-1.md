# Ôn bảo vệ PRJ-P6-PD-1 — DAYORA

## 1. Task này làm gì?

PRJ-P6-PD-1 gồm bốn phần triển khai và một phần tự đánh giá:

| Bước | Công việc | Minh chứng |
|---|---|---|
| 1.1 | Tách CSS theo nhóm giao diện để dễ bảo trì | PR #802 |
| 1.2 | Sửa tương phản chữ ở ba thành phần trên trang giỏ | PR #804 |
| 1.3 | Kiểm tra bố cục trang đơn hàng và admin ở 390 × 844 | PR #806 |
| 1.4 | Thống nhất nguồn Design System và bổ sung quy ước bàn phím | PR #807 |
| 1.5 | Tự giải thích mục đích, cách sửa và cách kiểm chứng của bốn bước trên | Issue #756 |

## 2. Năm câu kiểm tra kiến thức

### Câu 1. Vì sao tách `catalog.css`? Bỏ bước này thì test hoặc chức năng nào hỏng?

**Trả lời ngắn**

Tách CSS để dễ tìm rule theo từng nhóm giao diện và giảm chồng chéo khi nhiều người cùng sửa. Giữ cấu trúc cũ thì web vẫn có thể chạy. Nếu chuyển rule mà thiếu import file mới, trang sẽ mất style và lỗi sẽ lộ ra khi so giao diện trước/sau.

**Giải thích sâu hơn**

- `catalog.css` giữ CSS danh mục và sản phẩm.
- `cart.css` chứa CSS giỏ hàng, checkout, đơn hàng và SePay.
- `admin.css` chứa CSS trang quản trị. `about.css` chứa CSS trang Về chúng tôi.
- Khi chuyển rule sang file mới, phải kiểm tra file đó được nạp và rule vẫn áp dụng đúng trên trang.

**Tình huống thực tế**

Có lúc `cart.css` đã được tách nhưng thiếu import trong `main.tsx`. Build vẫn thành công, còn CSS đầu ra giảm từ 107,49 kB xuống 79,07 kB. Sau khi bổ sung import, dung lượng trở lại 107,49 kB. Dung lượng chỉ là dấu hiệu để tìm lỗi. Phần đối chiếu giao diện dựa trên ảnh và trang chạy thực tế.

### Câu 2. Vì sao cần tương phản 4,5:1 ở giỏ hàng? Bỏ bước này thì test hoặc chức năng nào hỏng?

**Trả lời ngắn**

Ngưỡng 4,5:1 giúp chữ trên nút và tiêu đề dễ đọc trên nền của chúng. Nếu giữ màu cũ thì nút vẫn có thể bấm, nhưng kiểm tra tương phản chữ không đạt. Ví dụ tiêu đề Tạm tính trước sửa chỉ khoảng 1,16:1.

| Thành phần | Trước | Sau |
|---|---:|---:|
| Xem sản phẩm (`.cart-button`) | 1,25:1 | 11,06:1 |
| Đăng nhập (`.cart-button-primary`) | 1,28:1 | 8,82:1 |
| Tạm tính (`.cart-summary h2`) | 1,16:1 | 9,56:1 |

**Cách kiểm chứng**

Lấy đúng màu chữ và màu nền rồi tính tỷ lệ. Với nút trong suốt, dùng màu nền nằm sau nút. Với tiêu đề Tạm tính, dùng đầu sáng hơn của gradient để đánh giá mức tương phản thấp hơn sau sửa. Ảnh trước/sau cho thấy thay đổi trực quan. Bảng tỷ lệ chứng minh mức 4,5:1.

**Vị trí cần nhớ**

Hai nút Đăng nhập và Xem sản phẩm được kiểm tra ở giỏ **chưa đăng nhập**. Tiêu đề Tạm tính được kiểm tra ở giỏ **đã đăng nhập và có hàng**. Nút đỏ Thanh toán trong giỏ có hàng dùng class khác là `.cart-checkout`.

### Câu 3. Vì sao cần kiểm tra không tràn ở 390 px? Bỏ bước này thì test hoặc chức năng nào hỏng?

**Trả lời ngắn**

Ở màn hình hẹp, người dùng vẫn phải đọc đầy đủ thông tin chuyển khoản và sử dụng được ô nhập trong admin. Nếu bỏ kiểm tra mobile, khối SePay có thể vẫn chia hai cột hoặc mã dài bị bó vào cột hẹp, dù build và giao diện desktop vẫn ổn.

| Tiêu chí ở 390 × 844 | Kết quả đã quan sát |
|---|---|
| `/admin` không tràn ngang | `scrollWidth = 390`, ô Định mức / người nằm gọn trong cột |
| `/don-hang/<mã>` không tràn ngang với khối SePay mẫu | `scrollWidth = 390` |
| Thông tin chuyển khoản mẫu xếp dọc | Một cột rộng 288,8 px |
| Mã chuyển khoản dài tự xuống dòng | Mã mẫu xuống 5 dòng |

**Điểm quan trọng khi bảo vệ**

`scrollWidth = 390` chỉ xác nhận cả trang không tràn ngang. Trước khi sửa, trang vẫn có `scrollWidth = 390` nhưng khối SePay còn hai cột. Vì thế phải đo riêng số cột và kiểm tra mã xuống dòng. Kết quả một cột và năm dòng là phép thử bố cục với dữ liệu mẫu. Luồng tạo QR qua API còn chờ cấu hình SePay test.

### Câu 4. Vì sao cần một nguồn Design System và quy ước bàn phím?

**Trả lời ngắn**

Một bản chính giúp FD1 và FD2 áp dụng cùng quy chuẩn. Việc cập nhật tài liệu chưa tự làm giao diện đổi hành vi. Khi triển khai, nếu bỏ qua quy chuẩn thì kiểm tra có thể phát hiện Tab thoát khỏi hộp thoại, focus không quay lại nút mở hoặc biểu đồ thiếu thông tin khi dùng trình đọc màn hình.

**Hai quy ước cần thuộc**

- **Hộp thoại:** Mở thì focus vào bên trong. Tab và Shift+Tab đi vòng trong hộp. Escape đóng hộp. Sau đó focus quay về nút mở.
- **Biểu đồ:** Dùng bàn phím để tới từng cột. Khi cột có focus, người dùng đọc được **ngày, doanh thu và số đơn**, kể cả bằng trình đọc màn hình.

**Hai đường dẫn cần nhớ**

- `design/DESIGN-SYSTEM.md` là bản chính.
- `docs/DESIGN-SYSTEM.md` giữ một dòng liên kết đến bản chính.

### Câu 5. Chỗ khó nhất là gì? Ban đầu sai ở đâu và sửa thế nào?

**Trả lời ngắn**

Khó nhất là kiểm tra khối chuyển khoản SePay ở đúng 390 px. Ban đầu em đổi breakpoint thành 390 px, nhưng trong phiên thử Firefox báo media query không khớp và khối vẫn có hai cột. Em chuyển rule một cột vào breakpoint 640 px đang dùng cho khung QR, rồi đo lại ở 390 × 844.

**Trình tự để kể nếu được hỏi sâu**

1. Đo baseline ở 390 px. Trang không tràn nhưng khối chuyển khoản vẫn có hai cột.
2. Thử mốc 390 px. `innerWidth` báo 390, trong khi `matchMedia` trả `false`. Phép thử xác nhận rule chưa áp dụng, còn nguyên nhân cụ thể của sai khác chưa được xác định.
3. Dùng chung breakpoint 640 px với khung QR để khung QR và phần thông tin chuyển khoản cùng chuyển sang bố cục một cột.
4. Thử lại với mã dài. Console báo trang rộng 390 px, một cột và mã xuống năm dòng.

## 3. Câu hỏi vặn và cách trả lời

### Build xanh thì vì sao còn phải mở web kiểm tra?

Build xanh xác nhận dự án biên dịch được. Một file CSS bị thiếu import vẫn có thể cho build xanh, nhưng trình duyệt sẽ không nhận các rule trong file đó. Vì vậy bước tách CSS còn cần đối chiếu giao diện trước/sau.

### Tại sao chuyển SePay sang một cột ở 640 px dù nghiệm thu ở 390 px?

640 px là breakpoint đã có của khung QR. Khi khung QR chuyển sang bố cục hẹp, phần thông tin chuyển khoản cũng xếp dọc theo cùng mốc. 390 px vẫn là kích thước em dùng để đo nghiệm thu.

### Vì sao kiểm tra cả Tab và Shift+Tab trong hộp thoại?

Tab đi tiến, còn Shift+Tab đi lùi. Phải thử cả hai mép của vòng focus để biết người dùng có thể thoát ra nền trang theo một trong hai hướng hay không.

### Phần nào đã xác nhận và phần nào còn chờ?

Đã xác nhận tỷ lệ tương phản từ các cặp màu CSS, bố cục admin trên trang chạy và bố cục SePay với dữ liệu mẫu ở 390 px. Phần còn chờ là tạo QR bằng API trên môi trường có cấu hình SePay test. Hai mục bàn phím là quy chuẩn để FD1 và FD2 triển khai và kiểm thử.

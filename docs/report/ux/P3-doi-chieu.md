# P3 · Đối chiếu giao diện đơn hàng và tài khoản

- **Ngày kiểm tra:** 22/11/2026
- **Nhánh:** `prj/p3-pd-1`
- **Commit nhóm:** `7912ae8`
- **Người thực hiện:** Đạt (PD)
- **Reviewer:** Thành (FD1)
- **Viewport kiểm tra:** desktop 1366 px; mobile 390 px
- **Phạm vi bước này:** Chi tiết đơn hàng `/don-hang/:id`
- **Cập nhật nghiệp vụ 26/11/2026:** Nhóm chuyển từ VNPay sang SePay. Các quan sát và ảnh ngày 22/11 phản ánh phiên bản giao diện tại thời điểm kiểm tra; chưa phải minh chứng cho luồng SePay/QR.
- **Nguồn đối chiếu:** `design/DESIGN-SYSTEM.md`, yêu cầu PRJ-P3-PD-1.1 và giao diện chạy tại `http://localhost:5173`

> Ảnh toàn trang có kích thước pixel vật lý lớn hơn viewport do Windows Display Scaling. Việc kiểm tra dựa trên viewport đã đặt trong chế độ Responsive Design Mode.

## 1. Chi tiết đơn `/don-hang/:id`

### 1.1. Minh chứng

| Trạng thái | Desktop 1366 px | Mobile 390 px |
|---|---|---|
| Chi tiết đơn chờ thanh toán | [order-1366](../images/p3/order-1366.png) | [order-390](../images/p3/order-390.png) |
| Điều hướng tới VNPay Sandbox (minh chứng lịch sử ngày 22/11) | [vnpay-1366](../images/p3/vnpay-1366.png) | [vnpay-390](../images/p3/vnpay-390.png) |

### 1.2. Kết quả đối chiếu

| # | Phần tử | K11 / yêu cầu | Thực tế 1366 px và 390 px | Mức độ | Đề xuất |
|---|---|---|---|---|---|
| 1 | Huy hiệu `status` và `paymentStatus` | Ba trục trạng thái cần dễ phân biệt trong thời gian ngắn; màu sắc và câu chữ phải rõ nghĩa | Hai huy hiệu “Chờ thanh toán” và “Chưa thanh toán” có màu khác nhau, dễ nhìn. Tuy nhiên chưa có nhãn cho biết huy hiệu nào là trạng thái đơn và huy hiệu nào là trạng thái thanh toán | **Nên sửa** | Thêm nhãn ngắn “Đơn hàng” và “Thanh toán”, hoặc thêm icon phù hợp trước từng huy hiệu |
| 2 | Tiến trình giao hàng | Có đủ 4 mốc `NOT_SHIPPED` → `PREPARING` → `SHIPPING` → `DELIVERED`; mốc hiện tại phải nổi bật | Có đủ “Chờ xử lý”, “Đang chuẩn bị”, “Đang giao”, “Đã giao”. Mốc hiện tại dùng nền xanh đậm và dấu kiểm; desktop trình bày ngang, mobile chuyển thành dọc | **Chấp nhận** | Giữ cách làm hiện tại; có thể bổ sung icon riêng cho từng mốc để nhận biết nhanh hơn |
| 3 | Thời gian giữ hàng | Đơn chưa thanh toán cần cho người mua biết thời hạn giữ tồn và hành động tiếp theo | Giao diện thông báo DAYORA đang giữ hàng và yêu cầu thanh toán trong thời gian giữ hàng, nhưng không hiển thị thời điểm hết hạn hoặc đồng hồ đếm ngược | **Nên sửa** | Hiển thị “Giữ hàng đến HH:mm dd/mm” hoặc đồng hồ đếm ngược gần nút thanh toán |
| 4 | Nút thanh toán và hủy đơn | CTA chính nổi bật, vùng bấm rõ; thao tác hủy phải giải thích hậu quả hoàn tồn | “Thanh toán qua VNPay” dùng màu Berry và nổi bật hơn “Hủy đơn”. Nút VNPay điều hướng thành công đến trang chọn phương thức thanh toán của VNPay Sandbox ở cả desktop và mobile | **Nên sửa** | Cập nhật CTA theo luồng SePay thành “Thanh toán bằng chuyển khoản QR” khi giao diện mới được tích hợp; kiểm tra hộp xác nhận hủy đơn và thông báo sau khi hủy. |
| 5 | Sản phẩm, người nhận và tổng tiền | Thông tin phải được nhóm rõ ràng, dễ quét và không che khuất dữ liệu quan trọng | Tên sản phẩm, phân loại, SKU, số lượng, giá, người nhận, phí vận chuyển và tổng cộng đều hiển thị rõ. Trên desktop, bảng tổng tiền nằm dưới khung người nhận và tạo khoảng trắng lớn bên trái | **Nên sửa** | Cân nhắc đặt người nhận và tổng tiền trong cùng một khối, hoặc cân bằng hai cột để giảm khoảng trắng |
| 6 | Responsive mobile | Không tràn ngang; nội dung và CTA không bị cắt; các khối chuyển thành một cột | Không quan sát thấy tràn ngang. Mã đơn tự xuống dòng, hai CTA xếp dọc, timeline chuyển dọc và các khối sản phẩm/người nhận/tổng tiền lần lượt xếp một cột | **Chấp nhận** | Giữ bố cục hiện tại; kiểm tra thêm zoom 200% và thiết bị có chiều rộng nhỏ hơn |

### 1.3. Kết quả kiểm tra luồng thanh toán tại thời điểm 22/11

- Nút **Thanh toán qua VNPay** tạo đường dẫn thanh toán và chuyển sang tên miền `sandbox.vnpayment.vn`.
- Trang VNPay hiển thị hai lựa chọn: “Thẻ nội địa và tài khoản ngân hàng” và “Thẻ thanh toán quốc tế”.
- Giao diện VNPay hiển thị được ở 1366 px và 390 px.
- Phiên kiểm tra dừng tại trang chọn phương thức, không nhập thông tin thẻ và không hoàn tất giao dịch thử nghiệm.
- Từ ngày 26/11, nhóm quyết định chuyển sang SePay. Kết quả VNPay ở trên chỉ ghi lại phiên kiểm tra trước thay đổi; chưa kết luận nút chuyển khoản QR hoặc màn hình SePay hoạt động.

### 1.4. Giới hạn kiểm tra

- Chỉ kiểm tra trực tiếp một đơn ở trạng thái **Chờ thanh toán / Chưa thanh toán / Chờ xử lý**.
- Chưa kiểm tra trực tiếp các trạng thái Đã xác nhận, Đang chuẩn bị, Đang giao, Đã giao, Hoàn tất hoặc Đã hủy.
- Chưa thực hiện hủy đơn vì thao tác có thể thay đổi tồn kho dùng chung.
- Chưa kiểm tra focus bàn phím, trình đọc màn hình, dark mode, reduced motion và zoom 200%.
- Chưa đo chính xác kích thước vùng bấm và độ tương phản bằng DevTools.

### 1.5. Kết luận bước 1

Trang chi tiết đơn hiển thị đầy đủ ba nhóm thông tin chính gồm trạng thái, tiến trình giao hàng và dữ liệu đơn. Bố cục responsive không quan sát thấy tràn ngang, mốc giao hàng hiện tại được làm nổi bật. Ở phiên bản kiểm tra ngày 22/11, nút thanh toán điều hướng thành công đến VNPay Sandbox; kết quả này không xác nhận luồng SePay được chọn sau đó.

Ba điểm nên cải thiện là bổ sung nhãn phân biệt hai huy hiệu trạng thái, hiển thị thời hạn giữ hàng và cân bằng lại khu vực người nhận/tổng tiền trên desktop. Sau quyết định chuyển sang SePay, nhãn và hành động thanh toán cũng cần được đối chiếu lại trên phiên bản giao diện mới. Chưa ghi nhận lỗi mức Chặn trong phạm vi trạng thái và phiên bản đã kiểm tra ngày 22/11.

## 2. Tài khoản `/tai-khoan`

- **Viewport kiểm tra:** desktop 1366 px và mobile 390 px.
- **Phạm vi:** bốn tab Đơn hàng, Chờ đánh giá, Hồ sơ, Đã xem; kiểm tra thêm trạng thái Đơn hàng rỗng.
- **Dữ liệu kiểm tra:** tài khoản đã có đơn dùng để xem danh sách đơn; tài khoản mới trong cửa sổ riêng tư dùng để xem trạng thái chưa có đơn.

### 2.1. Ảnh minh chứng

| Trạng thái | Desktop 1366 px | Mobile 390 px |
|---|---|---|
| Đơn hàng có dữ liệu | [account-don-hang-1366](../images/p3/account-don-hang-1366.png) | [account-don-hang-390](../images/p3/account-don-hang-390.png) |
| Chờ đánh giá rỗng | [account-danh-gia-1366](../images/p3/account-danh-gia-1366.png) | [account-danh-gia-390](../images/p3/account-danh-gia-390.png) |
| Hồ sơ | [account-ho-so-1366](../images/p3/account-ho-so-1366.png) | [account-ho-so-390](../images/p3/account-ho-so-390.png) |
| Đã xem có sản phẩm | [account-da-xem-1366](../images/p3/account-da-xem-1366.png) | [account-da-xem-390](../images/p3/account-da-xem-390.png) |
| Đơn hàng rỗng | [account-don-hang-empty-1366](../images/p3/account-don-hang-empty-1366.png) | [account-don-hang-empty-390](../images/p3/account-don-hang-empty-390.png) |

### 2.2. Kết quả đối chiếu

| # | Tab / trạng thái | Yêu cầu trải nghiệm | Quan sát ở 1366 px và 390 px | Mức độ | Đề xuất |
|---|---|---|---|---|---|
| 1 | Đơn hàng có dữ liệu | Người mua dễ tìm mã đơn, ngày đặt, trạng thái, tổng tiền và trang chi tiết | Danh sách có mã đơn dạng liên kết, ngày đặt, hai huy hiệu trạng thái và tổng tiền. Đã bấm liên kết mã đơn và mở được trang chi tiết tương ứng. Trên mobile, các thẻ đơn xếp dọc, không thấy tràn ngang. | Chấp nhận | Giữ cách nhóm thông tin và liên kết tới chi tiết đơn. |
| 2 | Hai huy hiệu trạng thái đơn | Phân biệt được trạng thái đơn và trạng thái thanh toán | Cùng một đơn hiển thị “Đã hủy” và “Hết hạn thanh toán”. Hai huy hiệu thể hiện hai trục trạng thái khác nhau nhưng chưa có nhãn chỉ rõ từng trục, nên người mua có thể hiểu nhầm. | **Nên sửa** | Thêm nhãn “Trạng thái đơn” và “Thanh toán” cạnh từng huy hiệu; áp dụng nhất quán ở danh sách và trang chi tiết. |
| 3 | Đơn hàng rỗng | Có lời hướng dẫn và nút quay lại mua sắm thay vì chỉ để trống danh sách | Tài khoản mới hiển thị trạng thái chưa có đơn cùng nút xem sản phẩm. Trạng thái này đã được chụp ở cả desktop và mobile; không thấy tràn ngang. | Chấp nhận về bố cục | Giữ nút kêu gọi hành động nổi bật. Đối chiếu riêng đích `/san-pham` nếu chưa bấm thử nút. |
| 4 | Chờ đánh giá rỗng | Giải thích vì sao chưa có sản phẩm để đánh giá và điều kiện để đánh giá | Tab hiển thị trạng thái rỗng ở cả hai viewport; không có form chọn sao hoặc ô bình luận vì tài khoản kiểm tra không có sản phẩm chờ đánh giá. | Chấp nhận có điều kiện | Nêu rõ người mua chỉ đánh giá được sau khi đơn đã thanh toán và giao xong; giữ hướng dẫn ngắn, dễ hiểu. |
| 5 | Hồ sơ | Thông tin cá nhân và biểu mẫu dễ đọc, dễ thao tác trên desktop và mobile | Đã khảo sát và chụp toàn trang tab Hồ sơ ở hai viewport. Các thành phần được xem xét về bố cục; phiên này không gửi thay đổi thông tin hoặc đổi mật khẩu. | Chấp nhận trong phạm vi giao diện | Kiểm thử phản hồi sau khi lưu hồ sơ và đổi mật khẩu ở phần kiểm tra chức năng. |
| 6 | Đã xem có sản phẩm | Người mua nhận ra các sản phẩm vừa xem và có thể quay lại sản phẩm | Tab có danh sách sản phẩm đã xem ở cả hai viewport. Trạng thái có dữ liệu đã được chụp để đối chiếu cách trình bày desktop và mobile. | Chấp nhận trong phạm vi giao diện | Giữ thông tin sản phẩm dễ quét; kiểm tra thêm trạng thái rỗng khi có tài khoản chưa xem sản phẩm nào. |
| 7 | Chuyển tab trên mobile | Có đủ bốn tab, tab đang chọn dễ nhận biết, nội dung không tràn ngang | Đã chuyển qua đủ bốn tab tại viewport 390 px. Các nút tab xuống hai hàng; tab đang chọn có nền đậm, nhãn vẫn đọc được và nội dung không bị tràn ngang. | Chấp nhận | Giữ trạng thái tab đang chọn rõ ràng; cân nhắc rút ngắn nhãn nếu bổ sung thêm tab về sau. |
| 8 | Tìm thao tác Đăng xuất | Người dùng cần tìm được cách kết thúc phiên trên thiết bị dùng chung | Trong phiên khảo sát ban đầu không tìm thấy nút Đăng xuất; khi mở lại web, tài khoản vẫn tự đăng nhập. Để kiểm tra Đơn hàng rỗng, đã dùng cửa sổ riêng tư với tài khoản mới. | **Nên kiểm tra lại** | Xác nhận vị trí thao tác Đăng xuất trên toàn bộ trang và menu; nếu chưa có vị trí dễ thấy, bổ sung vào trang tài khoản hoặc menu tài khoản. |

### 2.3. Phạm vi chưa kiểm tra

Bước này tập trung đối chiếu giao diện bốn tab và trạng thái rỗng ở hai viewport. Chưa gửi đánh giá, lưu thay đổi hồ sơ hoặc đổi mật khẩu, nên không kết luận về kết quả của các thao tác đó. Chưa kiểm tra trực tiếp trạng thái rỗng của tab Đã xem.

### 2.4. Kết luận bước 2

Đã khảo sát đủ bốn tab ở 1366 px và 390 px, cùng trạng thái Đơn hàng rỗng và Chờ đánh giá rỗng. Trên mobile, việc chuyển tab rõ ràng và không quan sát thấy tràn ngang. Danh sách đơn hiển thị thông tin chính và liên kết mở được trang chi tiết. Hai điểm cần cải thiện hoặc xác minh là cách phân biệt trạng thái đơn với trạng thái thanh toán và khả năng tìm thấy thao tác Đăng xuất.

## 3. Đề xuất cải thiện trải nghiệm

Các đề xuất dưới đây tổng hợp từ kết quả đối chiếu trang chi tiết đơn ở mục 1 và bốn tab tài khoản ở mục 2. Mức **Cao (Chặn)** dành cho lỗi đã xác nhận làm người mua không thể hoàn thành thao tác chính; **Trung bình (Nên sửa)** dành cho thông tin quan trọng chưa đủ rõ hoặc khó tìm; **Thấp (Cải tiến trải nghiệm)** dành cho thay đổi giúp giao diện dễ đọc và dễ sử dụng hơn. Trong phạm vi đã kiểm tra, chưa xác nhận lỗi mức Chặn.

| # | Vấn đề và minh chứng | Mức độ | Phương án sửa cụ thể | Người đề xuất xử lý |
|---|---|---|---|---|
| 1 | Trang chi tiết đơn hiển thị “Chờ thanh toán” và “Chưa thanh toán”; danh sách đơn hiển thị “Đã hủy” và “Hết hạn thanh toán”. Các huy hiệu có màu và câu chữ riêng nhưng thiếu nhãn giải thích chúng thuộc hai trục trạng thái khác nhau (mục 1.2, dòng 1; mục 2.2, dòng 2). | **Trung bình — Nên sửa** | Đặt nhãn “Trạng thái đơn” trước huy hiệu `status` và “Thanh toán” trước huy hiệu `paymentStatus` ở cả trang chi tiết lẫn thẻ đơn. Giữ màu sắc nhất quán, không dùng màu làm dấu hiệu phân biệt duy nhất. Khi đơn đã hủy do quá hạn, câu chữ nên giúp người mua hiểu mối liên hệ giữa hai trạng thái. | FD1 Thành phối hợp FD2 Phúc |
| 2 | Đơn chờ thanh toán có lời nhắc đang giữ hàng nhưng không hiển thị thời điểm hết hạn hoặc thời gian còn lại (mục 1.2, dòng 3). | **Trung bình — Nên sửa** | Lấy thời hạn giữ hàng từ dữ liệu đơn và hiển thị gần hành động thanh toán, chẳng hạn “Giữ hàng đến 15:30 ngày 30/11”. Nếu chưa có thời hạn từ server, không tự tính một mốc giả trên giao diện. Khi quá hạn, thay lời nhắc và vô hiệu hóa hành động thanh toán theo trạng thái thực tế. | FD1 Thành; phối hợp backend nếu API chưa trả thời hạn |
| 3 | Ảnh ngày 22/11 ghi nhận nút “Thanh toán qua VNPay” điều hướng được tới VNPay Sandbox. Nhóm đã quyết định chuyển sang SePay từ ngày 26/11; ảnh cũ chưa chứng minh luồng chuyển khoản QR (mục 1.2, dòng 4; mục 1.3). | **Trung bình — Nên sửa khi tích hợp luồng mới** | Đối chiếu giao diện mới với quyết định SePay: dùng nhãn hành động phù hợp, ví dụ “Thanh toán bằng chuyển khoản QR”, và kiểm tra nút dẫn tới đúng màn hình QR. Chỉ ghi kết quả hoạt động sau khi kiểm thử trên phiên bản đã tích hợp; giữ ảnh VNPay với chú thích minh chứng lịch sử. | FD1 Thành phối hợp người phụ trách SePay |
| 4 | Trên desktop, khối tổng tiền nằm dưới khối người nhận, tạo khoảng trắng lớn bên trái phần cuối trang (mục 1.2, dòng 5). | **Thấp — Cải tiến trải nghiệm** | Cân lại bố cục hai cột: đặt khối tổng tiền ngay sau thông tin người nhận trong cột bên phải, hoặc để hai cột cân chiều cao hơn. Trên mobile vẫn xếp một cột theo thứ tự sản phẩm → người nhận → tổng tiền. | FD1 Thành |
| 5 | Timeline đã có đủ bốn mốc, mốc hiện tại nổi bật và chuyển từ ngang sang dọc trên mobile (mục 1.2, dòng 2). | **Thấp — Cải tiến trải nghiệm** | Giữ cấu trúc và trạng thái đang hoạt động. Có thể thêm biểu tượng đồng hồ, hộp hàng, xe giao hàng và dấu hoàn tất cạnh nhãn tương ứng; biểu tượng chỉ hỗ trợ nhận biết, không thay thế chữ. | FD1 Thành |
| 6 | Trạng thái Đơn hàng rỗng đã có nút xem sản phẩm; chưa bấm kiểm tra đích của nút. Tab Chờ đánh giá rỗng chưa có dữ liệu để kiểm tra biểu mẫu đánh giá (mục 2.2, dòng 3–4). | **Thấp — Cải tiến trải nghiệm** | Giữ CTA ở Đơn hàng rỗng và kiểm tra riêng đường dẫn tới `/san-pham`. Ở Chờ đánh giá rỗng, dùng lời giải thích ngắn về điều kiện đánh giá sau khi đơn thanh toán và giao xong; nếu thêm gợi ý sản phẩm, không để nội dung gợi ý che mất thông báo chính. | FD2 Phúc |
| 7 | Trong lần khảo sát đầu, chưa tìm thấy thao tác Đăng xuất; phiên đăng nhập vẫn còn khi mở lại web (mục 2.2, dòng 8). Chưa xác nhận đã kiểm tra hết mọi vị trí có thể chứa nút này. | **Trung bình — Cần xác minh trước khi sửa** | Rà soát toàn bộ trang tài khoản và menu tài khoản trên desktop/mobile. Nếu thao tác đã có, làm vị trí và nhãn dễ thấy hơn; nếu chưa có, bổ sung nút “Đăng xuất” và kiểm tra việc kết thúc phiên. Không kết luận đây là lỗi thiếu chức năng trước khi xác minh. | FD2 Phúc |

### 3.1. Gợi ý triển khai giao diện

**Nhãn trạng thái.** Ở trang chi tiết và từng thẻ đơn, nhóm mỗi huy hiệu với nhãn của trục trạng thái. Có thể dùng cấu trúc gợi ý sau; tên class và dữ liệu cần điều chỉnh theo component thực tế:

```tsx
<div className="order-state-group">
  <span className="order-state-group__title">Trạng thái đơn</span>
  <span className="order-state-group__badge">{statusLabel}</span>
</div>
<div className="order-state-group">
  <span className="order-state-group__title">Thanh toán</span>
  <span className="order-state-group__badge">{paymentLabel}</span>
</div>
```

```css
.order-state-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.order-state-group__title {
  font-size: 0.875rem;
  font-weight: 600;
}

.order-state-group__badge {
  border-radius: 999px;
  padding: 0.4rem 0.7rem;
}
```

Màu của huy hiệu cần dùng token hiện có trong hệ thống thiết kế và vẫn phải đọc được khi bỏ màu hoặc xem bằng công cụ hỗ trợ. Không gán màu chỉ dựa trên chữ hiển thị; component nên nhận trạng thái nghiệp vụ tương ứng.

**Thời hạn giữ hàng.** Đặt dòng thông tin ngắn ngay trước nút thanh toán, dùng thời hạn do server trả. Nếu thời hạn không có trong dữ liệu đơn, chỉ hiển thị lời nhắc hiện tại cho đến khi có hợp đồng dữ liệu rõ ràng. Với đơn đã hủy hoặc hết hạn, không tiếp tục hiển thị lời mời thanh toán.

**Timeline và bố cục.** Có thể thêm icon bên cạnh tên bốn mốc, nhưng giữ nguyên chữ “Chờ xử lý”, “Đang chuẩn bị”, “Đang giao”, “Đã giao”. Trên desktop, điều chỉnh lưới khu vực sản phẩm và thông tin bên phải để giảm khoảng trắng; trên mobile giữ thứ tự đọc hiện tại và không ép hai cột.

### 3.2. Thứ tự xử lý và kiểm tra lại

1. Làm rõ hai trục trạng thái ở trang chi tiết và danh sách đơn; kiểm tra với đơn chờ thanh toán và đơn đã hủy/quá hạn.
2. Hiển thị thời hạn giữ hàng nếu dữ liệu server hỗ trợ; kiểm tra trạng thái trước và sau khi hết hạn.
3. Kiểm tra lại nhãn và đích đến của hành động thanh toán khi giao diện SePay/QR được tích hợp.
4. Xác minh vị trí Đăng xuất trước khi quyết định thay đổi giao diện.
5. Sau các mục trên, cân bố cục desktop và bổ sung icon timeline hoặc gợi ý ở trạng thái rỗng.
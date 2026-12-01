# Kiểm toán tương phản màu (WCAG 2.1 AA)

- **Dự án:** DAYORA
- **Mã bước:** PRJ-P5-PD-1.1
- **Công cụ đo:** [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

## Phương pháp đo

- Đối chiếu mã HEX của sáu cặp màu tĩnh với token trong `apps/web/src/index.css`.
- Trên hero sau intro, dùng ống nhỏ giọt lấy hai mẫu nền sát tiêu đề “Gói gọn đồ dùng, mở trọn cuộc vui.” Phép đo dùng màu chữ `#FFFFFF` theo yêu cầu của bước kiểm tra.
- Trên video intro, lấy mẫu màu nền hiển thị tại cùng một điểm trong vùng dự kiến đặt tiêu đề ở sáu mốc thời gian. Tiêu đề chưa xuất hiện trong trạng thái intro đã quan sát, nên `#FFFFFF` là màu chữ giả định cho phép đo này.

## Kết quả đo

Cột cuối đối chiếu với ngưỡng **4.5:1** dành cho chữ thường. Ngưỡng AA dành cho chữ lớn là **3:1**.

| Cặp màu | Chữ / Nền (HEX) | Vị trí dùng hoặc vị trí đo | Tỷ lệ | Đạt ngưỡng 4.5:1 |
|---|---|---|---:|---|
| `ink` trên `paper` | `#23412E` / `#FFFDF7` | Nội dung chính, tiêu đề | 11.06:1 | Có |
| `paper` trên `berry` | `#FFFDF7` / `#C8483C` | Chữ trên nút kêu gọi hành động chính (CTA) | 4.64:1 | Có |
| `ink-soft` trên `paper` | `#4A5F51` / `#FFFDF7` | Mô tả phụ, giá gạch mờ | 6.78:1 | Có |
| `ink` trên `leaf` | `#23412E` / `#DDE8C9` | Thẻ danh mục, avatar thành viên | 8.82:1 | Có |
| `ink` trên `surface` | `#23412E` / `#F5F2E8` | Khung tóm tắt đơn hàng | 10.04:1 | Có |
| `butter` trên `paper` | `#F2C14E` / `#FFFDF7` | Cặp màu được kiểm tra cho chữ cảnh báo | 1.65:1 | Không |
| Chữ trắng trên nền sáng của hero sau intro | `#FFFFFF` / `#8F8F7E` | Nền sát chữ “dùng” | 3.28:1 | Không |
| Chữ trắng trên nền tối của hero sau intro | `#FFFFFF` / `#1E2916` | Nền sát chữ “cuộc” | 15.17:1 | Có |
| Video intro – nền sáng nhất trong sáu mẫu | `#FFFFFF` / `#7E806C` | Vùng tiêu đề dự kiến, tại 8 giây | 4.04:1 | Không |
| Video intro – nền tối nhất trong sáu mẫu | `#FFFFFF` / `#262913` | Cùng vị trí, tại 9.5 giây | 14.90:1 | Có |

## Số đo video intro theo từng mốc

| Mốc video | HEX nền | Tỷ lệ với `#FFFFFF` |
|---:|---|---:|
| 0.5 giây | `#4C503E` | 8.31:1 |
| 2 giây | `#4B4C3A` | 8.77:1 |
| 4 giây | `#747661` | 4.65:1 |
| 6 giây | `#7A7B65` | 4.33:1 |
| 8 giây | `#7E806C` | 4.04:1 |
| 9.5 giây | `#262913` | 14.90:1 |

## Ghi chú

- Tại điểm lấy mẫu, mốc **8 giây** cho tỷ lệ thấp nhất và mốc **9.5 giây** cho tỷ lệ cao nhất trong sáu mốc khảo sát. Kết quả áp dụng cho vị trí và các mốc đã đo.
- Mẫu hero sau intro **3.28:1** đạt ngưỡng **3:1** cho chữ lớn tại điểm lấy mẫu. Ô “Không” trong bảng áp dụng cho ngưỡng **4.5:1** của cột.
- Sáu tỷ lệ màu tĩnh trong bảng được tính lại từ mã HEX và làm tròn đến hai chữ số thập phân. Bốn số ghi ban đầu chênh 0.01 gồm `ink/paper` (11.05:1), `ink-soft/paper` (6.77:1), `ink/leaf` (8.81:1) và `butter/paper` (1.64:1). Kết quả đối chiếu với ngưỡng 4.5:1 giữ nguyên.

## Đánh giá WCAG 2.1 AA và đề xuất điều chỉnh

**Mã bước:** PRJ-P5-PD-1.2

### Kết luận về tương phản

Ngưỡng AA là **4.5:1 cho chữ thường** và **3:1 cho chữ lớn**. Chữ lớn theo WCAG là chữ từ 18 pt, hoặc từ 14 pt nếu in đậm.

| Cặp màu hoặc vị trí | Tỷ lệ | Kết quả | Đề xuất |
|---|---:|---|---|
| `ink` trên `paper` | 11.06:1 | Đạt AA cho chữ thường | Giữ cặp màu hiện tại. |
| `paper` trên `berry` | 4.64:1 | Đạt AA cho chữ thường, sát ngưỡng | Có thể dùng `background-color: var(--berry-deep)` (`#A93A30`) với chữ `paper` để tăng lên 6.19:1. |
| `ink-soft` trên `paper` | 6.78:1 | Đạt AA cho chữ thường | Giữ cặp màu hiện tại. |
| `ink` trên `leaf` | 8.82:1 | Đạt AA cho chữ thường | Giữ cặp màu hiện tại. |
| `ink` trên `surface` | 10.04:1 | Đạt AA cho chữ thường | Giữ cặp màu hiện tại. |
| `butter` trên `paper` | 1.65:1 | Chưa đạt AA cho chữ thường và chữ lớn | Dùng `color: var(--color-ink)` cho chữ trên `paper` (11.06:1). Với vệt tô sáng `.mark`, dùng `background-color: var(--color-butter)` và `color: var(--color-ink)` (6.70:1). |
| Tiêu đề hero sau intro, dùng màu chữ thực tế `paper` (`#FFFDF7`) | 3.23:1 ở điểm sáng, 14.92:1 ở điểm tối | Đạt AA cho tiêu đề lớn tại hai điểm đã đo. Điểm sáng thấp hơn ngưỡng cho chữ thường. | Nếu đặt thêm chữ thường ở vùng sáng, tăng độ tối của gradient trong `.home-opening::after`, rồi đo lại ngay dưới phần tử đó. |
| Video intro, chữ trắng `#FFFFFF` giả định | 4.04:1 ở mốc 8 giây, 14.90:1 ở mốc 9.5 giây | Mẫu 8 giây chưa đạt AA cho chữ thường giả định. Mẫu 9.5 giây đạt. | Nếu bổ sung chữ thường trên video, tăng độ tối của lớp phủ ở vùng chữ và đo lại trên các khung sáng. |

**Nguyên tắc dùng `butter`:** dùng làm nền vệt tô sáng `.mark` với chữ `ink`. Tránh dùng `butter` làm màu chữ.

**CSS đề xuất cho hero:** thử tăng độ tối của gradient ở vùng đặt chữ, chẳng hạn `background: linear-gradient(90deg, rgb(18 38 25 / 80%), rgb(18 38 25 / 65%));`. Đo lại tỷ lệ trên giao diện desktop và mobile sau khi áp dụng. Đây là phương án đề xuất.

Hai tỷ lệ của tiêu đề hero trong bảng trên được tính theo màu `#FFFDF7` hiện có trong `home-hero.css`. Bảng đo bước 1 sử dụng `#FFFFFF` theo yêu cầu khảo sát.

### Focus Visible

| Thành phần hoặc thao tác | Kết quả kiểm tra thực tế |
|---|---|
| Điều hướng qua menu trên trang chủ bằng `Tab` | Viền focus hiện rõ. |
| Liên kết “Tạo bộ cho chuyến đi” | Viền focus hiện rõ. |
| Liên kết “Xem sản phẩm” | Viền focus hiện rõ. |
| Nhấn `Shift+Tab` từ “Xem sản phẩm” | Focus và viền quay về phần tử trước. |

`apps/web/src/index.css` hiện chưa có rule `:focus-visible` toàn cục dùng viền `berry` dày `3px` và `outline-offset: 3px` như mô tả trong issue. Các liên kết hero có rule riêng trong `apps/web/src/pages/home-hero.css`, dùng viền `#F2C14E` dày `3px` với `outline-offset: 4px`.

**Kết luận:** Đạt tiêu chí Focus Visible trong phạm vi các thành phần và thao tác đã thử trên trang chủ.

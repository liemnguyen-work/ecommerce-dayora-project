
---
tags: [catalog]
---

# SKU-INVENTORY — Danh mục sản phẩm

Nguồn: dữ liệu sản phẩm nhóm đã lập ở giai đoạn trước và dữ liệu hiện tại trong `apps/api/prisma/seed.ts`.

Đồng bộ theo PRJ-P6-BD2-3.3: 30 SKU, 26 Product, 6 nhóm hàng.

Chỗ mâu thuẫn: hỏi PM, ghi vào [DECISIONS](../DECISIONS.md) ([B1](../learning/PITFALLS.md#b1)).

## 1. Quy ước dữ liệu

- Mã SKU lưu trong database có tiền tố `DAY-`.
- Mẫu là mã SKU gốc trong mảng `items` của seed.
- Giá là giá khởi tạo khi tạo SKU mới, đơn vị VNĐ.
- Dấu `—` biểu thị trường không được khai báo trong seed, tương ứng null đối với các thông số tùy chọn.
- Sức chứa tính theo `capacityPeople`, không suy diễn từ dung tích hoặc số lượng trong gói.
- Đơn vị bán lấy từ `unit`; số lượng trong mỗi đơn vị bán lấy từ `unitQty`, mặc định 1.
- Đường dẫn ảnh là giá trị `imageUrl` mặc định trong seed, không phải xác nhận ảnh thực tế đã được triển khai.
- Giá, tồn kho và ảnh của SKU đã tồn tại có thể khác dữ liệu khởi tạo do Admin cập nhật.

## 2. Tổng hợp danh mục

| Mã nhóm | Tên nhóm | Product | SKU |
|---|---|---:|---:|
| TM | Thảm picnic | 4 | 5 |
| BL | Bình nước và ly | 4 | 5 |
| HD | Hộp đựng thực phẩm | 4 | 5 |
| GN | Túi giữ nhiệt | 4 | 5 |
| VS | Vật dụng vệ sinh | 5 | 5 |
| PK | Phụ kiện tiện ích | 5 | 5 |
| Tổng | | 26 | 30 |

## 3. Danh sách SKU

### TM — Thảm picnic

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-TM-001 | TM-001 | TM | Thảm picnic gấp gọn 2 người | Kem – teal; 140 × 150 cm | 149000 | Vải polyester, lớp đế PE | 2 | seating | Tấm | /products/DAY-TM-001.jpg |
| DAY-TM-002 | TM-002 | TM | Thảm picnic gấp gọn 4 người | Caro kem – olive; 200 × 200 cm | 229000 | Vải polyester, lớp đế PE | 4 | seating | Tấm | /products/DAY-TM-002.jpg |
| DAY-TM-003 | TM-003 | TM | Thảm picnic gia đình 6 người | Caro kem – đỏ đất; 240 × 240 cm | 319000 | Vải polyester, lớp đế PE | 6 | seating | Tấm | /products/DAY-TM-003.jpg |
| DAY-TM-004 | TM-004 | TM | Thảm picnic cá nhân | Olive; 90 × 140 cm | 89000 | Vải polyester, lớp đế PE | 1 | seating | Tấm | /products/DAY-TM-004.jpg |
| DAY-TM-005 | TM-005 | TM | Thảm picnic gấp gọn 4 người | Caro be - xanh; 200 × 200 cm | 229000 | Vải polyester, lớp đế PE | 4 | seating | Tấm | /products/DAY-TM-005.jpg |

### BL — Bình nước và ly

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-BL-001 | BL-001 | BL | Bình nước cá nhân 750 ml | Teal; cao 25 cm; 750 ml | 159000 | Thân inox, nắp PP | — | drink_personal | Bình | /products/DAY-BL-001.jpg |
| DAY-BL-002 | BL-002 | BL | Ly picnic có nắp 350 ml | Kem; cao 11 cm; 350 ml | 79000 | Thân inox, nắp PP | — | drink_cup | Ly | /products/DAY-BL-002.jpg |
| DAY-BL-003 | BL-003 | BL | Bình nước cá nhân 500 ml | Đỏ đất; cao 22 cm; 500 ml | 129000 | Thân inox, nắp PP | — | drink_personal | Bình | /products/DAY-BL-003.jpg |
| DAY-BL-004 | BL-004 | BL | Bình nước quai xách 1.000 ml | Olive; cao 28 cm; 1000 ml | 199000 | Thân inox, nắp PP | — | drink_personal | Bình | /products/DAY-BL-004.jpg |
| DAY-BL-005 | BL-005 | BL | Ly picnic có nắp 350 ml màu teal | Teal; cao 11 cm; 350 ml | 79000 | Thân inox, nắp PP | — | drink_cup | Ly | /products/DAY-BL-005.jpg |

### HD — Hộp đựng thực phẩm

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-HD-001 | HD-001 | HD | Hộp đựng thực phẩm 1.000 ml | Nắp kem – thân trong; 20 × 14 × 7 cm; 1000 ml | 89000 | Thân và nắp PP, gioăng silicone | — | food_container | Hộp | /products/DAY-HD-001.jpg |
| DAY-HD-002 | HD-002 | HD | Hộp đựng thực phẩm 600 ml | Nắp teal – thân trong; 16 × 11 × 6 cm; 600 ml | 59000 | Thân và nắp PP, gioăng silicone | — | food_container | Hộp | /products/DAY-HD-002.jpg |
| DAY-HD-003 | HD-003 | HD | Hộp đựng thực phẩm 1.500 ml | Nắp olive – thân trong; 22 × 16 × 8 cm; 1500 ml | 119000 | Thân và nắp PP, gioăng silicone | — | food_container | Hộp | /products/DAY-HD-003.jpg |
| DAY-HD-004 | HD-004 | HD | Hộp đựng thực phẩm 2 ngăn 1.000 ml | Kem; 21 × 15 × 7 cm; 1000 ml | 99000 | PP | — | food_container | Hộp | /products/DAY-HD-004.jpg |
| DAY-HD-005 | HD-005 | HD | Hộp đựng thực phẩm 1.000 ml nắp teal | Nắp teal – thân trong; 20 × 14 × 7 cm; 1000 ml | 89000 | Thân và nắp PP, gioăng silicone | — | food_container | Hộp | /products/DAY-HD-005.jpg |

### GN — Túi giữ nhiệt

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-GN-001 | GN-001 | GN | Túi giữ nhiệt xách tay 15 lít | Teal; 30 × 22 × 23 cm; 15000 ml | 249000 | Vải polyester, đệm PE, lớp lót phủ nhôm | — | cooler | Túi | /products/DAY-GN-001.jpg |
| DAY-GN-002 | GN-002 | GN | Túi giữ nhiệt nhỏ 8 lít | Kem; 25 × 18 × 18 cm; 8000 ml | 169000 | Vải polyester, đệm PE, lớp lót phủ nhôm | — | cooler | Túi | /products/DAY-GN-002.jpg |
| DAY-GN-003 | GN-003 | GN | Túi giữ nhiệt nhóm 25 lít | Olive; 36 × 26 × 27 cm; 25000 ml | 329000 | Vải polyester, đệm PE, lớp lót phủ nhôm | — | cooler | Túi | /products/DAY-GN-003.jpg |
| DAY-GN-004 | GN-004 | GN | Túi giữ nhiệt xách tay 15 lít màu kem | Kem; 30 × 22 × 23 cm; 15000 ml | 249000 | Vải polyester, đệm PE, lớp lót phủ nhôm | — | cooler | Túi | /products/DAY-GN-004.jpg |
| DAY-GN-005 | GN-005 | GN | Túi giữ nhiệt đeo vai 12 lít | Đỏ đất; 28 × 20 × 22 cm; 12000 ml | 219000 | Vải polyester, đệm PE, lớp lót phủ nhôm | — | cooler | Túi | /products/DAY-GN-005.jpg |

### VS — Vật dụng vệ sinh

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-VS-001 | VS-001 | VS | Túi thu gom rác 20 lít cuộn 20 túi | Xanh đậm; 45 × 50 cm; 20000 ml | 29000 | Nhựa PE | — | trash_bag | Cuộn | /products/DAY-VS-001.jpg |
| DAY-VS-002 | VS-002 | VS | Khăn giấy khô gói 100 tờ | Trắng – bao kem; 18 × 20 cm | 19000 | Giấy | — | tissue | Gói | /products/DAY-VS-002.jpg |
| DAY-VS-003 | VS-003 | VS | Khăn lau vải dùng lại | Kem; 30 × 30 cm | 39000 | Vải cotton | — | cleaning | Khăn | /products/DAY-VS-003.jpg |
| DAY-VS-004 | VS-004 | VS | Túi thu gom rác 35 lít cuộn 15 túi | Đen; 55 × 65 cm; 35000 ml | 39000 | Nhựa PE | — | trash_bag | Cuộn | /products/DAY-VS-004.jpg |
| DAY-VS-005 | VS-005 | VS | Túi đựng đồ đã dùng 5 lít | Olive; 22 × 12 × 20 cm; 5000 ml | 49000 | Vải polyester | — | used_items | Túi | /products/DAY-VS-005.jpg |

### PK — Phụ kiện tiện ích

| Mã SKU | Mẫu | Nhóm | Tên | Biến thể (màu/kích thước) | Giá | Chất liệu | Sức chứa (người) | Công dụng (`useType`) | Đơn vị | Ảnh |
|---|---|---|---|---|---:|---|---:|---|---|---|
| DAY-PK-001 | PK-001 | PK | Giỏ picnic có nắp 18 lít | Mây tự nhiên – lót kem; 38 × 26 × 25 cm; 18000 ml | 289000 | Mây, vải cotton | — | carry | Giỏ | /products/DAY-PK-001.jpg |
| DAY-PK-002 | PK-002 | PK | Bộ muỗng nĩa đũa cá nhân | Inox bạc – túi teal | 59000 | Inox, túi vải polyester | — | utensils | Bộ | /products/DAY-PK-002.jpg |
| DAY-PK-003 | PK-003 | PK | Túi tote đựng đồ picnic | Kem; 38 × 12 × 40 cm | 89000 | Vải canvas cotton | — | carry | Túi | /products/DAY-PK-003.jpg |
| DAY-PK-004 | PK-004 | PK | Kẹp cố định thảm bộ 4 chiếc | Teal; 12 × 3 cm | 39000 | Nhựa PP | — | mat_accessory | Bộ | /products/DAY-PK-004.jpg |
| DAY-PK-005 | PK-005 | PK | Dây đai cuộn thảm | Olive; rộng 2,5 cm | 29000 | Dây polyester, khóa nhựa PP | — | mat_accessory | Dây | /products/DAY-PK-005.jpg |

## 4. SKU dùng chung Product

| Product | Các SKU |
|---|---|
| Thảm picnic gấp gọn 4 người | DAY-TM-002, DAY-TM-005 |
| Ly picnic có nắp 350 ml | DAY-BL-002, DAY-BL-005 |
| Hộp đựng thực phẩm 1.000 ml | DAY-HD-001, DAY-HD-005 |
| Túi giữ nhiệt xách tay 15 lít | DAY-GN-001, DAY-GN-004 |

Bốn cặp SKU trên dùng chung Product nhưng có màu sắc hoặc biến thể riêng.

Giá DAY-TM-005 hiện dùng cùng mức giá DAY-TM-002 theo dữ liệu seed.

## 5. Quy cách đóng gói

| Mã SKU | Đơn vị bán | unitQty |
|---|---|---:|
| DAY-VS-001 | Cuộn | 20 |
| DAY-VS-002 | Gói | 100 |
| DAY-VS-004 | Cuộn | 15 |
| DAY-PK-004 | Bộ | 4 |

Các SKU còn lại có `unitQty = 1`.

## 6. Phân bổ tình huống sử dụng

Dữ liệu dưới đây phản ánh `scenariosByProductName` trong seed khi tạo Product mới. Các SKU dùng chung Product có cùng tình huống sử dụng.

| Mã SKU | Tình huống |
|---|---|
| DAY-TM-001 | PICNIC, DATE, BEACH |
| DAY-TM-002, DAY-TM-005 | PICNIC, BEACH |
| DAY-TM-003 | PICNIC, BEACH |
| DAY-TM-004 | PICNIC, BEACH |
| DAY-BL-001 | PICNIC, BEACH, DATE |
| DAY-BL-002, DAY-BL-005 | PICNIC, DATE |
| DAY-BL-003 | BEACH |
| DAY-BL-004 | PICNIC, BEACH |
| DAY-HD-001, DAY-HD-005 | PICNIC, DATE |
| DAY-HD-002 | PICNIC, DATE |
| DAY-HD-003 | PICNIC, BEACH |
| DAY-HD-004 | PICNIC, DATE |
| DAY-GN-001, DAY-GN-004 | PICNIC, BEACH |
| DAY-GN-002 | DATE, BEACH |
| DAY-GN-003 | PICNIC, BEACH |
| DAY-GN-005 | PICNIC, BEACH |
| DAY-VS-001 | PICNIC, BEACH, DATE |
| DAY-VS-002 | PICNIC, DATE, BEACH |
| DAY-VS-003 | PICNIC, DATE |
| DAY-VS-004 | PICNIC, BEACH |
| DAY-VS-005 | BEACH |
| DAY-PK-001 | PICNIC, DATE |
| DAY-PK-002 | PICNIC, DATE |
| DAY-PK-003 | PICNIC, DATE, BEACH |
| DAY-PK-004 | PICNIC, BEACH |
| DAY-PK-005 | PICNIC, BEACH |

Quy tắc sử dụng danh mục trong Kit Builder được mô tả tại [KIT-RULES-PROPOSAL.md](KIT-RULES-PROPOSAL.md).

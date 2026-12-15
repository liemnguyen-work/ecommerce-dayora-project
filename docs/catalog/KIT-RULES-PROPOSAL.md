
---
tags: [catalog, kit-builder]
---

# KIT-RULES-PROPOSAL — RuleSet v1 trong seed
PM Liêm + BD2 Châu đề xuất theo D01 trong [DECISIONS](../DECISIONS.md).
Tài liệu này đồng bộ dữ liệu RuleSet v1 hiện tại theo PRJ-P6-BD2-3.3, không đề xuất thay đổi quy tắc mới.

Nguồn dữ liệu:

- `apps/api/prisma/kit-rules-v1.ts`.
- Hàm `seedRuleSet()` trong `apps/api/prisma/seed.ts`.
- Danh mục SKU tại [SKU-INVENTORY.md](SKU-INVENTORY.md).

## 1. Tổng quan RuleSet v1

Seed khởi tạo RuleSet phiên bản 1 với trạng thái `PUBLISHED` khi có Admin phục vụ việc seed và chưa tồn tại RuleSet v1.

Các quy tắc trong tài liệu phản ánh dữ liệu khởi tạo từ `kit-rules-v1.ts`. Nếu RuleSet v1 đã tồn tại và thỏa điều kiện kiểm tra của seed, bản ghi được giữ nguyên. Nội dung RuleSet đang lưu trong database cần được kiểm tra riêng.
RuleSet gồm 21 quy tắc, phân bổ cho ba tình huống PICNIC, DATE và BEACH.

| Tình huống | Thiết yếu | Tùy chọn | Tổng quy tắc |
|---|---:|---:|---:|
| PICNIC | 5 | 2 | 7 |
| DATE | 4 | 3 | 7 |
| BEACH | 4 | 3 | 7 |
| Tổng | 13 | 8 | 21 |

## 2. Quy ước

- `essential = true`: thiết yếu.
- `essential = false`: tùy chọn.
- `mode = shared`: dùng chung.
- `mode = per_person`: theo người.
- `perPerson`: định mức trên mỗi người theo đơn vị của quy tắc.
- `unit`: đơn vị nhu cầu của quy tắc, có thể khác đơn vị bán của SKU.
- `capacityPeople`: sức chứa theo số người của SKU.
- `unitQty`: số lượng trong một đơn vị bán của SKU.

Định mức không đồng nghĩa với số lượng SKU phải mua. Ví dụ, một cuộn túi rác có thể chứa nhiều túi rời.

## 3. Quy tắc theo tình huống

### PICNIC

| Công dụng (`useType`) | Thiết yếu / tùy chọn | Theo người / dùng chung (`mode`) | Định mức (`perPerson`) | Đơn vị (`unit`) | Ghi chú |
|---|---|---|---:|---|---|
| seating | Thiết yếu | shared | 1 | người được đáp ứng | Đáp ứng sức chứa chỗ ngồi |
| drink_personal | Thiết yếu | per_person | 1 | bình | Một bình mỗi người |
| food_container | Thiết yếu | per_person | 1 | hộp | Một hộp mỗi người |
| utensils | Tùy chọn | per_person | 1 | bộ | Một bộ mỗi người |
| drink_cup | Tùy chọn | per_person | 1 | ly | Một ly mỗi người |
| tissue | Thiết yếu | per_person | 5 | tờ | Năm tờ mỗi người |
| trash_bag | Thiết yếu | per_person | 1 | túi rời | Một túi rời mỗi người |

### DATE

| Công dụng (`useType`) | Thiết yếu / tùy chọn | Theo người / dùng chung (`mode`) | Định mức (`perPerson`) | Đơn vị (`unit`) | Ghi chú |
|---|---|---|---:|---|---|
| seating | Thiết yếu | shared | 1 | người được đáp ứng | Đáp ứng sức chứa chỗ ngồi |
| drink_personal | Thiết yếu | per_person | 1 | bình | Một bình mỗi người |
| food_container | Tùy chọn | per_person | 1 | hộp | Một hộp mỗi người |
| utensils | Tùy chọn | per_person | 1 | bộ | Một bộ mỗi người |
| drink_cup | Tùy chọn | per_person | 1 | ly | Một ly mỗi người |
| tissue | Thiết yếu | per_person | 5 | tờ | Năm tờ mỗi người |
| trash_bag | Thiết yếu | per_person | 1 | túi rời | Một túi rời mỗi người |

### BEACH

| Công dụng (`useType`) | Thiết yếu / tùy chọn | Theo người / dùng chung (`mode`) | Định mức (`perPerson`) | Đơn vị (`unit`) | Ghi chú |
|---|---|---|---:|---|---|
| seating | Thiết yếu | shared | 1 | người được đáp ứng | Đáp ứng sức chứa chỗ ngồi |
| drink_personal | Thiết yếu | per_person | 1 | bình | Một bình mỗi người |
| food_container | Tùy chọn | per_person | 1 | hộp | Một hộp mỗi người |
| utensils | Tùy chọn | per_person | 1 | bộ | Một bộ mỗi người |
| drink_cup | Tùy chọn | per_person | 1 | ly | Một ly mỗi người |
| tissue | Thiết yếu | per_person | 10 | tờ | Mười tờ mỗi người |
| trash_bag | Thiết yếu | per_person | 1 | túi rời | Một túi rời mỗi người |

## 4. Đối chiếu SKU theo quy tắc

Các bảng dưới đây liệt kê SKU trong danh mục seed có `useType` và tình huống Product tương ứng với từng quy tắc.

Danh sách này phản ánh dữ liệu khởi tạo, chưa xét điều kiện tồn kho, giá hiện tại hoặc các điều kiện lựa chọn SKU khác tại thời điểm gọi API.

### PICNIC

| useType | Nhóm | SKU phù hợp trong seed |
|---|---|---|
| seating | TM | DAY-TM-001, DAY-TM-002, DAY-TM-003, DAY-TM-004, DAY-TM-005 |
| drink_personal | BL | DAY-BL-001, DAY-BL-004 |
| food_container | HD | DAY-HD-001, DAY-HD-002, DAY-HD-003, DAY-HD-004, DAY-HD-005 |
| utensils | PK | DAY-PK-002 |
| drink_cup | BL | DAY-BL-002, DAY-BL-005 |
| tissue | VS | DAY-VS-002 |
| trash_bag | VS | DAY-VS-001, DAY-VS-004 |

### DATE

| useType | Nhóm | SKU phù hợp trong seed |
|---|---|---|
| seating | TM | DAY-TM-001 |
| drink_personal | BL | DAY-BL-001 |
| food_container | HD | DAY-HD-001, DAY-HD-002, DAY-HD-004, DAY-HD-005 |
| utensils | PK | DAY-PK-002 |
| drink_cup | BL | DAY-BL-002, DAY-BL-005 |
| tissue | VS | DAY-VS-002 |
| trash_bag | VS | DAY-VS-001 |

### BEACH

| useType | Nhóm | SKU phù hợp trong seed |
|---|---|---|
| seating | TM | DAY-TM-001, DAY-TM-002, DAY-TM-003, DAY-TM-004, DAY-TM-005 |
| drink_personal | BL | DAY-BL-001, DAY-BL-003, DAY-BL-004 |
| food_container | HD | DAY-HD-003 |
| utensils | PK | Không có SKU được gán BEACH |
| drink_cup | BL | Không có SKU được gán BEACH |
| tissue | VS | DAY-VS-002 |
| trash_bag | VS | DAY-VS-001, DAY-VS-004 |

Hai quy tắc `utensils` và `drink_cup` của BEACH là tùy chọn và hiện không có SKU tương ứng trong danh mục seed.

Tất cả 13 quy tắc thiết yếu đều có ít nhất một SKU khớp `useType` và tình huống trong dữ liệu seed.

## 5. Sức chứa và giá của SKU dùng chung

| Mã SKU | Nhóm | useType | capacityPeople | Giá seed (VNĐ) |
|---|---|---|---:|---:|
| DAY-TM-001 | TM | seating | 2 | 149000 |
| DAY-TM-002 | TM | seating | 4 | 229000 |
| DAY-TM-003 | TM | seating | 6 | 319000 |
| DAY-TM-004 | TM | seating | 1 | 89000 |
| DAY-TM-005 | TM | seating | 4 | 229000 |

## 6. Quy cách và giá SKU vệ sinh

| Mã SKU | Nhóm | useType | unitQty | Giá seed (VNĐ) |
|---|---|---|---:|---:|
| DAY-VS-001 | VS | trash_bag | 20 | 29000 |
| DAY-VS-002 | VS | tissue | 100 | 19000 |
| DAY-VS-004 | VS | trash_bag | 15 | 39000 |

Giá và thông số của các SKU còn lại xem tại [SKU-INVENTORY.md](SKU-INVENTORY.md).

## 7. Phạm vi RuleSet v1

Các công dụng `cooler`, `cleaning`, `used_items`, `carry` và `mat_accessory` có trong danh mục SKU nhưng chưa có quy tắc riêng trong RuleSet v1 hiện tại.

Không bổ sung quy tắc mới trong bước đồng bộ tài liệu này.

Quy tắc R01–R07: tham chiếu `REQUIREMENTS.md` (FR06–FR08, FR16).

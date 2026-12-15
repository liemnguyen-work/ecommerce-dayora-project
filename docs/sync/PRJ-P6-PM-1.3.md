---
tags: [sync, P6, verification]
---
# PRJ-P6-PM-1.3 — Đối chiếu 5 mã

Đối chiếu trực tiếp ngày 2026-12-11T04:37:51.683+07:00; chỉ đọc GitHub, không đổi issue/Project. Bước .2 đã có bằng chứng trong [biên bản áp dụng](PRJ-P6-PM-1.2.md).

## Bảng 5 dòng để nộp

| Mã | Issue repo nhóm | Người làm | Trạng thái |
|---|---|---|---|
| PRJ-P6-FD1-6 | [#828](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/828) | Thành (FD1) | OPEN |
| PRJ-P6-FD2-4 | [#830](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/830) | Phúc (FD2) | OPEN |
| PRJ-P6-BD1-5 | [#824](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/824) | Hoàn (BD1) | CLOSED |
| PRJ-P6-BD2-2 | [#826](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/826) | Châu (BD2) * | OPEN |
| PRJ-P6-QA-2 | [#816](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/816) | Ngọc (QA) | OPEN |

* Châu: phân công task ghi **BD2 Châu**, khớp [ROLES](../ROLES.md). Tuy nhiên, assignees đang trống ở cả hai bảng. Kiểm tra khả năng gán `nbchau571` trong repo nhóm trả HTTP 404; chỉ kết luận hiện chưa gán được, không suy nguyên nhân. Cột người làm ghi theo phân công, không có nghĩa tài khoản đã được gán.

## Cách đối chiếu và kết quả

- Đọc đúng năm issue, kiểm mã task và marker định danh để tránh nhầm task cha với task con hoặc issue trùng mã.
- Người làm: lấy dòng phân công trong task và đối chiếu ROLES; không suy từ tác giả issue/commit.
- Trạng thái: 5/5 khớp. Assignee API hai bảng bằng nhau 5/5; trong đó bốn dòng đã có đúng tài khoản, một dòng Châu để trống ở cả hai.
- Không tự gán người khác thay Châu, không ghi tài khoản chưa gán thành đã gán; không thay trạng thái chỉ để làm bảng khớp.
- Trạng thái ghi đúng tại mốc kiểm tra; OPEN/CLOSED không tự là kết quả nghiệm thu code.
- [JSON bằng chứng](PRJ-P6-PM-1.3.json) lưu trường đã đối chiếu và ghi chú assignee.

## Bàn giao

Liêm sao chép bảng cùng ghi chú Châu và link commit của bước này để tự nộp. Chưa đăng bảng vào task hoặc đóng task trong lượt này. Bước .4 chưa thực hiện.

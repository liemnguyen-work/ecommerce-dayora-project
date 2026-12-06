# PRJ-P5-PD-1.4 — Kiểm tra kiến thức

**Người thực hiện task:** Trần Gia Đạt (PD Đạt)  
**Trạng thái:** Bản ôn tập có AI hỗ trợ, dựa trên công việc đã thực hiện trong PR #759. Phần tự trả lời và hỏi đáp với reviewer sẽ bổ sung sau.

- [X] **Bước 1 — Đo tương phản.** Đo từng cặp màu chữ và nền để biết chữ có dễ đọc ở vị trí sử dụng hay không. Nếu bỏ bước đo, trang vẫn chạy nhưng nhóm thiếu số liệu để phát hiện chữ khó đọc, đặc biệt trên vùng sáng của ảnh hero.
- [X] **Bước 2 — Đối chiếu WCAG 2.1 AA.** So số đo với ngưỡng phù hợp cho chữ thường hoặc chữ lớn để quyết định cặp nào cần chỉnh. Ví dụ, chữ `butter` trên nền `paper` chỉ đạt 1,65:1. Nếu bỏ bước này, nhóm có số đo nhưng chưa biết cặp nào đạt yêu cầu.
- [X] **Bước 3 — Kiểm kê nguồn tài nguyên.** Ghi nguồn, công cụ tạo và quyền sử dụng để nhóm tra cứu được khi cần dùng lại hoặc thay ảnh. Nếu bỏ bước này, ảnh vẫn hiển thị nhưng nhóm thiếu minh chứng khi kiểm tra nguồn và quyền sử dụng.
- [X] **Chỗ khó nhất — Xử lý dấu sao trên ảnh hero.** Bản đầu đặt một nhãn chữ đè lên dấu sao. Khi chạy DAYORA local, Đạt thấy nhãn trông thô và góp ý chỉnh lại. Bản sau dùng lớp phủ hòa với nền cỏ, giữ nguyên ảnh gốc. Đạt chạy lại web và xác nhận góc ảnh hiển thị ổn sau intro.

## Minh chứng

- [Bảng đo và đánh giá tương phản](../../../../design/CONTRAST-AUDIT.md)
- [Danh mục nguồn tài nguyên](../../../SOURCE-INVENTORY.md)
- [Commit triển khai `978dd03`](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/978dd03)
- [PR #759](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/759)
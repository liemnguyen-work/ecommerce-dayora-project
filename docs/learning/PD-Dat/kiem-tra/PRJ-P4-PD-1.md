# PRJ-P4-PD-1.4 — Kiểm tra kiến thức Kit Builder

**Người thực hiện task:** Trần Gia Đạt (PD Đạt)  
**Trạng thái:** Đã trả lời sau kết quả nghiệm thu
- [X] **Bước 1 — Khảo sát và đối chiếu giao diện.** Xem luồng `/tao-bo` để kiểm tra người dùng có hiểu thông tin và nút thao tác ở từng bước không. Nếu bỏ qua, nhóm dễ bỏ sót chữ `seating` và nút **Chọn món** vẫn hiện khi thảm đã đủ chỗ.
- [X] **Bước 2 — Thử với hai người dùng.** Kiểm tra xem người ngoài nhóm có tự đi hết luồng tạo bộ và thêm vào giỏ không. Cả hai đều hoàn thành. Nếu bỏ bước này, nhóm chỉ có kết quả tự kiểm thử của người đã quen giao diện.
- [X] **Bước 3 — Xếp ưu tiên cải tiến.** Chuyển quan sát thành việc cụ thể để nhóm biết nên sửa gì trước. Dòng thảm đã đủ nhưng vẫn mời chọn món được ưu tiên cao hơn tiêu đề **Tạm tính** bị chìm vì có thể khiến người dùng tưởng phải mua thêm.
- [X] **Chỗ khó nhất — Chạy Kit Builder trên local.** Trang `/tao-bo` mở được nhưng bấm tạo bộ lại báo `Cannot POST /api/kits/build`. Đạt ghép nhánh backend có tuyến này vào nhánh thử local, chạy lại API rồi xác nhận tạo bộ và thêm vào giỏ thành công.

## Minh chứng

- [Báo cáo Kit Builder](../../../report/ux/P4-kit.md)
- [PR #761](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/761)
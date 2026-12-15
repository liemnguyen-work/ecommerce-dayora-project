---
tags: [sync, P6, applied]
---
# PRJ-P6-PM-1.2 — Đồng bộ thật và gắn Project

**Đã áp dụng và hậu kiểm đạt** lúc 2026-12-11T04:17:56.676+07:00.

- Repo nhóm: `liemnguyen-work/ecommerce-dayora-project`; nhánh `prj/p6-pm-1`.
- Project: [DAYORA - Quản lý Tiến độ Đồ án, số 1](https://github.com/users/liemnguyen-work/projects/1). Dùng Project sẵn có.
- Lệnh áp dụng: `node mirror-issues.mjs --apply --project 1 --owner liemnguyen-work`.
- Kiểm tra lại: `node mirror-issues.mjs`, không --apply, exit 0. Script và cấu hình quản trị giữ ngoài repo.

## Kết quả cuối

> SẼ: tạo 0, đóng 0, mở lại 0

| Nội dung hậu kiểm | Kết quả |
|---|---:|
| Issue trong bảng việc / issue nhóm ghép đúng định danh | 739 / 739 |
| Issue nhóm khác nhau | 739 |
| Mã task khác nhau | 737 |
| CLOSED / Done | 628 |
| OPEN / Todo | 111 |
| Issue mới so với snapshot trước | 169 |
| Chênh lệch metadata, cha–con, Project, nhãn/milestone | 0 |
| Lệch trạng thái hoặc lý do đóng | 0 |

Đã đọc lại độc lập từng marker, trạng thái và thẻ Project trên GitHub. [JSON bằng chứng](PRJ-P6-PM-1.2.json) có manifest toàn bộ issue và hash script. Kết quả là snapshot tại mốc trên; thay đổi bảng việc sau đó cần một lượt đồng bộ mới.

## Xử lý mã trùng

Giữ mã task; dùng định danh từng issue để ghép, không chọn một bản theo thứ tự danh sách hoặc gộp hai việc khác trạng thái.

| Mã task | Issue nhóm | Trạng thái | Project |
|---|---|---|---|
| FIX-P0-DO | [#163](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/163) | CLOSED | Done |
| FIX-P0-DO | [#166](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/166) | CLOSED | Done |
| PRJ-P3-PM-CONTRACT | [#977](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/977) | CLOSED | Done |
| PRJ-P3-PM-CONTRACT | [#978](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/978) | OPEN | Todo |

## Kiểm tra và cách khôi phục

- 13/13 fixture test đạt: marker cho mã trùng, fallback duy nhất, từ chối ghép mơ hồ/marker trùng, giữ tiến độ của issue mở.
- Audit ghi 498 lượt đóng, 1 lượt mở lại và 155 cập nhật metadata. Tổng đóng gồm cả issue mới cần mang trạng thái đóng, nên khác số đóng của dry-run gốc ở bước .1.
- Bổ sung 117 liên kết cha–con. Thẻ Project được thêm khi tạo issue, qua workflow sẵn có hoặc bước gắn bù; hậu kiểm không còn thiếu thẻ/sai trạng thái.
- Hai lỗi HTTP 502 ở giai đoạn tạo được khôi phục bằng đọc lại định danh và tạo từng issue. Có 8 bản bị ngắt phản hồi đã xác minh lại bằng số issue trước/sau; không tạo thêm bản trùng.
- Lượt gửi trường API chưa hỗ trợ bị từ chối trước khi đổi trạng thái. Đã xác minh schema thực tế và dùng closeIssue/reopenIssue để hoàn tất.
- Sửa riêng năm lý do đóng có từ trước sang đúng trạng thái không thực hiện; hậu kiểm đã khớp.
- Không đưa thông tin quản trị riêng, đường dẫn ngoài phạm vi hoặc khóa vào issue mới/bằng chứng. Giữ nhãn có sẵn, bổ sung nhãn thiếu; không đổi quyền hoặc độ hiển thị Project.
- Không sửa app, database QA hoặc cấu hình triển khai. Issue đóng theo bảng việc không thay thế bằng chứng kiểm thử chức năng.

## Bàn giao

Liêm dùng link commit của bước này để tự nộp. Chưa thực hiện bước .3 (bảng đối chiếu năm mã) hoặc .4 trong biên bản này.

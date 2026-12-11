---
tags: [sync, P6, dry-run]
---
# PRJ-P6-PM-1.1 — Chạy thử đồng bộ issue

- Thời gian ghi nhận: 2026-12-11T03:14:06.615+07:00.
- Repo nhóm: `liemnguyen-work/ecommerce-dayora-project`; nhánh `prj/p6-pm-1`.
- Tài khoản đã kiểm tra: `liemnguyen-work` có quyền `ADMIN`; gh auth có quyền repo/project.
- Lệnh đã chạy: `node mirror-issues.mjs`, **không có --apply**, exit 0.
- Bản script lấy theo hướng dẫn SYNC-MIRROR-PM và lưu ngoài repo; cú pháp `node --check` đạt. SHA-256: `ae5490feddf1fb11167d36e4f4b026c3e814f09e82b3d195f6810a8fb41ec0cd`.
- Thông tin hành chính của nguồn và script không đưa vào commit. [Issue theo dõi trong repo nhóm](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/644).

## Tổng kết nguyên văn

> SẼ: tạo 169, đóng 427, mở lại 1 (trên 739 issue nguồn)

Có **134 mã P6 mới cần tạo**, gồm **21 task cha** và **113 task con**. Kết quả chi tiết ở [JSON](PRJ-P6-PM-1.1.json). Đây là danh sách đề xuất; chưa có hành động ghi GitHub.

**Cần đối chiếu trước bước .2:** danh sách tạo có 169 lượt nhưng chỉ 168 mã khác nhau; mã PRJ-P3-PM-CONTRACT xuất hiện hai lần. Tổng kết ở trên giữ nguyên đầu ra script. Danh sách 134 mã P6 không trùng; chưa xử lý định danh hoặc áp thay đổi GitHub.

## Mã task cha P6 còn thiếu

- `PRJ-P6-DO-2`
- `PRJ-P6-PM-1`
- `PRJ-P6-PM-2`
- `PRJ-P6-PD-1`
- `PRJ-P6-DO-3`
- `PRJ-P6-QA-2`
- `PRJ-P6-FD1-3`
- `PRJ-P6-BD1-4`
- `PRJ-P6-BD2-1`
- `PRJ-P6-FD1-4`
- `PRJ-P6-FD1-5`
- `PRJ-P6-FD2-3`
- `PRJ-P6-BD1-5`
- `PRJ-P6-BD1-6`
- `PRJ-P6-BD2-2`
- `PRJ-P6-BD2-3`
- `PRJ-P6-FD1-6`
- `PRJ-P6-FD1-7`
- `PRJ-P6-FD2-4`
- `PRJ-P6-FD2-5`
- `PRJ-P6-FD2-6`

## Mã task con P6 còn thiếu

- `PRJ-P6-QA-1.6`
- `PRJ-P6-DO-2.1`
- `PRJ-P6-DO-2.2`
- `PRJ-P6-DO-2.3`
- `PRJ-P6-DO-2.4`
- `PRJ-P6-DO-2.5`
- `PRJ-P6-PM-1.1`
- `PRJ-P6-PM-1.2`
- `PRJ-P6-PM-1.3`
- `PRJ-P6-PM-1.4`
- `PRJ-P6-PM-2.1`
- `PRJ-P6-PM-2.2`
- `PRJ-P6-PM-2.3`
- `PRJ-P6-PM-2.4`
- `PRJ-P6-PM-2.5`
- `PRJ-P6-PM-2.6`
- `PRJ-P6-PD-1.1`
- `PRJ-P6-PD-1.2`
- `PRJ-P6-PD-1.3`
- `PRJ-P6-PD-1.4`
- `PRJ-P6-DO-3.1`
- `PRJ-P6-DO-3.2`
- `PRJ-P6-DO-3.3`
- `PRJ-P6-DO-3.4`
- `PRJ-P6-DO-3.5`
- `PRJ-P6-QA-2.1`
- `PRJ-P6-QA-2.2`
- `PRJ-P6-QA-2.3`
- `PRJ-P6-QA-2.4`
- `PRJ-P6-QA-2.5`
- `PRJ-P6-PD-1.5`
- `PRJ-P6-FD1-3.1`
- `PRJ-P6-FD1-3.2`
- `PRJ-P6-FD1-3.3`
- `PRJ-P6-FD1-3.4`
- `PRJ-P6-FD1-3.5`
- `PRJ-P6-FD1-3.6`
- `PRJ-P6-FD1-3.7`
- `PRJ-P6-BD1-4.1`
- `PRJ-P6-BD1-4.2`
- `PRJ-P6-BD1-4.3`
- `PRJ-P6-BD1-4.4`
- `PRJ-P6-BD2-1.1`
- `PRJ-P6-BD2-1.2`
- `PRJ-P6-BD2-1.3`
- `PRJ-P6-FD1-4.1`
- `PRJ-P6-FD1-4.2`
- `PRJ-P6-FD1-4.3`
- `PRJ-P6-FD1-4.4`
- `PRJ-P6-FD1-4.5`
- `PRJ-P6-FD1-5.1`
- `PRJ-P6-FD1-5.2`
- `PRJ-P6-FD1-5.3`
- `PRJ-P6-FD1-5.4`
- `PRJ-P6-FD1-5.5`
- `PRJ-P6-FD1-5.6`
- `PRJ-P6-FD2-3.1`
- `PRJ-P6-FD2-3.2`
- `PRJ-P6-FD2-3.3`
- `PRJ-P6-FD2-3.4`
- `PRJ-P6-FD2-3.5`
- `PRJ-P6-FD2-3.6`
- `PRJ-P6-BD1-5.1`
- `PRJ-P6-BD1-5.2`
- `PRJ-P6-BD1-5.3`
- `PRJ-P6-BD1-5.4`
- `PRJ-P6-BD1-5.5`
- `PRJ-P6-BD1-6.1`
- `PRJ-P6-BD1-6.2`
- `PRJ-P6-BD1-6.3`
- `PRJ-P6-BD1-6.4`
- `PRJ-P6-BD1-6.5`
- `PRJ-P6-BD1-6.6`
- `PRJ-P6-BD2-2.1`
- `PRJ-P6-BD2-2.2`
- `PRJ-P6-BD2-2.3`
- `PRJ-P6-BD2-2.4`
- `PRJ-P6-BD2-2.5`
- `PRJ-P6-BD2-2.6`
- `PRJ-P6-BD2-3.1`
- `PRJ-P6-BD2-3.2`
- `PRJ-P6-BD2-3.3`
- `PRJ-P6-BD2-3.4`
- `PRJ-P6-FD1-6.1`
- `PRJ-P6-FD1-6.2`
- `PRJ-P6-FD1-6.3`
- `PRJ-P6-FD1-6.4`
- `PRJ-P6-FD1-6.5`
- `PRJ-P6-FD1-6.6`
- `PRJ-P6-FD1-7.1`
- `PRJ-P6-FD1-7.2`
- `PRJ-P6-FD1-7.3`
- `PRJ-P6-FD1-7.4`
- `PRJ-P6-FD1-7.5`
- `PRJ-P6-FD1-7.6`
- `PRJ-P6-FD2-4.1`
- `PRJ-P6-FD2-4.2`
- `PRJ-P6-FD2-4.3`
- `PRJ-P6-FD2-4.4`
- `PRJ-P6-FD2-4.5`
- `PRJ-P6-FD2-4.6`
- `PRJ-P6-FD2-5.1`
- `PRJ-P6-FD2-5.2`
- `PRJ-P6-FD2-5.3`
- `PRJ-P6-FD2-5.4`
- `PRJ-P6-FD2-5.5`
- `PRJ-P6-FD2-6.1`
- `PRJ-P6-FD2-6.2`
- `PRJ-P6-FD2-6.3`
- `PRJ-P6-FD2-6.4`
- `PRJ-P6-BD2-2.7`
- `PRJ-P6-FD2-4.7`
- `PRJ-P6-FD1-7.7`

## Phạm vi và giới hạn

- Chỉ bước .1: đọc hai bảng issue và in kế hoạch. Chưa tạo issue, đóng/mở issue, thêm label/milestone, tạo quan hệ cha–con hay gắn Project.
- Số “đóng” trong dry-run gốc chỉ tính issue đã tồn tại ở đích; issue mới cần tạo nhưng có trạng thái đóng sẽ phát sinh thêm lần đóng khi apply. Vì vậy không coi 427 là tổng thao tác đóng cuối cùng của một lượt apply.
- Hướng dẫn có ghi nhận mã task trùng từ lần đồng bộ trước; bản script đang ghép theo mã. Cần đối chiếu các mã trùng/định danh trước bước .2, tránh dùng kế hoạch này như xác nhận script đã xử lý đầy đủ mọi tình huống.
- Lưu kết quả để Liêm tự dán dòng tổng kết và link commit vào task. Lượt này không đăng comment/đóng task hoặc tự chuyển sang bước .2.

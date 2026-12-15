# TC-P3-24 — Hậu kiểm: đạt kỳ vọng

Ngọc chạy một POST bằng phiên Khanh Ngoc QA lúc **01:09:46 ngày 14/12/2026 (GMT+7)**. Theo kết quả và ảnh Console Ngọc gửi: DAYORA-QA SHA `8c16b3b`, HTTP **403 Forbidden**, thông báo **“Đơn hàng không đủ điều kiện đánh giá”**, count/average của X trước–sau **0/0**, `matchesExpected: true`. Không phát lại POST khi hậu kiểm.

Liêm/Codex chạy SELECT thực tế trên Supabase **DAYORA-QA**, project `vbmyfthknztcdfhvkkrj`, lúc **01:14:51.490156 ngày 14/12/2026 (GMT+7)**. Đối chiếu mốc trước **00:23:04.100448** cùng ngày:

| Số liệu DB | Trước | Sau |
| --- | ---: | ---: |
| Review của sản phẩm X — DAY-BL-004 | 0 | 0 |
| Average của X (không có review được chuẩn hóa về 0) | 0 | 0 |
| Review X của tài khoản đặt đơn | 0 | 0 |
| Review X gắn với đơn thử | 0 | 0 |
| Tổng bản ghi bảng Review | 7 | 7 |

Hash nội dung toàn bảng Review trước–sau cùng là `ae9db181582dacaf317f9c63bb6dfe90`.

Đơn mã `4668e6c7-0ac1-4912-b5ca-b7400dd7083d` (ID nội bộ `bec8dc95-923c-4665-b070-149b4521ac27`) vẫn COMPLETED / PAID / DELIVERED, chỉ có 2 DAY-GN-003. Toàn bộ lịch sử đơn của chủ đơn vẫn không có sản phẩm X. Product ID X: `0fa2c0e4-1881-4fb1-8281-ede0947faa3e`.

Kết luận: không tạo bản ghi đánh giá cho X; phản hồi API Ngọc ghi nhận và hậu kiểm DB đáp ứng kỳ vọng TC-P3-24. Ngọc có thể dùng minh chứng này để chốt Pass trong tài liệu kiểm thử của mình.

Minh chứng: `db-before.json`, `db-after.json`, `verify-db.sql`, `ngoc-result-summary.json` và hai ảnh Console Ngọc cung cấp. Bản tóm tắt kết quả Ngọc được ghi rõ nguồn, không thay cho JSON RESULT gốc. Không sửa TEST-CASES.md của Ngọc, không ghi DB, không commit/push.

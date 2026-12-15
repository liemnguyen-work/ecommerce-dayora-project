# Dùng Codex trong repo DAYORA

Nhóm sử dụng Codex để hỗ trợ đồ án. Mở đúng thư mục repo hoặc worktree của task để nạp [AGENTS.md](../AGENTS.md). Mã khách hàng và quản trị ở `apps/web/`; máy chủ ở `apps/api/`. Xem [PROJECT](../PROJECT.md), [SETUP](SETUP.md), [ROADMAP](ROADMAP.md) và hướng dẫn của vai trò trong `phases/` trước khi làm.

## Mở phiên

Nêu tên thành viên, mã task/Issue, nhánh và phạm vi. Ví dụ: “Mình là [tên], làm [mã task]. Đọc AGENTS.md, tài liệu task và quy tắc log; kiểm tra hiện trạng rồi thực hiện đúng phạm vi đã giao.” Không gán đóng góp chỉ theo tài khoản Git.

Kiểm tra working tree trước khi sửa. Giữ thay đổi của người khác; không tự stash, reset, restore, force push hoặc đổi chính sách nghiệp vụ. Nếu yêu cầu đã xác nhận phương án và phạm vi, làm trong phạm vi đó; báo khi phát sinh phần ngoài yêu cầu.

## Làm việc và tự kiểm tra

1. Đọc yêu cầu và code liên quan, chỉ rõ file được sửa và cách kiểm tra.
2. Kiểm tra đầu ra Codex, hiểu và giải thích được phần mình sử dụng. Không coi code đã có là đã nghiệm thu.
3. Chạy các kiểm tra phù hợp với task: lint, build, test API hoặc ca tay. Giao diện cần kiểm trên desktop 1366 px và mobile 390 px; lưu minh chứng có thời gian/commit.
4. Bảo vệ dữ liệu: không dán `.env`, mật khẩu, token, khóa hoặc dữ liệu người dùng thật vào prompt hay log. Không tự chạy migration/seed trên database dùng chung.
5. Nối mục vào log cá nhân theo [quy tắc](ai-logs/ai-logging-rules.md) và [mẫu](ai-logs/TEMPLATE.md), đủ bảy trường, ghi đúng phần đã làm và giới hạn. Log cũ chỉ nối thêm.
6. Thành viên xem diff và kết quả trước commit/push. Codex không tự đưa thay đổi lên kho chung khi chưa được cho phép.

## Review và bàn giao

Dùng [mẫu task](../tasks/TASK-TEMPLATE.md) và [mẫu review](../reviews/REVIEW-TEMPLATE.md). Bàn giao gồm file sửa, kết quả kiểm tra, rủi ro còn lại, log đã nối và trạng thái chờ thành viên xem lại. Các file trong `plan/` có thể dùng để ghi bước tiếp theo; không phải lịch sử minh chứng thay cho Git hoặc nhật ký AI.

Các lệnh và hướng dẫn công cụ dành cho bài tập cũ đã [lưu riêng](history/HOMEWORK-ARCHIVE.md). Không chạy bộ kiểm tra bài tập cũ cho bản phát hành đồ án.

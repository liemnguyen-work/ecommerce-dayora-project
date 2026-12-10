---
description: Mở phiên DAYORA theo task, phase và nhánh đang làm
argument-hint: <tên> <mã task hoặc phạm vi công việc>
---
Mình là thành viên DAYORA, thông tin: $ARGUMENTS

1. Đọc `AGENTS.md`, `PROJECT.md`, `docs/ai-logs/ai-logging-rules.md` và `docs/ai-logs/TEMPLATE.md`. Dùng thông tin tên/task đã được xác nhận trong phiên; chỉ hỏi nếu thực sự còn thiếu, không suy tên từ tài khoản Git.
2. Xác định task, phase, nhánh và tiêu chí xong từ yêu cầu hiện tại; đối chiếu `docs/ROADMAP.md`, `docs/PROGRESS.md` và hướng dẫn đúng vai trong `phases/`. Repo hiện có `apps/web/` và `apps/api/`; không mặc định mọi công việc là bài tập Buổi 2.
3. Đọc thêm AGENTS gần nhất của thư mục được sửa. Nếu task ở `session2/`, đọc `session2/AGENTS.md` và `docs/SESSION2-GUIDE.md`; nếu ở `session3/`, đọc `session3/AGENTS.md`. Các giới hạn bài tập chỉ áp dụng trong thư mục tương ứng.
4. Chạy `git status --short` và `git branch --show-current`. Giữ thay đổi cá nhân hiện có. Dùng nhánh task đã chỉ định; nếu chưa có, tạo nhánh phù hợp sau khi kiểm tra base và trạng thái làm việc. Không ép về một mẫu nhánh bài tập cho task đồ án, không tự reset/stash hoặc chuyển nhánh làm mất việc.
5. Trả lời ngắn: việc cần làm, file được sửa, phụ thuộc đã/chưa có bằng chứng, cách kiểm tra và dấu hiệu xong. Nếu phương án/phạm vi đã được người dùng xác nhận, tiến hành phần đã được giao; chỉ hỏi thêm khi thiếu thông tin cần thiết hoặc phát sinh ngoài phạm vi.
6. Đối chiếu nguồn thật trước khi ghi trạng thái. Sau công việc đáng kể, nối mục thực tế vào `docs/ai-logs/<tên>.md` theo quy tắc; không sửa mục cũ hoặc ghi trước kết quả chưa chạy. Commit/push theo quyền đã có trong phiên, mỗi subtask một commit khi task yêu cầu.

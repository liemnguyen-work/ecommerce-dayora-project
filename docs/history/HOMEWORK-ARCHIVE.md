# Bài tập và cấu hình công cụ đã lưu riêng

Theo yêu cầu của Liêm ngày 11/12/2026, phiên bản hiện hành tập trung vào đồ án DAYORA và Codex. Bài tập Buổi 2–3 và cấu hình Claude Code được lưu riêng trước khi bỏ khỏi cây làm việc. Mốc nguồn là `7b9e2eae28b0ef88d02b7da28d391902e7c5d00a`; lịch sử Git không bị viết lại.

## Tìm lại nội dung

- [Buổi 2](https://github.com/liemnguyen-work/ecommerce-dayora-project/tree/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/session2) và [Buổi 3](https://github.com/liemnguyen-work/ecommerce-dayora-project/tree/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/session3): mã, tài nguyên và minh chứng tại commit nguồn.
- [Hướng dẫn Buổi 2](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/docs/SESSION2-GUIDE.md) và [sổ bài tập](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/docs/ASSIGNMENTS.md).
- [Bộ kiểm tra Buổi 2](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/tools/check-session2.py) và [workflow cũ](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/.github/workflows/check-session2.yml).
- [Cấu hình Claude Code](https://github.com/liemnguyen-work/ecommerce-dayora-project/tree/7b9e2eae28b0ef88d02b7da28d391902e7c5d00a/.claude) tại cùng commit, chỉ để tham khảo lịch sử.

Một bản ZIP đã được tạo ngoài repo và đối chiếu từng tệp trước khi xóa. Tên bản lưu: `dayora-bai-tap-va-claude-20261211-145739.zip`. Liêm giữ bản lưu trên máy; đây không phải link Drive hay bản sao đã công bố cho cả nhóm.

## Task và minh chứng

Các dòng `HW-*`, phụ thuộc, số liệu đóng góp, ảnh trước/sau và nhật ký AI cũ được giữ để truy vết. Chúng không phải yêu cầu phát hành hoặc yêu cầu chạy lại bài tập trong phiên bản hiện hành. Không suy trạng thái hoàn thành từ việc chuyển nơi lưu. Các tham chiếu trong nhật ký, snapshot, dữ liệu máy đọc và mã chú thích lịch sử được giữ nguyên có chủ đích.

ROADMAP vẫn giữ hai loại mã để các script đọc được đủ 88 task nguồn, gồm 78 task đồ án và 10 task bài tập lịch sử. Không tạo lại issue bài tập, không sửa phụ thuộc hay kết quả đóng góp chỉ vì dọn repo. Khi cần đối chiếu hướng dẫn cũ, dùng các link gắn commit trên.

## Ảnh hưởng triển khai

GitHub Pages được đọc ngày 11/12/2026: nguồn `main`, thư mục `/`, kiểu `legacy`. Sau khi thay đổi này được đưa lên main và Pages cập nhật, các URL bài tập cũ dưới `/session2/` và `/session3/` có thể không còn hoạt động. Link gắn commit vẫn dùng để đọc mã; không thay thế một website demo chạy được. Chưa tạo website lưu trữ thay thế hoặc đổi cấu hình Pages.

Cấu hình bảo vệ main được đọc qua GitHub CLI: required status check là `check`; không thấy yêu cầu `check-session2`. Không thay đổi thiết lập bảo vệ nhánh. CI đồ án và kiểm tra hợp đồng vẫn được giữ.

Mã ứng dụng, cấu hình triển khai Vercel/Render, schema, migration, dữ liệu và tài nguyên website được giữ nguyên. Nhật ký AI chỉ được nối thêm mục về đợt dọn; không chỉnh nội dung cũ.

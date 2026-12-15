# Nội dung bổ sung Chương 3 — Trải nghiệm tạo bộ bằng AI

Đây là nội dung về mã nguồn trên nhánh feat/kit-ai-experience-20261215. Chỉ dùng ảnh bản local có ghi rõ nguồn trước khi nhánh được tích hợp và triển khai. Không thay các minh chứng và mốc lịch sử của Chương 3 trước đó.

## Gợi ý chèn sau phần mô tả nhập nhu cầu bằng AI

Trợ lý AI hỗ trợ cập nhật nhu cầu theo thông tin chuyến đi hiện tại. Khi khách thay đổi số người hoặc ngân sách, hệ thống chỉ cập nhật nội dung được yêu cầu và giữ các dữ liệu còn lại. Đối với thông tin chưa rõ, giao diện yêu cầu bổ sung trước khi tạo bộ. Trợ lý và biểu mẫu được bố trí gọn ở cột trái, danh sách sản phẩm ở giữa và tổng chi phí ở bên phải. Người dùng mở bản tóm tắt khi cần, chuyển tới trường cần chỉnh hoặc bắt đầu chuyến đi mới. Trên điện thoại, các thành phần được sắp xếp theo một cột.

| Thành phần | Hành vi sau điều chỉnh |
| --- | --- |
| Phân tích mô tả | Nhận mô tả cùng ngữ cảnh, kiểm tra và hợp nhất thay đổi |
| Bổ sung thông tin | Hỏi chuyến đi, số người, số lượng và sức chứa còn thiếu |
| Tóm tắt nhu cầu | Mở theo yêu cầu, có nút chỉnh từng nhóm thông tin và làm mới chuyến đi |
| Giải thích kết quả | Phân biệt vật dụng đã mang đủ với hạng mục chưa chọn mua |

Backend tiếp tục tính bộ theo quy tắc được phát hành, giá và tồn kho khả dụng. Dữ liệu AI chỉ mô tả nhu cầu, không quyết định giá hoặc trạng thái giao dịch. Khi phản hồi AI lỗi hoặc thông tin thay đổi trong lúc xử lý, giao diện giữ dữ liệu hợp lệ gần nhất và cho phép khách tiếp tục bằng biểu mẫu.

Nguồn bảng và nội dung: Nhóm tác giả tổng hợp từ KitAiPrompt.tsx, KitBuilderPage.tsx, kit-ai-context.ts và bộ kiểm tra được dẫn tại [biên bản kỹ thuật](../testing/KIT-AI-EXPERIENCE.md).

Hình nên chèn: bản tóm tắt chuyến đi và trạng thái Đã mang đủ. Hình thứ hai chỉ cần khi minh họa câu hỏi sức chứa thảm. Minh chứng local dùng API giả phải ghi rõ nguồn, không gọi là ảnh QA/production. Khi website cập nhật, thay bằng ảnh chụp bản triển khai tương ứng. Các ca kiểm tra mới được báo trong Chương 4 theo nguồn Codex tự kiểm, không ghi thành ca QA đã chạy.


Nguồn tham khảo bố cục: [Tạo bộ cho chuyến đi của website mẫu DAYORA](https://dayora-iota.vercel.app/tao-bo). Nguồn chức năng và xử lý dữ liệu là mã nguồn DAYORA hiện tại. Ảnh bản local sau chỉnh lấy tại [bộ minh chứng theo mẫu](../testing/evidence/kit-ai-reference-20261215/verification.json), không dùng lại ảnh vùng AI rộng của bản trước.


Khung nhập AI giữ tiêu đề Kể chuyến đi của bạn và thao tác Điền giúp tôi. Các thông tin mở rộng được đặt ngoài khung để duy trì bố cục gọn. Minh chứng khung mới nhất tại [desktop](../testing/evidence/kit-ai-card-20261215/desktop-1366-ai-card-after-local-mock.png) và [mobile](../testing/evidence/kit-ai-card-20261215/mobile-390-ai-card-after-local-mock.png). Nguồn: Codex chụp bản local với API và dữ liệu mô phỏng theo ảnh mẫu do PM cung cấp, chưa phải bản triển khai.

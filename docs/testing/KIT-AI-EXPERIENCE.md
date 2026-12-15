# Cải thiện trải nghiệm Kit AI — 15/12/2026

## Phạm vi và quyết định PM

Liêm giao cả bốn mục: giữ thông tin qua câu tiếp nối, hỏi lại dữ liệu thiếu, tóm tắt có thể chỉnh và giải thích vật dụng mang đủ. PM xác nhận đã review hướng cải thiện và không cần QA kiểm thử thêm đúng đợt này. Đây không phải xác nhận QA đã chạy bản mới. Quyết định không thay CI hoặc bảo vệ nhánh. [Quyết định PM](../DECISIONS.md#kit-ai-experience-20261215).

Nhánh local feat/kit-ai-experience-20261215, từ main 8b28f06. Chưa commit, push, merge hoặc triển khai. Không sửa tệp QA trong PR #766 là apps/api/src/kit/kit-ai.spec.ts và docs/ai-logs/ngoc.md. Không sửa TEST-CASES.md, engine, KitService, giỏ, checkout, SePay, quản trị, schema hoặc seed. Không thay dữ liệu QA/production.

## Hành vi đã triển khai

| Mục | Kết quả |
| --- | --- |
| Giữ ngữ cảnh | API nhận snapshot nhu cầu hiện tại, AI đề xuất thay đổi và backend hợp nhất. Chỉ thay trường được yêu cầu, giữ ngân sách và đồ mang sẵn. Có thao tác Tạo chuyến đi mới hoặc Làm mới để xóa ngữ cảnh và hủy yêu cầu đang chạy. |
| Hỏi lại | Chuyến đi, số người, số lượng và sức chứa chưa rõ được hỏi riêng. Khách có thể bấm lựa chọn hoặc nhập số, không cần gọi lại Gemini. Không build khi còn thiếu trường bắt buộc. |
| Tóm tắt | Hiển thị chuyến đi, số người, ngân sách và đồ mang sẵn. Nút Chỉnh chuyển focus tới trường tương ứng, hỗ trợ bàn phím. AI thu gọn trong cột trái theo mẫu. Bản tóm tắt chỉ mở khi khách bấm Xem thông tin đã hiểu. Trên điện thoại, form, danh sách món và tổng tiền xếp lần lượt. |
| Giải thích | Sử dụng required, owned, toBuy của backend để ghi Đã mang đủ và Không cần mua thêm. Không suy từ một ô checkbox để kết luận đã đủ. |

Lỗi AI, giới hạn lượt hoặc phản hồi không hợp lệ giữ dữ liệu cũ và cho tiếp tục bằng form. Kết quả đến trễ không ghi đè form đã sửa hoặc chuyến đi mới. Mô tả từ trang chủ trên URL vẫn được xử lý khi React chạy StrictMode. Các biện pháp giữ số người chưa chốt và số tờ khăn giấy khai rõ được áp dụng cả với context. Giá, tồn kho, định mức và ngân sách của bộ vẫn đi qua backend hiện có.

## Kiểm tra đã chạy

| Kiểm tra | Kết quả |
| --- | --- |
| Toàn bộ backend, 60 tệp | 591/591 đạt |
| Unit frontend | 29/29 đạt |
| Tương tác AI, bố cục và khung nhập theo ảnh mẫu ở 1366×900 và 390×844 | 26/26 đạt |
| Hồi quy giao diện catalog, giỏ và quản trị | 36/36 đạt |
| Lint và build cả hai ứng dụng | Đạt |
| Đối chiếu API strict-routes | 0 lỗi, 0 ghi chú |
| Tệp QA và engine/KitService được bảo vệ | Không thay đổi |

Nguồn kết quả: output lệnh tự kiểm local của Codex và [JSON kiểm tra phiên bản khung AI mới nhất](evidence/kit-ai-card-20261215/verification.json). Đây là tự kiểm kỹ thuật, không gán thành QA nghiệm thu. API/Prisma và phản hồi Gemini trong kiểm tra tự động là giả lập. Local không có GEMINI_API_KEY nên không gọi mô hình thật, externalCalls = 0. Chưa xác nhận độ chính xác của prompt với Gemini thật, dữ liệu DB thật hoặc website triển khai mới. Xem [ghi nhận mô hình](evidence/kit-ai-experience-20261215/live-model-check.json).

Lượt đầu phát hiện lỗi khởi tạo yêu cầu từ URL dưới StrictMode, đã sửa và kiểm lại đạt. Lint phát hiện đọc ref trong render, đã chuyển sang state và kiểm lại đạt. Không sửa kết quả mong đợi của test QA để đạt các kiểm tra này.

## Lệnh tái lập

- npm ci --ignore-scripts
- npm run prisma:generate -w api
- npm run test -w api
- npm run test -w web
- npm run lint --workspaces
- npm run build --workspaces
- npm run test:ui -w web -- --config playwright.kit-ai.config.ts
- npm run test:ui -w web -- tests/ui/catalog-completion.spec.ts --reporter=list
- node tools/contract-check.mjs apps/api --strict-routes

Các lệnh trên là hướng dẫn tái lập, không giao thêm task cho QA. Không chạy migration, seed hoặc gọi payment.

## Minh chứng giao diện và nguồn

- [Desktop, bố cục ba cột theo mẫu](evidence/kit-ai-reference-20261215/desktop-reference-local-mock.png).
- [Mobile, bố cục một cột](evidence/kit-ai-reference-20261215/mobile-reference-local-mock.png).
- [Desktop, mở bản tóm tắt nhu cầu](evidence/kit-ai-reference-20261215/desktop-summary-expanded-local-mock.png).
- [Mobile, hỏi bổ sung từng bước](evidence/kit-ai-reference-20261215/mobile-clarification-local-mock.png).
- [Kết quả Playwright phiên bản mới](evidence/kit-ai-reference-20261215/ui-results.json).

Ảnh và JSON của bố cục vùng AI rộng trước đó được giữ tại evidence/kit-ai-experience-20261215 như lịch sử, không dùng làm minh chứng phiên bản hiện tại.

Nguồn ảnh: Codex chụp giao diện React local bằng kiểm tra tự động, dữ liệu và API giả lập. Không phải ảnh QA hoặc production. [Nội dung bổ sung báo cáo](../report/CH3-kit-ai-experience.md).

## Tích hợp và triển khai

API text-only và ai-chat giữ nguyên. Backend ai-parse nhận context tùy chọn và trả snapshot đã hợp nhất. Backend hỗ trợ context phải được triển khai trước frontend mới để tránh lỗi whitelist của backend cũ. Không cần thư viện, biến môi trường, migration hoặc thay cấu hình proxy. Dùng cấu hình Gemini sẵn có của môi trường, không đưa khóa lên Git hoặc trình duyệt.

Nếu cần hoàn tác tính năng, hoàn tác cả frontend và phần mở rộng context cùng nhau. Không sửa bộ quy tắc, giá hoặc DB để làm kết quả minh chứng giống fixture.


## Điều chỉnh theo website mẫu sau phản hồi PM

PM không chấp nhận bố cục AI rộng ở đầu trang và yêu cầu làm theo phần Tạo bộ tại https://dayora-iota.vercel.app/tao-bo. Đã quan sát trực tiếp: AI và form ở cột trái, sản phẩm thiết yếu/tùy chọn ở giữa, tổng tiền ở phải. Lựa chọn đổi món mở ngay dưới dòng với ảnh nhỏ, giá và đánh dấu món đang chọn. Trợ lý ở mẫu có nhãn Trao đổi tiếp với AI, nhưng lần gọi thực tế trả thông báo bận, không dùng làm bằng chứng AI thật đã thành công.

Bản local được điều chỉnh theo cấu trúc đó. Giữ bốn cải thiện đã làm ở tầng xử lý. Tóm tắt thu gọn mặc định, câu hỏi bổ sung xuất hiện lần lượt, Enter gửi và Shift+Enter xuống dòng. Sau phản hồi thành công, ô nhập được làm trống để nhập yêu cầu tiếp theo. Đồ mang sẵn có phần mở/đóng để giữ form gọn, vẫn giữ số lượng và sức chứa. Nút Chỉnh đồ mang sẵn tự mở form rồi đưa focus tới phần cần sửa. Danh sách đổi món có ảnh và giá, món đang chọn không bị gửi lại, có thể đóng danh sách mà không thay bộ.

Kiểm tra mới bổ sung ba nhóm tương tác trên hai kích thước: bố cục cột/vị trí tổng tiền, mở đồ mang sẵn từ tóm tắt và chọn/đóng danh sách đổi món. Tổng 24/24 ca UI đạt. Backend không đổi so với mốc 591/591, không chạy lại chỉ vì đổi CSS/JSX. Unit web 29/29, lint/build web và contract strict đạt. Không sửa ca QA, engine hoặc dịch vụ tính bộ.

Đã mở và thử lại localhost 4180 qua Chrome. Câu đầu điền đúng 4 người, 800k, một thảm đủ 4 người và hai bình. Nhập tiếp đổi thành 6 người giữ ngân sách, form thành 6 người và 800000 đồng. Bản localhost ghi rõ AI mô phỏng, dữ liệu mẫu. Chưa thử với Gemini thật do thiếu khóa local và chưa triển khai online.

## Điều chỉnh riêng khung AI theo hai ảnh PM cung cấp

Giữ cố định nhãn Kể chuyến đi của bạn, placeholder ví dụ và nút Điền giúp tôi cả trước lẫn sau khi gửi. Khung xanh chỉ chứa tiêu đề, ô nhập, hướng dẫn, nút gửi và lỗi khi cần. Phần bổ sung hoặc tóm tắt nằm bên ngoài khung. Làm mới được chuyển vào phần tóm tắt mở rộng. Thông báo thành công vẫn được đọc qua role status nhưng không chiếm diện tích hiển thị. Nút gửi giữ màu đỏ khi ô trống và báo lỗi tại chỗ nếu mô tả dưới ba ký tự, không gọi API. Khi đang xử lý, nút bị vô hiệu hóa và đổi nhãn Đang đọc.

Căn lại tiêu đề một dòng ở cột trái hẹp và tăng chữ, ô nhập, nút trên điện thoại theo tỷ lệ ảnh mẫu. Lượt này chỉ đổi KitAiPrompt.tsx, CSS riêng và kiểm tra UI do Codex bổ sung. Không sửa KitBuilderPage, CSS bố cục, backend hoặc các phần QA đang phụ trách trong lượt chỉnh khung này.

Kết quả mới nhất: 26/26 UI, 29/29 unit web, lint/build web và diff check đạt. Kiểm tra gồm gửi tiếp vẫn giữ nhãn mẫu, xác thực mô tả trống, tóm tắt mở/đóng và làm mới khi có yêu cầu đang chờ. Đã đọc ảnh desktop/mobile trước và sau khi gửi. Các kết quả backend, catalog và quản trị trong bảng trên thuộc các lượt đã ghi trước, không chạy lại trong lượt đổi khung này.

- [Desktop, khung AI](evidence/kit-ai-card-20261215/desktop-1366-ai-card-after-local-mock.png).
- [Mobile, khung AI](evidence/kit-ai-card-20261215/mobile-390-ai-card-after-local-mock.png).
- [Desktop, toàn trang](evidence/kit-ai-card-20261215/desktop-1366-ai-card-page-local-mock.png).
- [Mobile, toàn trang](evidence/kit-ai-card-20261215/mobile-390-ai-card-page-local-mock.png).
- [Kết quả và dấu vết phiên bản](evidence/kit-ai-card-20261215/verification.json).

Nguồn ảnh: Codex chụp giao diện local bằng Playwright, API và dữ liệu mô phỏng. Nguồn yêu cầu trình bày là hai ảnh PM gửi trong hội thoại. Bộ ảnh bố cục trước vẫn được giữ làm lịch sử. Chưa commit, push hoặc triển khai online. Không giao thêm vòng QA và không coi chỉ đạo sửa giao diện là PM đã nghiệm thu bản mới.


## PM xác nhận giao diện và cho phép bàn giao

Sau phần điều chỉnh khung AI, PM phản hồi đồng ý và yêu cầu commit/push. Các dòng “chưa commit/push” ở phần minh chứng trước mô tả trạng thái tại thời điểm chụp, không còn là giới hạn ủy quyền. Tiếp tục giữ AI local mô phỏng, không ghi nhận Gemini thật hoặc triển khai online đã đạt. Không tự merge main hoặc thay đổi PR của QA. Nhật ký LIEM-20261215-AI-UX-7B31-006 lưu yêu cầu này.


## Bổ sung đối chiếu số người và ngân sách

Ngày 16/12/2026 bổ sung kiểm tra khai báo rõ ràng để tránh Gemini trả trống people/budget. Giữ cơ chế hội thoại và các bảo vệ cũ. [Phạm vi, kiểm thử và trạng thái phát hành](KIT-AI-INPUT-FIX.md).

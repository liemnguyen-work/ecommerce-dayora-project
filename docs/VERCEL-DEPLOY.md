# Triển khai frontend DAYORA trên Vercel

Task: SETUP-ACCOUNTS-PM. Frontend do Liêm đứng tên dự kiến; Render do Kiệt quản lý theo phương án Hobby/Free. Cập nhật 30/11/2026 từ phản hồi Kiệt, chưa phải bằng chứng frontend đã deploy.

## Cấu hình import repo

- Dùng tài khoản GitHub Liêm có quyền repo nhóm. Nếu đã có project DAYORA, kiểm tra đúng repository và dùng project đó, không tạo bản trùng.
- Repository: liemnguyen-work/ecommerce-dayora-project.
- Chọn workspace/gói miễn phí phù hợp đồ án; không chọn trial/nâng gói trả phí.
- Root Directory: gốc repo (`.`), không đặt `apps/web`. `vercel.json` nằm ở gốc, tự chọn Vite, cài `npm ci`, build `npm run build -w web`, output `apps/web/dist`. Không build backend trên Vercel.
- Production Branch: `main`; kiểm thử nhánh cấu hình ở preview trước khi merge/production nếu cần. PR cấu hình vẫn phải được review theo quy trình repo.
- Không cần key bí mật để build web hiện tại. Production mặc định gọi `/api`, rewrite tới API Render. Nếu project Vercel cũ có `VITE_API_URL` trỏ localhost hoặc domain cũ, rà soát và đặt `/api` cho môi trường cần dùng, rồi build lại.
- Không đưa GEMINI_API_KEY, App Secret, service_role, JWT_SECRET hoặc chuỗi DB vào bất kỳ biến VITE_* nào.

## Luồng URL

- `/api/:path*` proxy tới `https://ecommerce-dayora-project.onrender.com/api/:path*`, giữ tiền tố `/api` của NestJS. Cấu hình Cache-Control cho `/api` là private, no-store.
- `/privacy-policy` và `/data-deletion` (có hoặc không có dấu `/` cuối) trỏ tới trang HTML tĩnh riêng. Không biến hai trang này thành trang chủ SPA.
- File tĩnh được Vercel ưu tiên theo filesystem; fallback cuối về `index.html` cho React Router, ví dụ `/san-pham`, `/dang-nhap`, `/tai-khoan`. Hành vi routing thực tế phải được kiểm tra trên deployment, không suy ra chỉ từ build thành công.
- Giữ API cùng origin với web để trình duyệt dùng cookie qua proxy. `VITE_API_URL` vẫn có thể override; local dev giữ mặc định `http://localhost:3000/api`. Backend/DO vẫn cần rà soát WEB_ORIGIN theo domain chính thức khi phối hợp triển khai.

## Sau khi có deployment

1. Ghi đúng URL và commit deployment. Mở trang chủ và `/san-pham`, tải lại trực tiếp để kiểm React Router và API catalog.
2. Mở URL web `/api/health`: phải HTTP 200 JSON của dayora-api, không phải HTML trang chủ. Phân biệt kết quả trực tiếp Render với kết quả qua proxy Vercel.
3. Mở `/privacy-policy/` và `/data-deletion/` khi chưa đăng nhập, kiểm đúng tiêu đề, nội dung, CSS và liên kết qua lại. Không bật bảo vệ buộc đăng nhập cho hai URL dùng khai với Meta; thay đổi bảo vệ cần xác nhận đúng phạm vi.
4. Kiểm tra asset trang chủ/CSS/ảnh không bị fallback trả HTML. Thử route không tồn tại để quan sát trang 404 của React.
5. Chỉ sau khi xác minh domain, PM cập nhật Site URL/Redirect URL của Supabase theo route thật, và Meta privacy/data deletion URL. Provider callback Google/Facebook tiếp tục là callback Supabase đã có, không thay bằng frontend callback.
6. Rà soát biểu tượng/hạng mục và các yêu cầu Meta thực tế. Chưa tuyên bố OAuth/AI/thanh toán đã chạy chỉ vì deploy web thành công.
7. Cập nhật RUNBOOK, bảng tài khoản và minh chứng; giữ tên owner thực tế. Không đưa khóa/chuỗi DB vào screenshot hoặc log công khai.

## Tình trạng nguồn

Kiệt xác nhận đã vào kho chung và thấy đủ ba mục, cùng Liêm có Owner Supabase DAYORA Team; Render do Kiệt quản lý. Kiệt báo API Live tại `https://ecommerce-dayora-project.onrender.com`, `/api/health` trả 200 với status ok, service dayora-api. AI kiểm tra lại endpoint riêng và ghi kết quả thực tế trong AI log. Gemini Render chờ P6; webhook SePay chờ backend được merge/deploy theo task riêng. Hai PR tài liệu/accounts 737 và 738 đã merge, được đối chiếu qua GitHub CLI.

Frontend chưa có domain được xác minh ở thời điểm soạn cấu hình. Vercel đang yêu cầu đăng nhập, chưa xác nhận tài khoản hoặc project. Không suy đoán domain từ tên repo, không đóng task trước khi hoàn thiện các mục tài khoản/URL còn thiếu.

Nguồn kỹ thuật: [Vite SPA trên Vercel](https://vercel.com/docs/frameworks/frontend/vite), [rewrites](https://vercel.com/docs/rewrites), [vercel.json](https://vercel.com/docs/project-configuration/vercel-json).

## Kiểm tra trước review

- npm ci theo lockfile, build web và lint web đạt ngày 30/11/2026. Có cảnh báo bundle hơn 500 kB như bản trước.
- JSON/build/output settings hợp lệ qua parse và kiểm tra tệp; hai trang chính sách có HTML riêng trong dist. JS production không còn địa chỉ localhost API sau khi checkout dùng chung API_BASE.
- GET Render /api/health được AI kiểm tra lại: HTTP 200, JSON status ok/service dayora-api.
- Chưa deploy Vercel nên chưa kiểm rewrite/cookie/domain/URL chính sách công khai. Không dùng kết quả build thay nghiệm thu deployment.

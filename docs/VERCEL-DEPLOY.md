# Triển khai frontend DAYORA trên Vercel

Task: SETUP-ACCOUNTS-PM. Cập nhật 01/12/2026: frontend đã deploy Production trên Vercel Hobby do Liêm quản lý tại https://ecommerce-dayora-project.vercel.app; API Render do Kiệt quản lý. Giá trị Site URL/redirect Supabase và URL Meta hiện hành đã được kiểm tra lại, xem RUNBOOK. OAuth chưa kiểm thử; Liêm báo Minh đã xác nhận chấp nhận phạm vi demo Facebook nội bộ bằng Tester ở P6 theo đề xuất Ngọc ngày 01/12/2026. Phạm vi này không chứng minh Facebook Live hoặc OAuth đã đạt.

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

Cập nhật 01/12/2026: PR [740](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/740) đã merge. Liêm hoàn tất xác minh email, frontend đã deploy Production/Ready trên workspace DAYORA (dayora4), Hobby, từ main tại commit eda4d7ace2c5fdc79ea9363781da7426b068c7ec. Domain chính thức: https://ecommerce-dayora-project.vercel.app. Dashboard xác nhận push main sẽ cập nhật Production. URL chính sách và API proxy đã kiểm tra công khai; cấu hình Supabase/Meta còn chờ lưu theo domain này.

Nguồn kỹ thuật: [Vite SPA trên Vercel](https://vercel.com/docs/frameworks/frontend/vite), [rewrites](https://vercel.com/docs/rewrites), [vercel.json](https://vercel.com/docs/project-configuration/vercel-json).

## Kiểm tra trước review

- npm ci theo lockfile, build web và lint web đạt ngày 30/11/2026. Có cảnh báo bundle hơn 500 kB như bản trước.
- JSON/build/output settings hợp lệ qua parse và kiểm tra tệp; hai trang chính sách có HTML riêng trong dist. JS production không còn địa chỉ localhost API sau khi checkout dùng chung API_BASE.
- GET Render /api/health được AI kiểm tra lại: HTTP 200, JSON status ok/service dayora-api.
- Ngày 01/12/2026: GET công khai trang chủ, /san-pham, /privacy-policy/, /data-deletion/ đều HTTP 200; /api/health trả 200 JSON dayora-api. JS/CSS đúng content-type; trình duyệt hiển thị catalog 26 sản phẩm và chi tiết một sản phẩm. Chưa kiểm cookie/đăng nhập/OAuth/checkout/thanh toán; các kết quả này không thay nghiệm thu toàn bộ chức năng.


## URL Supabase và Meta đã lưu — 01/12/2026

- Sau xác nhận cụ thể của Liêm, Site URL Supabase DAYORA đã đổi thành https://ecommerce-dayora-project.vercel.app. Redirect allowlist có đúng hai URL: http://localhost:5173 và https://ecommerce-dayora-project.vercel.app. UI báo Successfully updated site URL và Successfully added 1 URL. Phiên dashboard hiện TuanKiet-coder1; không thay quyền hoặc người đứng tên.
- Chưa thêm /login/callback hoặc wildcard; khi tích hợp OAuth P6 cần đối chiếu route thực tế và bổ sung theo phạm vi được duyệt. Callback provider Google/Facebook tiếp tục dùng callback Supabase đã cấu hình.
- Meta app DAYORA: đã lưu Privacy Policy URL https://ecommerce-dayora-project.vercel.app/privacy-policy/ và Data Deletion Instructions URL https://ecommerce-dayora-project.vercel.app/data-deletion/, hạng mục Mua sắm. UI xác nhận Đã lưu thay đổi; không chọn callback xóa dữ liệu.
- Banner thông tin cơ bản Meta chỉ còn thiếu biểu tượng ứng dụng 1024 x 1024. Logo PNG hiện có ở assets/images/logo.png và apps/web/public/brand/logo-badge-480.png là 480 x 481; chưa upload hoặc sửa ảnh. Chưa nộp xét duyệt/chuyển Live, chưa thử đăng nhập Google/Facebook, chưa đóng SETUP-ACCOUNTS-PM.


## Meta app icon đã lưu — 01/12/2026

- Liêm đã đồng ý chuẩn bị logo vuông và tải lên Meta. Bản cuối: apps/web/public/brand/meta-app-icon-1024-transparent.png (1024 x 1024 PNG, 1.950.289 byte, có alpha trong suốt). Logo gốc của repo giữ nguyên.
- AI dùng công cụ chỉnh ảnh để tăng kích thước/căn logo và tách nền, sau đó chuẩn hóa kích thước PNG. Đây là biến thể từ logo hiện có, không phải bản sao pixel nguyên trạng của nguồn 480 x 481.
- Bản nền trắng bị Meta từ chối với thông báo Hình ảnh có nền trắng. Đã chuyển sang bản trong suốt; khung crop bao toàn bộ ảnh, không cắt chữ/viền. UI Meta hiện Replace app icon, đúng tên file và Đã lưu thay đổi; banner thiếu App icon không còn.
- Ứng dụng vẫn Chưa đăng. Trang Đăng có nút Đăng bị vô hiệu hóa và yêu cầu Xác minh doanh nghiệp. Mở Bắt đầu xác minh cho thấy cần Kết nối với Meta Business Suite, xác minh trang quản lý tài sản doanh nghiệp để truy cập dữ liệu của người ngoài; màn này chỉ có Tạo tài khoản mới/Hủy. Chưa tạo business account, cung cấp thông tin/giấy tờ, gửi xét duyệt hoặc bật Live.
- SETUP-ACCOUNTS-PM chưa đóng. Phần Meta phát hành cần Liêm quyết định và hoàn tất quy trình với thông tin thật; không coi tạo app/khóa, logo và URL là đã được duyệt Facebook Login công khai.


## Preview của nhánh cũ không tìm thấy dist — đối chiếu 01/12/2026

Trường hợp đã xác minh ở PR 741: Vercel build hoàn tất rồi báo STATIC_BUILD_NO_OUT_DIR, không tìm thấy dist ở gốc. Nhánh prj/p2-qa-1 chưa có vercel.json đã merge trên main; npm build workspace tạo output web ở apps/web/dist. Chạy lại deployment của cùng commit cũ không bổ sung được cấu hình đang thiếu.

Đã cập nhật nhánh PR bằng main (không merge PR vào main), dùng kiểm tra expected head để tránh ghi đè cập nhật đồng thời. Commit mới a6a29ae có vercel.json giống main, giữ nguyên byte dòng TC-P2-07 và diff PR vẫn chỉ một dòng TEST-CASES.md. Vercel tự tạo deployment mới 4J3z96AKGWdLL2FpqmdJJCRJH5p5, trạng thái Ready; CI check/contract-check và Vercel đều pass.

Preview nhánh: https://ecommerce-dayora-project-git-prj-p2-qa-1-dayora4.vercel.app. Đã mở /api/health nhận JSON status ok/service dayora-api, /privacy-policy/ có đúng trang riêng, /san-pham tải 26 sản phẩm. Đây là kiểm tra triển khai/routing, không phải chạy lại toàn bộ ca nghiệm thu P2; reviewer vẫn cần đối chiếu commit mới trước merge. Không đổi cài đặt Vercel chung hoặc bỏ qua check đỏ.

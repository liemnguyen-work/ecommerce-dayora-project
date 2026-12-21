# DAYORA — Frontend

> Website chính thức: [DAYORA](https://ecommerce-dayora-project.vercel.app/). Xem [thông tin hệ thống](../../docs/FINAL-WEBSITE-BASELINE.md) và các minh chứng triển khai.


Ứng dụng React/TypeScript phục vụ khách hàng và quản trị viên, dùng Vite, React Router, Tailwind CSS, CSS riêng và Motion. Workspace npm có tên `web`.

Hướng dẫn toàn dự án nằm tại [README gốc](../../README.md), [SETUP](../../docs/SETUP.md) và [kiến trúc](../../docs/ARCHITECTURE.md).

Mã nguồn có giải thích tiếng Việt cho các thành phần và hàm xử lý. Xem [hướng dẫn đọc mã và luồng dữ liệu](../../docs/SOURCE-CODE-GUIDE.md) và [biên bản kiểm tra chú thích](../../docs/testing/VIETNAMESE-SOURCE-COMMENTS.md).

Lịch sử AI hiển thị thêm mốc đưa bộ vào giỏ, mã đơn và trạng thái thanh toán. Mã nguồn tư vấn được giữ qua bước đăng nhập Guest. Phạm vi và cách đối chiếu: [AI-PURCHASE-ATTRIBUTION](../../docs/testing/AI-PURCHASE-ATTRIBUTION.md).

## Chạy từ thư mục gốc repo

Chuẩn bị Node.js 24, cài thư viện bằng `npm ci`, tạo cấu hình từ [.env.example](.env.example). Backend và database được chuẩn bị theo SETUP.

```bash
npm run dev:api
```

Mở terminal thứ hai tại thư mục gốc:

```bash
npm run dev:web
```

Web mặc định tại `http://localhost:5173`. API local mặc định tại `http://localhost:3000/api`.

## Cấu hình frontend

| Biến | Mục đích |
| --- | --- |
| `VITE_API_URL` | API base, local dùng `http://localhost:3000/api`, triển khai dùng `/api` |
| `VITE_SUPABASE_URL` | URL Supabase khi cấu hình OAuth |
| `VITE_SUPABASE_ANON_KEY` | Khóa anon/publishable công khai cho OAuth |

Biến `VITE_*` có thể xuất hiện trong trình duyệt. Không đặt mật khẩu database, JWT secret, khóa SePay hoặc Gemini vào frontend. Khởi động lại Vite sau khi sửa cấu hình môi trường.

## Cấu trúc

| Thư mục/tệp | Vai trò |
| --- | --- |
| [src/App.tsx](src/App.tsx) | Định tuyến |
| [src/pages](src/pages) | Các trang khách hàng, quản trị và Kit Builder |
| [src/components](src/components) | Thành phần dùng chung và biểu mẫu |
| [src/lib](src/lib) | API, xác thực và tiện ích trạng thái |
| [public](public) | Tài nguyên giao diện và trang chính sách tĩnh |
| [tests](tests) | Unit và kiểm tra tương tác UI |

## Lệnh kiểm tra tại thư mục gốc repo

```bash
npm run lint -w web
npm run test -w web
npm run build -w web
```

Khi chạy Playwright lần đầu, cài Chromium:

```bash
npm exec -w web -- playwright install chromium
npm run test:ui -w web
```

Riêng trải nghiệm Kit AI:

```bash
npm run test:ui -w web -- --config playwright.kit-ai.config.ts
```

Cấu hình UI hiện có desktop `1366 × 900` và mobile `390 × 844`. Phản hồi API mô phỏng trong các tệp kiểm tra không thay kết quả dùng dịch vụ thật. Xem [biên bản Kit AI](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/8ebd8787d303bdcbd10106b10aa97d0b7e01702a/docs/testing/KIT-AI-EXPERIENCE.md).

## Triển khai

[vercel.json](../../vercel.json) tại gốc repo cấu hình build với `VITE_API_URL=/api`, output `apps/web/dist` và chuyển tiếp `/api` tới Render. Dùng Root Directory là gốc repo khi triển khai theo cấu hình này. Backend cần tương thích trước khi đưa frontend phụ thuộc API mới lên.

Đối chiếu commit, health và URL callback OAuth theo [RUNBOOK](../../docs/RUNBOOK.md). Việc push nhánh tính năng không đồng nghĩa website chính thức đã chạy phiên bản đó.

---
tags: [harness, project]
---
# PROJECT.md — Thông tin riêng của DAYORA

## Tổng quan
- **DAYORA** — website B2C bán đồ dùng cho chuyến đi trong ngày, đồ án môn Phát triển ứng dụng TMĐT (UEH), [8 thành viên](docs/ROLES.md).
- Phạm vi dữ liệu theo đề: 30 SKU / 6 nhóm hàng, ba tình huống PICNIC, DATE, BEACH; mua lẻ và Kit Builder. Đây là phạm vi yêu cầu, không phải xác nhận số bản ghi trên database đang chạy.
- Đọc [REQUIREMENTS](REQUIREMENTS.md) → [DECISIONS](docs/DECISIONS.md) → [PHASES](phases/PHASES.md) → [ROADMAP](docs/ROADMAP.md).
- **Giai đoạn hiện tại: P6 — kiểm thử tổng và Innovation**, cập nhật ngày 11/12/2026. Repo đã có ứng dụng React/NestJS trong `apps/`; xem [tiến độ](docs/PROGRESS.md) và [hướng dẫn P6 của PM](phases/P6-testing-innovation/PM-Liem/P6-PM-Liem.md). Trạng thái issue, code đã có và kết quả nghiệm thu được ghi riêng.

## Cấu trúc và công nghệ hiện có
- `apps/web`: React, TypeScript, Vite, Tailwind CSS; router và các trang khách hàng/quản trị.
- `apps/api`: NestJS trên Express, Prisma; schema/migration trong `apps/api/prisma/`, PostgreSQL trên Supabase. Frontend gọi REST API với tiền tố `/api`.
- Thanh toán: SePay QR chuyển khoản, webhook và Test mode theo K12. OAuth Google/Facebook qua Supabase và Kit AI đã có mã; có mã không đồng nghĩa đã nghiệm thu cấu hình triển khai.
- Triển khai theo [RUNBOOK](docs/RUNBOOK.md): web Vercel, API Render, database Supabase; QA dùng môi trường riêng. Xác minh SHA, biến môi trường và dữ liệu của đúng môi trường trước khi kiểm thử.
- Bài tập cũ được [lưu riêng](docs/history/HOMEWORK-ARCHIVE.md); bản hiện hành tập trung vào đồ án trong `apps/` và quy trình Codex.

## Cài đặt và lệnh tại gốc repo
Chuẩn bị Node.js 24 và npm theo [SETUP](docs/SETUP.md) / cấu hình CI. Hai workspace hiện có là `web` và `api`; các lệnh dưới đây đã khai báo trong package.json.

1. `npm ci` — cài từ package-lock.json.
2. Sao chép `apps/api/.env.example` → `apps/api/.env` và `apps/web/.env.example` → `apps/web/.env`; nhận giá trị qua kho khóa/kênh riêng. Chỉ dùng khóa công khai cho VITE_*, không commit .env.
3. `npm run prisma:generate -w api` — sinh Prisma Client trước khi chạy API trên máy mới.
4. Chạy hai terminal: `npm run dev:api` và `npm run dev:web`. Cổng mặc định của mẫu cấu hình: API 3000, web 5173.
5. `npm test` — test API. `npm run test -w web` — unit frontend. `npm run test:ui -w web` — kiểm tra Playwright. `npm run lint` và `npm run build` chạy các workspace. Kiểm thử chọn file API: `npm test -w api -- <file-test>`.

Không tự chạy seed/migration trên database dùng chung. Dùng quy trình được duyệt trong [SETUP](docs/SETUP.md) và [RUNBOOK](docs/RUNBOOK.md).

## Tài liệu hiện hành

[README](README.md) là hướng dẫn tổng quan, [ARCHITECTURE](docs/ARCHITECTURE.md) mô tả kiến trúc/mô hình dữ liệu và các luồng trong mã nguồn. [business-workflow](docs/business-workflow.md) và [user-roles](docs/user-roles.md) mô tả nghiệp vụ, quyền hiện có. Phần cập nhật Kit AI được đối chiếu theo nhánh/commit và [biên bản](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/8ebd8787d303bdcbd10106b10aa97d0b7e01702a/docs/testing/KIT-AI-EXPERIENCE.md). Các mốc tiến độ ngày 11/12 ở trên là lịch sử tham chiếu, không kết luận trạng thái task hiện tại.

## Công cụ tài liệu đồ án
- Codex đọc `AGENTS.md`; hướng dẫn mở phiên tại [AI-SETUP](docs/AI-SETUP.md).
- `npm run roadmap:issues` là xem trước; chế độ `--apply` tạo issue cần yêu cầu cụ thể. Không chạy để tự đồng bộ trạng thái task.
- Lấy số liệu GitHub bằng `npm run roadmap:report -- --repo liemnguyen-work/ecommerce-dayora-project --out <file-so-lieu-rieng>`. Script đếm issue theo ROADMAP, không suy kết quả nghiệm thu từ code. Giữ phần đối chiếu P6 trong PROGRESS khi cập nhật bảng.

## Phạm vi sửa và ghi nhận
- Dùng nhánh ghi trong task, ví dụ `prj/p6-pm-2`; kiểm git status trước khi chuyển nhánh. Không ghi đè thay đổi chưa commit hoặc sửa ngoài phần việc đã giao.
- Tài liệu phân công: [ROLES](docs/ROLES.md), [ROADMAP](docs/ROADMAP.md), hướng dẫn theo vai trong `phases/`. Mỗi task ghi đúng người thực hiện và bằng chứng đã kiểm tra; không suy đóng góp từ người mở PR.
- PM cập nhật tài liệu/tiến độ/quyết định trong phạm vi được giao. Thay đổi chính sách hoặc schema ngoài phạm vi phải được nhóm chốt trước.
- Nguồn nhật ký duy nhất: [AI_USAGE_LOG](docs/ai-logs/AI_USAGE_LOG.md), [quy tắc](docs/ai-logs/ai-logging-rules.md), [mẫu](docs/ai-logs/TEMPLATE.md). Log cá nhân ở `docs/ai-logs/<tên>.md`, chỉ nối thêm.

## Bảo mật và nguồn tài nguyên
- Dùng dữ liệu thử trong QA/Test mode, không đưa dữ liệu cá nhân thật vào bằng chứng công khai.
- Không để khóa SePay, Supabase có quyền cao, chuỗi kết nối hoặc JWT secret trong frontend/git/log. Khóa lưu ở kho chung được cấp quyền.
- Ghi nguồn ảnh/mã và quyền sử dụng trong [SOURCE-INVENTORY](docs/SOURCE-INVENTORY.md).

<p align="center">
  <img src="apps/web/public/brand/logo-badge-480.png" alt="Logo DAYORA" width="112" />
</p>

# DAYORA

> Website chính thức: [DAYORA](https://ecommerce-dayora-project.vercel.app/). Xem [thông tin hệ thống](docs/FINAL-WEBSITE-BASELINE.md) và các minh chứng triển khai.


**Gói gọn đồ dùng, mở trọn cuộc vui.**

DAYORA là website thương mại điện tử B2C bán đồ dùng picnic và chuyến đi trong ngày, được xây dựng trong đồ án môn **Phát triển ứng dụng thương mại điện tử tại UEH**. Khách hàng có thể mua từng sản phẩm hoặc sử dụng **Kit Builder** để chuẩn bị bộ đồ dùng theo chuyến đi, số người, ngân sách và những vật dụng đã có.

[Website demo](https://ecommerce-dayora-project.vercel.app/) · [API health](https://ecommerce-dayora-project.vercel.app/api/health) · [Mục lục tài liệu](HOME.md) · [Hướng dẫn cài đặt chi tiết](docs/SETUP.md)

## Mục lục

1. [Giới thiệu và phạm vi](#1-giới-thiệu-và-phạm-vi)
2. [Chức năng chính](#2-chức-năng-chính)
3. [Công nghệ và kiến trúc](#3-công-nghệ-và-kiến-trúc)
4. [Cấu trúc mã nguồn](#4-cấu-trúc-mã-nguồn)
5. [Cài đặt và chạy cục bộ](#5-cài-đặt-và-chạy-cục-bộ)
6. [Kiểm tra và kiểm thử](#6-kiểm-tra-và-kiểm-thử)
7. [Triển khai hệ thống](#7-triển-khai-hệ-thống)
8. [Các đường dẫn giao diện](#8-các-đường-dẫn-giao-diện)
9. [Thành viên và phân công](#9-thành-viên-và-phân-công)
10. [Tài liệu và quy trình đóng góp](#10-tài-liệu-và-quy-trình-đóng-góp)

## 1. Giới thiệu và phạm vi

DAYORA phục vụ sinh viên, các cặp đôi, nhóm bạn và người đi làm có nhu cầu chuẩn bị đồ dùng cho các hoạt động ngoài trời trong ngày.

- **Danh mục:** thảm picnic, bình nước và ly, hộp đựng thực phẩm, túi giữ nhiệt, vật dụng vệ sinh và phụ kiện tiện ích.
- **Ba tình huống Kit Builder:** picnic ăn nhẹ, hẹn hò buổi chiều và đi biển trong ngày.
- **Quy mô nhóm:** từ 1 đến 8 người.
- **Phạm vi kinh doanh:** bán đồ dùng, không bao gồm thực phẩm chế biến, cho thuê thiết bị hoặc đặt tour.

Bộ seed của repo tổ chức 26 sản phẩm và 30 SKU. Số lượng đang hiển thị trên mỗi môi trường có thể thay đổi theo dữ liệu quản trị.

Nhánh có bổ sung theo dõi từ tư vấn AI đến thêm giỏ, tạo đơn và thanh toán trong lịch sử AI. Xem [phạm vi, dữ liệu và kiểm tra](docs/testing/AI-PURCHASE-ATTRIBUTION.md). Điểm thưởng giữ nguyên quy tắc hiện hành.

README mô tả mã nguồn tại nhánh đang xem. Website demo sử dụng phiên bản đã triển khai, có thể khác một nhánh tính năng chưa được tích hợp.

## 2. Chức năng chính

### Khách chưa đăng nhập — Guest

- Xem trang chủ, danh mục, chi tiết, biến thể, giá, khuyến mãi và đánh giá sản phẩm.
- Tìm kiếm, lọc và sắp xếp sản phẩm.
- Tạo và điều chỉnh bộ đồ dùng bằng Kit Builder.
- Nhập nhu cầu bằng ngôn ngữ tự nhiên để AI hỗ trợ điền thông tin chuyến đi khi dịch vụ đã được cấu hình.
- Đăng ký hoặc đăng nhập để tiếp tục các thao tác thuộc tài khoản.

### Khách hàng — Customer

- Đăng ký, đăng nhập, đăng xuất và cập nhật hồ sơ.
- Đăng nhập Google/Facebook qua Supabase Auth khi provider và URL chuyển hướng đã được cấu hình.
- Thêm sản phẩm hoặc bộ đồ dùng vào giỏ, cập nhật số lượng và xem gợi ý mua thêm.
- Áp dụng voucher, nhập thông tin giao hàng, xem phí vận chuyển và tạo đơn.
- Thanh toán chuyển khoản QR qua SePay Test mode và theo dõi kết quả xác nhận.
- Xem lịch sử, chi tiết và tiến trình giao hàng của đơn thuộc tài khoản.
- Xem sản phẩm đã xem, đánh giá và chấm điểm sản phẩm trong đơn đã thanh toán, đã giao, theo điều kiện của backend.

### Quản trị viên — Admin

- Xem dashboard doanh thu, đơn hàng, sản phẩm bán chạy và các chỉ số quản trị.
- Quản lý danh mục/nhóm hàng, sản phẩm, SKU, giá và tồn kho.
- Quản lý đơn hàng, cập nhật trạng thái giao hàng và xem lịch sử xử lý.
- Quản lý tài khoản người dùng, voucher và chương trình khuyến mãi.
- Quản lý đánh giá sản phẩm.
- Quản lý, điều chỉnh và phát hành phiên bản quy tắc Kit Builder.

### Kit Builder và trợ lý AI

Kit Builder tính phần còn thiếu theo **công dụng, số lượng và sức chứa**. Ví dụ, một thảm đủ bốn chỗ được tính là đáp ứng chỗ ngồi cho bốn người, thay vì cần mua bốn thảm.

1. Người dùng chọn chuyến đi, số người, ngân sách tùy chọn và đồ mang sẵn.
2. Hệ thống phân biệt hạng mục thiết yếu và tùy chọn, đối chiếu sản phẩm đang bán với tồn kho khả dụng.
3. Kết quả thể hiện lý do đề xuất, số lượng cần mua và các vật dụng đã mang đủ.
4. Người dùng có thể đổi món, điều chỉnh số lượng và thêm các món đã chọn vào giỏ.

Trợ lý AI hỗ trợ đọc mô tả, cập nhật yêu cầu theo ngữ cảnh hiện tại và hỏi bổ sung thông tin còn thiếu. Người dùng vẫn có thể chỉnh trực tiếp biểu mẫu hoặc làm mới chuyến đi.

**AI chỉ hỗ trợ diễn giải nhu cầu.** Backend tính sản phẩm, giá, tồn kho và chi phí theo quy tắc nghiệp vụ. Hệ thống không tự tăng ngân sách hoặc bỏ món thiết yếu để coi bộ là phù hợp. Khi chưa xác định địa chỉ giao hàng, chi phí liên quan được ghi rõ là tạm tính.

Khả năng nhập bằng AI cần `GEMINI_API_KEY` hợp lệ tại backend. Khi AI không khả dụng, người dùng vẫn có thể tạo bộ bằng biểu mẫu. Kết quả với phản hồi AI mô phỏng được ghi riêng với kết quả gọi Gemini thật trong [biên bản Kit AI](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/8ebd8787d303bdcbd10106b10aa97d0b7e01702a/docs/testing/KIT-AI-EXPERIENCE.md).

### Ưu đãi và trải nghiệm cửa hàng

Phần mở rộng đã tích hợp từ [PR #1015](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1015) bổ sung:

- Trang chi tiết ưu đãi tại `/uu-dai/:id`, đọc nội dung, thời gian, điều kiện và voucher do quản trị cấu hình. Khách có thể sao chép mã và chuyển tới đúng nhóm sản phẩm của chương trình.
- Ba chương trình ưu đãi mẫu và kế hoạch giá giảm cho nhiều SKU. Giá gốc, giá bán và điều kiện voucher được giữ riêng, checkout tiếp tục kiểm tra số tiền cuối cùng.
- Catalog có giá gạch và phản hồi khi thêm giỏ đang xử lý, thành công hoặc lỗi. Trang chủ có bộ minh họa, lọc sản phẩm, bán chạy và các liên kết chuyến đi.
- Header/menu dùng chung trên máy tính và điện thoại. Riêng trang chủ dùng header trong suốt trên ảnh bìa khi ở đầu trang, cuộn xuống chuyển nền sáng. Nút về đầu trang có vòng tiến độ trên các route.
- Menu và các nút hỗ trợ hover, bàn phím, thao tác chạm và chế độ giảm chuyển động. Trang Về chúng tôi có phần hỏi đáp dạng mở rộng.

Giá và tổng tiền trong bộ minh họa trang chủ được ghi rõ là ví dụ. Khi mở Kit Builder hoặc đặt hàng, hệ thống tính lại theo dữ liệu hiện hành. Việc sao chép voucher chưa áp mã vào đơn.

Migration chi tiết ưu đãi phải được áp trước API tương ứng. Hai script dữ liệu ưu đãi/giá giảm mặc định chỉ xem trước kế hoạch, không tự ghi đè dữ liệu quản trị. Xem [bàn giao ưu đãi/storefront](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/645185c987ac826fba27568aa0559c57d68e1297/docs/testing/STOREFRONT-DELIVERY.md).

### Lịch sử AI và khách hàng thân thiết

- Lưu câu hỏi, kết quả và trạng thái AI vào PostgreSQL cho Guest và tài khoản. Khách xem lịch sử riêng trong Tài khoản, Admin xem lịch sử toàn hệ thống.
- Mỗi 100.000đ tiền hàng thực trả được 1 điểm khi đơn mới đã thanh toán và giao thành công. 1 điểm đổi 1.000đ tại checkout, không giảm phí giao. Điểm hoàn khi đơn hủy/hết hạn.
- Tài khoản có số dư và sổ tích/đổi/hoàn điểm. Mỗi bút toán theo đơn chỉ được ghi một lần, số dư không âm. Không tự cộng cho đơn cũ.
- Áp dụng migration `20261217083000_ai_history_loyalty` trước khi chạy backend mới. Hướng dẫn demo, tệp mã và kết quả kiểm tra: [AI-HISTORY-LOYALTY](docs/testing/AI-HISTORY-LOYALTY.md).

## 3. Công nghệ và kiến trúc

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Môi trường chạy | Node.js 24, npm workspaces. CI và Render cấu hình Node.js 24.16.0 |
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS, CSS riêng và Motion |
| Backend | NestJS, TypeScript, Express và REST API với tiền tố `/api` |
| Dữ liệu | PostgreSQL trên Supabase, Prisma ORM và migration có phiên bản |
| Xác thực | Token trong cookie HttpOnly, phân quyền Customer/Admin, OAuth qua Supabase Auth |
| Thanh toán | SePay QR chuyển khoản, webhook xác nhận và Test mode |
| Trợ lý AI | Gemini API được gọi từ backend |
| Kiểm tra | ESLint, TypeScript, Vitest, Supertest, Playwright và kiểm tra hợp đồng API |
| Triển khai | Vercel cho frontend, Render cho backend, Supabase cho dữ liệu |
| Phối hợp | Git, GitHub Issues, Pull Requests, GitHub Actions và Figma |

### Kiến trúc triển khai

```mermaid
flowchart LR
    B["Trình duyệt<br/>React + TypeScript"] -->|"/api"| V["Vercel<br/>Frontend và API proxy"]
    V --> A["Render<br/>NestJS REST API"]
    A --> D[("Supabase<br/>PostgreSQL")]
    A -->|"Xác minh đăng nhập OAuth"| O["Supabase Auth"]
    A -->|"Phân tích nhu cầu"| G["Gemini API"]
    S["SePay Test mode"] -->|"Webhook thanh toán"| A
```

Frontend gọi API qua cùng tên miền Vercel khi triển khai. Backend kiểm tra quyền, giá, tồn, voucher và phí giao trước khi tạo đơn. Với SePay, backend xác thực webhook và đối chiếu giao dịch trước khi cập nhật thanh toán. Trình duyệt chỉ đọc trạng thái đơn để hiển thị kết quả.

## 4. Cấu trúc mã nguồn

```text
.
├── apps/
│   ├── web/
│   │   ├── public/             # Ảnh, video, nhận diện và trang chính sách tĩnh
│   │   ├── src/
│   │   │   ├── components/     # Thành phần khách hàng, quản trị và Kit Builder
│   │   │   ├── pages/          # Các trang giao diện
│   │   │   ├── lib/            # Lớp gọi API, xác thực và tiện ích
│   │   │   └── App.tsx         # Định tuyến ứng dụng
│   │   └── tests/             # Kiểm tra frontend và tương tác trình duyệt
│   └── api/
│       ├── src/               # Module nghiệp vụ NestJS
│       └── prisma/            # Schema, migration và seed dữ liệu
├── design/                    # Hệ thiết kế và tài liệu giao diện
├── docs/                      # Nghiệp vụ, API, kiểm thử, vận hành và báo cáo
│   ├── testing/               # Ca kiểm thử và minh chứng
│   └── ai-logs/               # Nhật ký sử dụng AI theo thành viên
├── phases/                    # Kế hoạch và phân công theo giai đoạn
├── tasks/                     # Mẫu và tài liệu công việc
├── reviews/                   # Mẫu và tài liệu review
├── scripts/                   # Công cụ theo dõi tiến độ và smoke test
├── tools/                     # Kiểm tra hợp đồng API
├── .github/workflows/         # GitHub Actions
├── render.yaml                # Cấu hình backend trên Render
├── vercel.json                # Build frontend và chuyển tiếp API trên Vercel
└── package.json               # Workspace và các lệnh chạy tại gốc repo
```

Các module API gồm xác thực, catalog, giỏ hàng, tính giá, đơn hàng, thanh toán, đánh giá, Kit Builder và các module quản trị tương ứng. Schema dữ liệu nằm tại [apps/api/prisma/schema.prisma](apps/api/prisma/schema.prisma).

Mã nguồn có chú thích và giải thích tiếng Việt cho các hàm, luồng xử lý chính. Xem [hướng dẫn đọc mã và luồng dữ liệu](docs/SOURCE-CODE-GUIDE.md) để tìm đúng tệp khi học, bảo trì hoặc thuyết trình. Phạm vi Việt hóa và kết quả kiểm tra được ghi tại [biên bản chú thích mã nguồn](docs/testing/VIETNAMESE-SOURCE-COMMENTS.md).

## 5. Cài đặt và chạy cục bộ

### 5.1. Chuẩn bị

- Git và Node.js 24 kèm npm. Có thể dùng phiên bản 24.16.0 để thống nhất với CI.
- Một database PostgreSQL phát triển riêng và thông tin kết nối.
- Biến môi trường phù hợp cho các dịch vụ cần sử dụng.

Các lệnh bên dưới chạy tại **thư mục gốc repo**, dùng được với Git Bash hoặc PowerShell. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay cho `npm`, hoặc mở Git Bash.

### 5.2. Lấy mã nguồn và cài thư viện

```bash
git clone https://github.com/liemnguyen-work/ecommerce-dayora-project.git
cd ecommerce-dayora-project
npm ci
```

Khi làm việc trên PR hoặc nhánh tính năng, checkout đúng nhánh trước khi cài thư viện. Với repo đã có sẵn, kiểm tra `git status` và lưu thay đổi cá nhân trước khi chuyển nhánh hoặc cập nhật mã.

### 5.3. Cấu hình môi trường

Sao chép các file mẫu sau, giữ nguyên file môi trường cá nhân nếu đã tồn tại:

- `apps/api/.env.example` → `apps/api/.env`.
- `apps/web/.env.example` → `apps/web/.env`.

Thay các placeholder bằng cấu hình của môi trường phát triển. Không sử dụng nguyên giá trị `<...>` trong file mẫu.

**Backend — `apps/api/.env`**

| Biến | Mục đích |
| --- | --- |
| `PORT` | Cổng API, mặc định `3000` |
| `WEB_ORIGIN` | Origin frontend được phép gọi API, local là `http://localhost:5173` |
| `JWT_SECRET` | Khóa riêng của môi trường để ký token, bắt buộc khi chạy API |
| `DATABASE_URL` | Kết nối PostgreSQL dùng khi ứng dụng chạy |
| `DIRECT_URL` | Kết nối dùng cho migration |
| `SEPAY_ACCOUNT_NUMBER`, `SEPAY_ACCOUNT_NAME`, `SEPAY_BANK` | Tài khoản giả lập và thông tin tạo QR SePay |
| `SEPAY_WEBHOOK_KEY` | Khóa xác thực webhook SePay Test mode |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Cấu hình xác minh đăng nhập qua Supabase Auth |
| `GEMINI_API_KEY` | Khóa Gemini để sử dụng trợ lý AI |
| `GEMINI_MODEL` | Tên mô hình Gemini, có thể để trống để dùng mặc định trong mã nguồn |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Dữ liệu tài khoản thử khi cần seed admin và RuleSet mẫu |

Với Supabase, cấu hình hiện tại dùng Transaction pooler cho `DATABASE_URL` và Session pooler cho `DIRECT_URL`. Hai biến phải trỏ tới cùng database đích. Xem ví dụ URL, cách sinh JWT secret và lưu ý ký tự đặc biệt trong [SETUP](docs/SETUP.md).

**Frontend — `apps/web/.env`**

```dotenv
VITE_API_URL=http://localhost:3000/api
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Hai biến Supabase dành cho OAuth, sử dụng URL dự án và khóa anon/publishable công khai. Provider và URL callback phải được cấu hình tương ứng trong Supabase.

Các biến `VITE_*` có thể xuất hiện trong trình duyệt. Không đặt khóa Gemini, JWT secret, khóa webhook, mật khẩu database hoặc Supabase service-role key trong frontend.

### 5.4. Chuẩn bị database

Trên **database phát triển riêng**, chạy lần lượt:

```bash
npm run prisma:validate -w api
npm run db:migrate -w api
npm run prisma:generate -w api
```

Nếu cần dữ liệu mẫu, sau khi xác nhận đúng database đích:

```bash
npm run db:seed -w api
```

Seed tạo dữ liệu catalog, voucher và khuyến mãi mẫu. Để có admin và RuleSet mẫu, cấu hình cả `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` trước khi chạy. Mật khẩu seed cần ít nhất 8 ký tự. Với tài khoản đã tồn tại, seed giữ mật khẩu cũ.

Không chạy `db:migrate` hoặc seed tùy ý trên database dùng chung/production. Triển khai sử dụng `prisma migrate deploy` theo [RUNBOOK](docs/RUNBOOK.md). Nếu Prisma đề nghị reset database, dừng để kiểm tra nguyên nhân trước khi tiếp tục.

### 5.5. Chạy ứng dụng

Mở hai terminal tại thư mục gốc repo.

**Terminal 1 — Backend**

```bash
npm run dev:api
```

**Terminal 2 — Frontend**

```bash
npm run dev:web
```

| Thành phần | Địa chỉ local |
| --- | --- |
| Website | [http://localhost:5173](http://localhost:5173) |
| API health | [http://localhost:3000/api/health](http://localhost:3000/api/health) |

Health API trả các trường `status`, `service` và `sha`. Khi chạy local, `sha` mặc định là `local`. Khởi động lại tiến trình tương ứng sau khi sửa `.env`.

Tài khoản khách có thể tạo qua trang đăng ký. Tài khoản admin local được chuẩn bị bằng biến seed. Tài khoản dùng chung của nhóm được bàn giao qua kênh riêng, không công khai mật khẩu trong README.

### 5.6. Xử lý lỗi thường gặp

| Dấu hiệu | Kiểm tra |
| --- | --- |
| API báo thiếu `JWT_SECRET` | Điền khóa riêng vào `apps/api/.env` rồi khởi động lại API |
| Không kết nối được database | Đối chiếu host, cổng, mật khẩu và database đích của hai URL kết nối |
| Web gọi API lỗi hoặc bị CORS | Đối chiếu `VITE_API_URL`, `WEB_ORIGIN`, cổng thực tế và tiến trình API |
| AI không phản hồi | Kiểm tra cấu hình Gemini ở backend, thông báo lỗi và giới hạn lượt gọi. Có thể tiếp tục bằng biểu mẫu |
| Đăng nhập OAuth không chuyển về web | Kiểm tra provider, khóa công khai và URL `/dang-nhap/callback` trong cấu hình Supabase |
| Đơn chưa được xác nhận thanh toán | Đối chiếu môi trường SePay Test mode, webhook, mã đơn, số tiền và log backend |

Hướng dẫn xử lý chi tiết nằm trong [SETUP](docs/SETUP.md) và [RUNBOOK](docs/RUNBOOK.md). Khi gửi lỗi, che thông tin đăng nhập, khóa dịch vụ và chuỗi kết nối.

## 6. Kiểm tra và kiểm thử

| Lệnh tại gốc repo | Phạm vi |
| --- | --- |
| `npm run lint` | Kiểm tra quy tắc mã nguồn của cả hai workspace |
| `npm test` | Chạy bộ kiểm thử backend |
| `npm run test -w web` | Chạy kiểm thử xử lý frontend |
| `npm run build` | Build backend và frontend |
| `node tools/contract-check.mjs apps/api --strict-routes` | Đối chiếu schema và các route với hợp đồng API |
| `npm run test:ui -w web` | Chạy bộ kiểm tra giao diện Playwright |
| `npm run test:ui -w web -- --config playwright.kit-ai.config.ts` | Chạy riêng hồi quy Kit AI đã tích hợp |
| `npm run test:ui -w web -- --config playwright.storefront-preview.config.ts` | Kiểm tra giao diện/header/menu với localhost riêng của PR #1015 |
| `npm run test:ui -w web -- --config playwright.promotions.config.ts` | Kiểm tra trang chi tiết ưu đãi bằng API mô phỏng của PR #1015 |
| `npm run test:ui -w web -- --config playwright.promotion-preview.config.ts` | Kiểm tra ưu đãi/catalog với dữ liệu bộ nhớ của PR #1015 |
| `npm run smoke:live` | Kiểm tra khả năng đáp ứng các route trên website demo |

Trước lần chạy Playwright đầu tiên, cài trình duyệt Chromium:

```bash
npm exec -w web -- playwright install chromium
```

Cấu hình UI hiện kiểm tra ở desktop `1366 × 900` và mobile `390 × 844`. Các bộ UI dùng phản hồi API mô phỏng khi được khai báo trong tệp kiểm tra. Kết quả đó được phân biệt với ca kiểm thử dùng database, SePay hoặc Gemini thật.

`npm test` tại gốc repo chỉ chạy backend, không thay cho kiểm thử frontend hoặc Playwright. Kết quả và minh chứng theo từng đợt được lưu tại [docs/testing](docs/testing) và [nhật ký sử dụng AI](docs/ai-logs/AI_USAGE_LOG.md).

### Xem thử riêng giao diện ưu đãi và storefront

Công cụ preview đã tích hợp từ [PR #1015](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1015). Sau khi cài dependencies, chạy tại gốc repo:

```bash
npm run prisma:generate -w api
npm run build -w api
node scripts/preview-storefront.cjs
```

Mở [http://127.0.0.1:4181](http://127.0.0.1:4181). Giữ tiến trình này chạy khi sử dụng các cấu hình `playwright.storefront-preview.config.ts` và `playwright.promotion-preview.config.ts`.

Bản xem thử dùng giao diện React và dịch vụ catalog/ưu đãi trên dữ liệu bộ nhớ, có tài khoản quản trị mẫu và giỏ tạm. Công cụ không tải `.env`, không nối database hoặc thanh toán thật. Đóng rồi mở lại sẽ mất dữ liệu thử. Dùng hướng dẫn mục 5 khi cần chạy đầy đủ backend và database phát triển.

## 7. Triển khai hệ thống

| Thành phần | Môi trường | Cấu hình trong repo |
| --- | --- | --- |
| Frontend | [Vercel](https://ecommerce-dayora-project.vercel.app/) | [vercel.json](vercel.json) |
| Backend | [Render](https://ecommerce-dayora-project.onrender.com/api/health) | [render.yaml](render.yaml) |
| Database | PostgreSQL trên Supabase | Schema và migration trong `apps/api/prisma/` |

### Backend trên Render

1. Chọn đúng commit cần triển khai và cấu hình các biến môi trường của API.
2. Build bằng lệnh đã khai báo trong `render.yaml`.
3. Áp dụng migration bằng `prisma migrate deploy` trước khi khởi động phiên bản mới. Lệnh start trong `render.yaml` đã bao gồm bước này.
4. Kiểm tra `/api/health` và đối chiếu trường `sha` với commit đang Live.

### Frontend trên Vercel

1. Import repo với Root Directory ở gốc repo và framework Vite.
2. Dùng cấu hình trong `vercel.json`, build với `VITE_API_URL=/api`, xuất kết quả tại `apps/web/dist`.
3. Kiểm tra rewrite `/api/:path*` trỏ tới đúng backend trên Render.
4. Kiểm tra API qua tên miền web, tải lại trực tiếp các trang và thử đăng nhập bằng trình duyệt.

Khi frontend phụ thuộc thay đổi API, triển khai backend tương thích trước frontend. Biến môi trường, database và webhook phải thuộc cùng môi trường kiểm tra. Thanh toán của đồ án sử dụng **SePay Test mode**.

Quy trình vận hành, cấu hình OAuth và kiểm tra sau triển khai được trình bày trong [RUNBOOK](docs/RUNBOOK.md) và [hướng dẫn Vercel](docs/VERCEL-DEPLOY.md).

## 8. Các đường dẫn giao diện

| Đường dẫn | Nội dung |
| --- | --- |
| `/` | Trang chủ |
| `/san-pham` | Danh mục, tìm kiếm, lọc và sắp xếp |
| `/san-pham/:slug` | Chi tiết sản phẩm |
| `/uu-dai/:id` | Chi tiết chương trình ưu đãi đã tích hợp |
| `/tao-bo` | Kit Builder và trợ lý AI |
| `/dang-ky`, `/dang-nhap` | Đăng ký, đăng nhập |
| `/dang-nhap/callback` | Xử lý kết quả OAuth |
| `/gio-hang` | Giỏ hàng |
| `/thanh-toan` | Thông tin giao hàng và tạo đơn |
| `/don-hang/:id` | Chi tiết đơn hàng và thanh toán QR |
| `/thanh-toan/ket-qua` | Kết quả thanh toán |
| `/tai-khoan` | Hồ sơ, lịch sử đơn và thông tin của khách hàng |
| `/admin` | Khu vực quản trị, yêu cầu quyền Admin |
| `/ve-chung-toi`, `/about` | Giới thiệu DAYORA |
| `/chinh-sach-bao-mat` | Chính sách bảo mật trên ứng dụng |
| `/privacy-policy/`, `/data-deletion/` | Trang chính sách và hướng dẫn xóa dữ liệu phục vụ cấu hình OAuth |

## 9. Thành viên và phân công

| Thành viên | Vai trò | Phụ trách chính |
| --- | --- | --- |
| Liêm | PM / BA | Phân tích yêu cầu, điều phối và tổng hợp báo cáo |
| Đạt | Product Designer | UI/UX, hệ thiết kế và tài nguyên giao diện |
| Thành | Frontend khách hàng | Các trang và tương tác dành cho khách hàng |
| Phúc | Frontend quản trị | Giao diện và chức năng quản trị |
| Hoàn | Backend khách hàng | API khách hàng, giỏ hàng và giao dịch |
| Châu | Backend quản trị và dữ liệu | API quản trị, schema và dữ liệu |
| Ngọc | QA / Tester | Ca kiểm thử, ghi nhận lỗi và minh chứng |
| Kiệt | DevOps | Tích hợp, môi trường và triển khai |

Phân công chi tiết và tiến độ được quản lý tại [ROLES](docs/ROLES.md), [ROADMAP](docs/ROADMAP.md), [PHASES](phases/PHASES.md) và GitHub Issues.

## 10. Tài liệu và quy trình đóng góp

| Nội dung | Tài liệu |
| --- | --- |
| Mục lục và thông tin dự án | [HOME](HOME.md), [PROJECT](PROJECT.md) |
| Yêu cầu và nghiệp vụ | [REQUIREMENTS](REQUIREMENTS.md), [quy trình nghiệp vụ](docs/business-workflow.md), [vai trò và quyền](docs/user-roles.md) |
| Thiết kế giao diện | [Hệ thiết kế DAYORA](design/DESIGN-SYSTEM.md) |
| API và cơ sở dữ liệu | [API-CONTRACT](docs/API-CONTRACT.md), [Prisma schema](apps/api/prisma/schema.prisma) |
| Cài đặt và vận hành | [SETUP](docs/SETUP.md), [RUNBOOK](docs/RUNBOOK.md), [VERCEL-DEPLOY](docs/VERCEL-DEPLOY.md) |
| Kiểm thử | [TEST-PROCESS](docs/TEST-PROCESS.md), [TEST-CASES](docs/testing/TEST-CASES.md), [Kit AI](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/8ebd8787d303bdcbd10106b10aa97d0b7e01702a/docs/testing/KIT-AI-EXPERIENCE.md) |
| Quyết định và tiến độ | [DECISIONS](docs/DECISIONS.md), [CHANGELOG](docs/CHANGELOG.md), [PROGRESS](docs/PROGRESS.md) |
| Báo cáo và demo | [REPORT-OUTLINE](docs/REPORT-OUTLINE.md), [DEMO-SCRIPT](docs/DEMO-SCRIPT.md) |
| Ưu đãi, catalog và điều hướng mới | [Bàn giao storefront](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/645185c987ac826fba27568aa0559c57d68e1297/docs/testing/STOREFRONT-DELIVERY.md), [header/menu và ảnh bìa](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/645185c987ac826fba27568aa0559c57d68e1297/docs/testing/NAVIGATION-REFINEMENT.md) |
| Nguồn tài nguyên | [SOURCE-INVENTORY](docs/SOURCE-INVENTORY.md) |
| Sử dụng AI | [AGENTS](AGENTS.md), [quy tắc ghi log](docs/ai-logs/ai-logging-rules.md), [AI_USAGE_LOG](docs/ai-logs/AI_USAGE_LOG.md) |

Khi đóng góp, tạo nhánh theo công việc được giao, giữ nguyên thay đổi của thành viên khác và cập nhật tài liệu liên quan. Pull Request cần mô tả nội dung thay đổi, lệnh đã kiểm tra và minh chứng tương ứng. Không đưa `.env`, thông tin đăng nhập, khóa dịch vụ hoặc dữ liệu cá nhân thật vào repo.

Nhật ký AI được ghi theo từng thành viên và chỉ nối thêm. Tài liệu và mã bài tập cũ đã được [lưu riêng](docs/history/HOMEWORK-ARCHIVE.md), không thuộc bản phát hành ứng dụng DAYORA hiện hành.

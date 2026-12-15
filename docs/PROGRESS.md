---
tags: [progress, snapshot]
---
# Tiến độ repo chung — cập nhật tới P6

> Các bảng task/số liệu ngày 11/12 bên dưới là snapshot lịch sử. Cập nhật tài liệu ngày 16/12 tại cuối tệp dẫn tới mô tả kiến trúc/nghiệp vụ hiện hành. Không dùng số liệu lịch sử để kết luận trạng thái QA hoặc môi trường hôm nay.

> Cập nhật ngày 11/12/2026 (UTC+07), theo GitHub của `liemnguyen-work/ecommerce-dayora-project` và nguồn đối chiếu [853917f](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/853917fac854fd56afb4524b1e433a96a4e1f9bb). [Bảng task](ROADMAP.md) · [Quyết định](DECISIONS.md) · [PR tài liệu P6 #805](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/805).

## Cách đọc trạng thái

- **Issue đóng/mở:** lấy từ GitHub, không tự suy ra từ việc có file hoặc có PR đã merge.
- **Code đã có:** có thể đối chiếu trong nguồn dưới đây; chưa có nghĩa cấu hình QA/Production, dữ liệu thật hoặc kiểm thử OAuth/AI đã đạt.
- **Nghiệm thu:** cần đúng SHA, môi trường và kết quả kiểm thử có bằng chứng. Bản cập nhật này chỉ đọc GitHub/mã nguồn, không gọi AI, chạy giao dịch, seed/migration hoặc xác minh biến môi trường.
- Bảng ROADMAP hiện có 88 task cha (10 bài tập, 78 đồ án); chưa bao gồm đầy đủ các task P6 bổ sung. PM/PD/BD2 có ô “—” ở cột P6 chỉ vì bảng chưa có task tương ứng, không phải kết luận họ không có việc P6.

## P6 — trạng thái task cha trên GitHub

Chín task P6 có trong ROADMAP hiện đều OPEN tại lần đọc này. Không chuyển sang hoàn thành chỉ vì có code. Các số issue dưới đây thuộc repo nhóm.

| Mã task | Issue nhóm | Trạng thái GitHub |
|---|---|---|
| PRJ-P6-BD1-1 | [#103](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/103) | OPEN |
| PRJ-P6-FD1-1 | [#104](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/104) | OPEN |
| PRJ-P6-QA-1 | [#105](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/105) | OPEN |
| PRJ-P6-DO-1 | [#106](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/106) | OPEN |
| PRJ-P6-BD1-2 | [#107](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/107) | OPEN |
| PRJ-P6-BD1-3 | [#108](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/108) | OPEN |
| PRJ-P6-FD1-2 | [#109](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/109) | OPEN |
| PRJ-P6-FD2-1 | [#110](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/110) | OPEN |
| PRJ-P6-FD2-2 | [#111](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/111) | OPEN |

## P6 — phần có thể đối chiếu trong repo

| Phần việc | Bằng chứng mã/tài liệu | Giới hạn cần nghiệm thu |
|---|---|---|
| AI đọc mô tả và hội thoại Kit | [KitController](../apps/api/src/kit/kit.controller.ts), [KitAiService](../apps/api/src/kit/kit-ai.service.ts), [KitBuilderPage](../apps/web/src/pages/KitBuilderPage.tsx) | Có route `ai-parse` và `ai-chat`; chưa xác minh quota/key/model hoặc gọi thật trong lượt này. |
| Đăng nhập Google/Facebook | [AuthController](../apps/api/src/auth/auth.controller.ts), [LoginPage](../apps/web/src/pages/LoginPage.tsx), [router](../apps/web/src/App.tsx) | Có OAuth và callback trong code; còn phải kiểm cấu hình provider/redirect của đúng môi trường và luồng đăng nhập thật. |
| Quản trị | [AdminPage](../apps/web/src/pages/AdminPage.tsx), [admin.css](../apps/web/src/admin.css) | Có trang và style; không tự xác nhận responsive/tìm kiếm/phân trang đã đạt từ việc file tồn tại. |
| Phạm vi cần đồng bộ | [D02, K13, D13–D16](DECISIONS.md) | Đã ghi vùng giao hàng, bán chạy, loại gợi ý giỏ, phân công CSS, điều hướng ADMIN và giữ hai API. Theo nguồn đối chiếu, header chưa có mục Quản trị và danh sách trang chủ chưa xếp theo lượng bán 30 ngày. |

### PRJ-P6-PM-2 — tài liệu

- Bước .1: D02 đã commit [a66acb2](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/a66acb200e880f459033d6cb9993377053489993); kiểm tra PR đã đạt.
- Bước .2: năm quyết định phạm vi đã commit [853917f](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/853917fac854fd56afb4524b1e433a96a4e1f9bb); kiểm tra PR đã đạt.
- Bước .3: tài liệu gốc, hướng dẫn mở phiên, hợp nhất bản nhật ký dư và tiến độ được cập nhật trong đợt này trên nhánh `prj/p6-pm-2`. Chờ reviewer của [PR805](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/805); không ghi đã merge hoặc đóng task.
- Bước .4: hướng dẫn phase và ROADMAP đồng bộ route/đường dẫn; ranh giới file P2/P6 ghi tại [ROUTES-AND-OWNERSHIP](../phases/ROUTES-AND-OWNERSHIP.md), trong cùng PR805, chờ review.
- Bước .5: kịch bản demo ghi đúng PRJ-P6-BD1-5 đã merge qua [PR798](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/798); tách lưu phiên bản trên dòng đơn Kit khỏi dữ liệu mua lẻ và yêu cầu kiểm chứng đúng bản triển khai trước demo. Đợt tài liệu này nằm trong PR805, chờ review.
- Bước .6 chưa được thực hiện trong đợt này.

## Số liệu issue/PR theo ROADMAP

Phần dưới lấy bằng script `npm run roadmap:report` lúc 02:38:27 ngày 11/12/2026 (UTC+07), không chỉnh tay số đếm. “Xong” trong bảng nghĩa là issue cha đã CLOSED. Số PR là theo tài khoản mở PR; số commit theo truy vấn tài khoản GitHub. Đây không phải bảng chấm đóng góp hoặc kết luận nghiệm thu, đặc biệt khi một người mở PR hộ người khác.

## Tổng quan

Bài tập: 10/10 · Đồ án: 8/78

| Vai | Thành viên | Bài tập xong | Đồ án xong | PR đã merge | Commit | Xong gần nhất |
|---|---|---|---|---|---|---|
| PM | Liêm (`liemnguyen-work`) | 2/2 | 1/6 | 70 | 282 | 2026-11-10 |
| PD | Đạt (`Dattran-ueh`) | 2/2 | 1/7 | 12 | 54 | 2026-11-10 |
| FD1 | Thành (`thanhnguyen31241022712-UEH`) | 1/1 | 0/14 | 23 | 110 | 2026-11-10 |
| FD2 | Phúc (`hngphc61`) | 1/1 | 0/9 | 14 | 58 | 2026-11-10 |
| BD1 | Hoàn (`Hoan1604`) | 1/1 | 0/15 | 32 | 197 | 2026-11-10 |
| BD2 | Châu (`nbchau571`) | 1/1 | 1/12 | 0 | 103 | 2026-11-10 |
| QA | Ngọc (`ngocnguyen31241024603`) | 1/1 | 2/7 | 25 | 52 | 2026-11-21 |
| DO | Kiệt (`TuanKiet-coder1`) | 1/1 | 3/8 | 10 | 49 | 2026-11-20 |

## Theo phase (xong/tổng, gồm bài tập)

| Vai | P0 | P1 | P2 | P3 | P4 | P5 | P6 |
|---|---|---|---|---|---|---|---|
| PM | 3/3 | 0/1 | 0/1 | 0/1 | 0/1 | 0/1 | — |
| PD | 3/3 | 0/2 | 0/1 | 0/1 | 0/1 | 0/1 | — |
| FD1 | 1/1 | 0/4 | 0/3 | 0/2 | 0/2 | 0/1 | 0/2 |
| FD2 | 1/1 | 0/2 | 0/1 | 0/2 | 0/1 | 0/1 | 0/2 |
| BD1 | 1/1 | 0/4 | 0/3 | 0/3 | 0/1 | 0/1 | 0/3 |
| BD2 | 2/2 | 0/3 | 0/3 | 0/1 | 0/2 | 0/2 | — |
| QA | 2/2 | 0/1 | 1/1 | 0/1 | 0/1 | 0/1 | 0/1 |
| DO | 3/3 | 0/1 | 0/1 | 1/1 | 0/1 | 0/1 | 0/1 |

## Cập nhật lần sau

Xuất số liệu ra một file riêng để đối chiếu, rồi cập nhật bảng và ghi lại thời điểm/nguồn; giữ phần P6 có bằng chứng ở trên:

`npm run roadmap:report -- --repo liemnguyen-work/ecommerce-dayora-project --out <file-so-lieu-rieng>`

Script đọc ROADMAP và issue của repo nhóm; không tự bổ sung task chưa có trong ROADMAP, kiểm chứng môi trường hoặc bảo toàn phần đối chiếu P6 nếu ghi thẳng đè file này. Không chạy tạo issue hay đóng task chỉ để làm số liệu khớp code.

## Phần bổ sung catalog và giỏ — PM chấp nhận ngày 15/12/2026

PM Liêm đã tự kiểm tra và chấp nhận ba phần bổ sung: nhãn phần trăm giảm giá trên thẻ sản phẩm, gợi ý sản phẩm bổ sung trong giỏ hàng và quản trị Product/Category gồm tạo/sửa sản phẩm, quản lý nhóm hàng và tồn kho. Đối với đúng đợt bổ sung này, không cần thêm vòng review hoặc yêu cầu QA kiểm thử lại. Quyết định không mở rộng sang các thay đổi mới hoặc các phần khác của hệ thống. Xem [K14 ngày 15/12/2026](DECISIONS.md#k14-catalog-cart-acceptance-20261215).

Trạng thái hiện hành: **PM Liêm đã tự kiểm tra và chấp nhận**. Các mục ngày 13/12 bên dưới là lịch sử, không còn là yêu cầu chờ review hoặc giao QA chạy tiếp cho ba phần này. Giữ kết quả tự động/local và kết quả QA cũ theo đúng nguồn.

### Lịch sử bổ sung local — 13/12/2026

PM Liêm giao thêm biểu mẫu Product, xóa Category rỗng có bảo vệ FK, gợi ý tối đa bốn sản phẩm trong giỏ và badge giảm giá dùng chung; D14 được điều chỉnh có giữ lịch sử ngày 11/12. Nhánh feat/catalog-cart-completion từ nguồn main đã xác minh 7e0bafd3fdeee0bac0f4a032eceb3dfd3deb3e46, chưa commit/push/PR/deploy.

Kiểm tra local: backend 522/522; nhóm liên quan sau thay đổi cuối 79/79; web unit 18/18; UI Chromium 36/36 ở 1366×900 và 390×844; lint/build đạt; strict contract 0 lỗi, 0 ghi chú. UI dùng API giả, backend test dùng Prisma mock; chưa nghiệm thu PostgreSQL/deployed QA thật. Không sửa dữ liệu QA/production hoặc TEST-CASES.md Ngọc đang cập nhật. Không tự đóng task hoặc ghi QA của thành viên khác hoàn tất.

Chi tiết file, minh chứng và kế hoạch kiểm tra tham khảo đã được cập nhật theo K14: [biên bản bổ sung](testing/CATALOG-CART-COMPLETION-RESULTS.md), [ca/QA guide mới](testing/CATALOG-CART-COMPLETION.md). Nhật ký Liêm nối mục LIEM-20261213-CATALOG-CART-001.

### PM duyệt demo và cho phép commit local — 13/12/2026

Liêm đã xem demo nhánh feat/catalog-cart-completion và xác nhận giao diện ổn; cho phép tạo commit local. Đây là duyệt demo dữ liệu mẫu, chưa thay cho review kỹ thuật/QA với DB thật. Bước bàn giao dừng trước push/PR/merge/deploy. Các giới hạn kiểm thử của biên bản bổ sung vẫn giữ nguyên. Nhật ký nối mục LIEM-20261213-CATALOG-CART-004.

### Bàn giao PR theo yêu cầu PM — 13/12/2026

Liêm yêu cầu push nhánh feat/catalog-cart-completion và mở PR sau khi đã commit b4a957d. Tích hợp main 9acdc5bac8de1daae8214b56ba8d32c770d8362e không conflict; backend 525/525, web unit 18/18, lint/build và strict contract đạt. Web không đổi so với bản UI 36/36; ảnh local được giữ. GitHub CI/reviewer/QA chỉ ghi đạt khi có kết quả thực tế; không tự merge/deploy. Nhật ký nối mục LIEM-20261213-CATALOG-CART-005.


## Bản xem thử ưu đãi — 16/12/2026

Đã triển khai trên nhánh riêng feat/promotion-detail-preview-20261216 từ main 6aef82c. Trang chi tiết đọc dữ liệu quản trị, có voucher/điều kiện/time và đích sản phẩm. Local có 8 SKU/6 Product giảm giá. Tự kiểm: API 578/578, unit web 20/20, UI ưu đãi 20/20, hồi quy 36/36, local 2/2, lint/build/contract/schema đạt. Kết quả là kiểm tra kỹ thuật với mock/in-memory, không gán thành QA đã chạy bản này. Chưa push/deploy, chưa áp migration/giá lên DB, chờ PM xem localhost. [Biên bản](testing/PROMOTION-DETAIL.md).


## Localhost ba ưu đãi và catalog mới — 16/12/2026

Bổ sung hai chương trình có voucher và nhóm hàng thực. Catalog theo yêu cầu trình bày, giá giảm/giá gạch gọn, voucher căn giữa. Tự kiểm mới: 20 ca UI ưu đãi, 36 hồi quy cũ, 6 ca local, 20 unit web, lint/build/type check và contract đạt. Đọc ảnh 320/390/1440/1918 px. Chưa commit/push/deploy hoặc áp migration/dữ liệu thật. [Chi tiết](testing/PROMOTION-CATALOG-REFINEMENT.md).


## Giao diện cửa hàng theo yêu cầu trình bày, chờ PM duyệt — 16/12/2026

Đã sửa banner, About và hover/pressed/add feedback. Tự kiểm 14 UI mới + 36 hồi quy + 20 ưu đãi + 6 local, lint/build đạt. Xem 15 tổ hợp viewport và hai thao tác chạm. Giữ QA/nghiệp vụ và chưa đẩy mã hay ghi DB thật. [Minh chứng](testing/STOREFRONT-EXPERIENCE.md).


## Bản gom theo yêu cầu PM — 16/12/2026

Phần dưới trang chủ và FAQ hoàn tất trên local, các thay đổi trước về ưu đãi/catalog/hero/About vẫn được giữ. Tự kiểm toàn bộ: backend 578, web unit 20, UI 88 ca đều đạt, lint/build/schema/type check/contract đạt. Xem năm độ rộng, không lỗi tài nguyên/tràn ngang. PM đã yêu cầu commit/push/tạo một PR. Không merge/deploy hoặc ghi dữ liệu thật. [Bàn giao](testing/STOREFRONT-DELIVERY.md).


## Tinh chỉnh cuối trang chủ trong PR #1015 — 16/12/2026

Kit demo đã có ba ví dụ chỉ gồm món thiết yếu, tổng tiền tự tính và link Tạo bộ giữ đủ thông tin. Story kết hợp nền xanh nhạt/số lớn/ảnh ngang với cuộn/tab, mobile giữ vuốt ngang. Frontend lint/build, 24 unit và 26 UI đạt. Rà năm độ rộng và typing/replay/hover đạt. PM cho phép push tiếp nhánh hiện có, không tự merge/deploy hoặc thay phần QA. [Bàn giao mới nhất](testing/HOME-DEMO-REFINEMENT.md).


## Điều hướng dùng chung trong PR #1015 — 16/12/2026

Đã chỉnh header/menu và bìa theo ảnh PM, đưa back-to-top ra App và đổi dấu phân cách tiêu đề tab. Tự kiểm cuối: 24 unit, 38 storefront/nav + 36 hồi quy cũ + 20 ưu đãi + 6 local = 100 UI đạt. Lint/build đạt, 70 lượt route/viewport không page error/tài nguyên/tràn ngang. Tệp QA và backend giữ nguyên, tiếp tục push nhánh hiện có theo yêu cầu. [Bàn giao](testing/NAVIGATION-REFINEMENT.md).
## Đồng bộ tài liệu sau README — 16/12/2026

PM xác nhận README ổn và yêu cầu rà tài liệu còn lệch, giữ nguyên code/website. Đã hoàn thiện ARCHITECTURE với quan hệ dữ liệu và các luồng, cập nhật business-workflow/user-roles theo service, bổ sung mục lục, lệnh setup, URL và checklist bàn giao, căn dàn ý báo cáo theo nhóm chức năng DAYORA. Không đánh dấu checklist đã đạt, không sửa snapshot issue, lịch sử triển khai hoặc kết quả QA. Mô tả theo nhánh hiện hành, phần Kit AI đã push tại 8ebd878 chưa được tự ghi là đã merge/deploy. Nhật ký nối mục LIEM-20261215-AI-UX-7B31-008.


### Bàn giao tài liệu bằng PR riêng

PM chấp nhận README/tài liệu và yêu cầu commit, push, tạo PR. Nhánh docs/readme-handoff-20261216 xuất phát từ main 6aef82c, giữ nguyên code và dữ liệu QA vừa tích hợp trên main. Phần Kit AI giữ tại [PR #1013](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1013), các liên kết minh chứng của tính năng trỏ tới commit 8ebd878 để không tạo liên kết nội bộ hỏng trước khi merge. Không tự merge hoặc triển khai. Nhật ký nối mục LIEM-20261215-AI-UX-7B31-010.
## Cải thiện trải nghiệm Kit AI — 15/12/2026

Phạm vi PM đã chấp thuận gồm giữ nhu cầu qua câu tiếp nối, hỏi lại thông tin thiếu, tóm tắt có thể chỉnh và thể hiện đồ mang sẵn đã đáp ứng đủ. Triển khai trong checkout/nhánh riêng feat/kit-ai-experience-20261215 từ main 8b28f06. Kết quả tự kiểm được ghi trong [biên bản kỹ thuật](testing/KIT-AI-EXPERIENCE.md), không cộng vào kết quả QA của Ngọc. Theo yêu cầu trực tiếp của PM, không giao thêm vòng QA cho đúng đợt này. Trạng thái commit/push/triển khai chỉ ghi khi đã thực hiện, không suy từ việc code và test local đã có.


### Phản hồi PM về bản local Kit AI

PM yêu cầu thu gọn phần tạo bộ thay vì dùng vùng AI rộng đã đề xuất. Bản local đã đổi thành form/AI gọn bên trái, danh sách món và tổng tiền cạnh nhau, tóm tắt mở theo nhu cầu. Có 24/24 ca UI cho phiên bản này, giữ unit web 29/29 và backend từ mốc 591/591. Tài liệu và minh chứng phiên bản mới dẫn tại [KIT-AI-EXPERIENCE](testing/KIT-AI-EXPERIENCE.md). PM chưa xác nhận đã thử và chấp nhận bản sửa sau phản hồi. Không push, merge hoặc triển khai.


### Bàn giao nhánh Kit AI theo yêu cầu PM

Liêm đã chấp nhận khung AI theo yêu cầu trình bày và cho phép commit/push. Phạm vi bàn giao gồm xử lý ngữ cảnh, hỏi bổ sung, tóm tắt, giải thích đồ đã mang đủ và bố cục theo yêu cầu trình bày. Kiểm tra cuối: UI 26/26, unit web 29/29, lint/build web đạt. Mốc backend 591/591 thuộc lượt xử lý trước, không ghi thành kiểm tra Gemini thật. Nhánh xuất phát từ main 8b28f06, đã đối chiếu lại origin/main trước commit. Giữ riêng các PR QA và phần tài liệu catalog đang mở. Nhật ký LIEM-20261215-AI-UX-7B31-006 ghi yêu cầu bàn giao, trạng thái thực tế của commit/push được xác nhận bằng kết quả Git.


## Trạng thái website và repo DAYORA

Website đã triển khai mã chức năng0481114. Các PR1013/1015/1016/1017 đã merge, Vercel/Render và các kiểm tra đợt bổ sung cuối có minh chứng. Đã rà remote, fork, submodule và cấu hình build/deploy. Các ghi chú bàn giao cũ ở trên là lịch sử. [Thông tin hệ thống](FINAL-WEBSITE-BASELINE.md).

# Ca bổ sung: quản trị catalog, gợi ý giỏ và nhãn giảm giá

## Trạng thái hiện hành — 15/12/2026

**PM Liêm đã tự kiểm tra và chấp nhận. Không cần thêm vòng review hoặc QA kiểm thử lại ba phần bổ sung của đợt này**, theo [K14](../DECISIONS.md#k14-catalog-cart-acceptance-20261215). Các ca và lệnh dưới đây được lưu để tham khảo, giải thích hành vi và bảo trì. Chúng không phải danh sách đang giao QA chạy tiếp. Giữ nguyên Expected/Actual và minh chứng QA đã có.

## Nguồn phạm vi và lịch sử phối hợp ngày 13/12/2026

Phạm vi PM giao ngày 13/12/2026, nhánh `feat/catalog-cart-completion`, nguồn `7e0bafd3fdeee0bac0f4a032eceb3dfd3deb3e46` của repo nhóm đã được xác minh trực tiếp trước khi tạo worktree. PM đã duyệt demo giao diện, cho phép commit rồi push nhánh/mở PR; chưa tự merge/deploy. Tại mốc bàn giao này, các ca bổ sung từng chờ QA review. Trạng thái chờ đó được thay bằng K14 ngày 15/12/2026, các test nghiệm thu đã chốt giữ nguyên.

## Lịch sử phối hợp QA — 13/12/2026

Ngọc xác nhận đang sửa local `docs/testing/TEST-CASES.md` ở worktree `dayora-p6-qa-1.5`, nhánh `prj/p6-qa-1.5`, để ghi kết quả/minh chứng. Giữ nguyên tệp đó; không chuyển nhánh/stash/reset/clean hoặc sửa worktree của QA. Theo thông tin Ngọc cung cấp, chưa thấy chỉnh local ở AdminPage, CartPage, card, admin-catalog, DECISIONS, API-CONTRACT. Đây là xác nhận phạm vi của Ngọc, không phải tuyên bố kiểm tra được mọi thay đổi chưa push. Khi tích hợp, Ngọc giữ các kết quả cũ và đối chiếu các mã bổ sung dưới đây ở tệp riêng.

Các PR đang mở đã đối chiếu lúc bắt đầu: #766 (test Kit AI), #999 (sửa đọc số lượng đồ đã có). Không sửa các tệp Kit AI hoặc log cá nhân của hai nhánh này.

## Thiết kế phần bổ sung

- Giữ API tạo/sửa Product, SKU, giá/tồn/ẩn hiện. Thêm ProductEditor; Product mới không có SKU được thông báo và chọn sẵn trong biểu mẫu tạo SKU hiện có. Các lỗi giữ nội dung nhập; cập nhật danh sách nhóm khi vừa tạo nhóm mới.
- Category chỉ có một thực thể hiện có. `deleteMany` kèm `products: { none: {} }` là DELETE có điều kiện nguyên tử; không lọc status Product. Khóa ngoại Category–Product tiếp tục bảo vệ insert đồng thời. Không dùng kiểm tra count rồi DELETE vô điều kiện. Không migration.
- Gợi ý đọc giỏ của người đang đăng nhập; chấm 1 điểm cùng category, 1 điểm giao scenario. Xếp điểm DESC; bằng điểm giữ thứ tự query `isFeatured DESC, createdAt DESC, id ASC`. Chỉ sau khi lọc SKU ACTIVE và `stock - reserved > 0` mới lấy tối đa bốn Product. Tận dụng projection/giá catalog. Hiện truy vấn các ứng viên active rồi lọc/xếp trong bộ nhớ; phù hợp catalog nhỏ hiện tại, cần phân trang/truy vấn DB nếu quy mô tăng nhiều.
- Không chọn ngẫu nhiên SKU. Một SKU khả dụng → thêm nhanh; nhiều SKU → chi tiết. API add hiện có nhận cờ `onlyIfProductAbsent` để kiểm tra cả Product trong transaction Serializable; trùng Product hoặc tranh chấp ghi → 409, không tự retry tăng số lượng. Món mới thuộc `SINGLE`, không có Kit snapshot/version. Luồng thường không gửi cờ giữ hành vi cũ.
- Card chọn SKU giá bán thấp nhất; cùng SKU đó cung cấp giá gốc, sale và badge. Sale hữu hạn, không âm, thấp hơn giá gốc hữu hạn > 0; phần trăm làm tròn xuống. CSS mới đặt gần thành phần, không đổi `cart.css`, `admin.css`, token trong `index.css` của thành viên khác.

## Danh sách ca

| Mã | Thao tác/dữ liệu | Kỳ vọng |
|---|---|---|
| CC-ADM-01 | ADMIN tạo Product đủ tên/slug/category | 201; có id, chưa tự sinh SKU; UI hướng dẫn tạo SKU |
| CC-ADM-02 | Tạo SKU cho Product vừa tạo | Chọn sẵn Product; dùng quy tắc mã, giá, tồn hiện có |
| CC-ADM-03 | Sửa mô tả, chất liệu, guide, scenario, trạng thái/nổi bật | PATCH đúng DTO; không sửa SKU hoặc snapshot đơn cũ |
| CC-ADM-04 | Guest/CUSTOMER gọi các API ghi quản trị | 401/403 trước truy cập ghi; không mount editor cho người không có quyền |
| CC-ADM-05 | Thiếu trường, tên trắng, slug sai, enum sai hoặc null ở trường không nullable | 400 trước Prisma; form giữ dữ liệu |
| CC-ADM-06 | Slug trùng / category không hợp lệ | 409 / 400; không có cập nhật dở; UI giữ dữ liệu |
| CC-ADM-07 | Gửi hai lần khi request chưa xong | Nút/fieldset disabled và khóa gửi; chỉ một request |
| CC-ADM-08 | Ẩn rồi hiện lại Product | Dùng route hiện có; dữ liệu lịch sử được giữ |
| CC-CAT-01 | Xóa nhóm rỗng | Dialog xác nhận; DELETE 200 `{id}`; danh sách tải lại |
| CC-CAT-02 | Nhóm có Product, kể cả ẩn | 409; không xóa Product |
| CC-CAT-03 | Nhóm đã bị xóa | 404; UI giải thích, giữ dialog để đóng |
| CC-CAT-04 | Product phát sinh đồng thời lúc xóa | FK/conditional DELETE bảo vệ; 409; kiểm tra thêm PostgreSQL riêng |
| CC-CAT-05 | Tab/Enter/Escape trong dialog | Focus ban đầu ở Giữ lại; Escape hủy, trả focus; chưa xác nhận không ghi |
| CC-REC-01 | Product đã nằm trong dòng SINGLE hoặc Kit | Không gợi ý Product đó, kể cả SKU khác |
| CC-REC-02 | Product/SKU INACTIVE; stock=reserved; reserved>stock | Không gợi ý; stock=5,reserved=2 → available=3 |
| CC-REC-03 | Nhiều mức liên quan và nhiều ứng viên | Cùng nhóm+cùng scenario trước; fallback ổn định; tối đa bốn Product khác nhau |
| CC-REC-04 | Không có giỏ hoặc không có ứng viên | Fallback stable / khối rỗng phù hợp; không ghi DB từ GET |
| CC-REC-05 | Một / nhiều SKU khả dụng | Một → thêm 1 sau click; nhiều → chi tiết, không POST thêm |
| CC-REC-06 | Thêm mua lẻ vào giỏ có Kit và voucher | SINGLE; Kit/version/snapshot giữ nguyên; preview tính lại tiền hàng, voucher và phí |
| CC-REC-07 | Tồn thay đổi hoặc món đã được thêm ở lượt khác | Từ chối theo tồn hoặc 409; không tự tăng món/ghi dở |
| CC-REC-08 | Serialization/unique conflict | 409; không retry cộng số lượng |
| CC-REC-09 | Gợi ý đang tải/rỗng/API lỗi | Giỏ và checkout dùng được; voucher không bị xóa bởi lỗi gợi ý; có retry |
| CC-SALE-01 | Sale null/undefined/âm/NaN/Infinity/chuỗi; sale>=price | Không badge; không coi là giảm hợp lệ |
| CC-SALE-02 | Price<=0/NaN/Infinity | Không badge |
| CC-SALE-03 | 89.000 → 79.000; 10.000 → 9.999; sale=0 | “Giảm 11%”; “Giảm dưới 1%”; “Giảm 100%” |
| CC-SALE-04 | Nhiều SKU có giá khác nhau | Badge và giá đều lấy từ SKU đang được card chọn |
| CC-UI-01 | Home/catalog/related/recommendations | Dùng ProductCard chung, giá bán + giá gốc gạch + badge nhất quán |
| CC-UI-02 | Desktop 1366×900 và mobile 390×844 | Không tràn ngang trang; biểu mẫu, focus, dialog, thông báo dùng được; không pageerror |

## Lệnh kiểm tra local tham khảo

```bash
npm ci
npm run prisma:generate -w api
npm test -w api
npm test -w web
npx playwright install chromium
npm run test:ui -w web
npm run lint
npm run build
node tools/contract-check.mjs apps/api
```

Playwright tự bật Vite loopback `127.0.0.1:4173`, `VITE_API_URL=/api`, chặn request `/api/**` bằng dữ liệu giả từng test. Không dùng phiên ADMIN thật/DB thật. Ảnh là giao diện React đang chạy với **API giả local**, không phải minh chứng QA triển khai. Công cụ dev mới `@playwright/test` 1.66.0, nguồn npm/Microsoft Playwright, giấy phép Apache-2.0; không thêm vào runtime ứng dụng. `vitest` tận dụng công cụ workspace có sẵn.

<a id="qa-cần-kiểm-tra-tiếp-trên-môi-trường-riêng"></a>

## Kế hoạch đối chiếu môi trường riêng tại mốc 13/12/2026 — lưu tham khảo

Theo K14, các bước từng đề xuất bên dưới không còn là yêu cầu review hoặc QA kiểm thử lại cho đợt bổ sung đã được PM Liêm tự kiểm tra và chấp nhận. Giữ kế hoạch để tham khảo khi bảo trì hoặc có thay đổi mới, không điền kết quả Pass cho các bước chưa chạy.

1. Review các ca mới trước khi coi là test nghiệm thu. Giữ Expected/Actual cũ của Ngọc; khi chấp nhận phạm vi mới, dẫn tệp bổ sung thay vì ghi đè kết quả trước.
2. Tạo DB PostgreSQL **riêng** khớp schema, chạy migration theo quy trình cho DB riêng; tạo dữ liệu giả và tài khoản ADMIN/CUSTOMER riêng, không dùng full seed trên DB chung. Chưa có cấu hình DB test riêng được bàn giao cho lượt này.
3. Chạy API thật + web thật: tạo Product/SKU, sửa thông tin, hide/reactivate, category rỗng/có Product ẩn; đối chiếu DB và đơn cũ. Chạy hai kết nối tranh xóa category/thêm Product để kiểm tra FK thực tế.
4. Với gợi ý, thử dữ liệu active/inactive, reserved và nhiều SKU; hai tab thêm cùng Product/khác biến thể, cùng lúc với cập nhật giỏ; xác nhận 409/rollback/không cộng lặp ở DB thật.
5. Preview thực tế với voucher và địa chỉ để kiểm tiền hàng/phí giao đúng ShippingRate; xác nhận snapshot/version Kit trước–sau. Không lấy con số từ API giả làm bằng chứng pricing DB thật.
6. Chụp lại ảnh trên SHA đã được duyệt, ghi URL/môi trường/thời điểm/RuleSet/dữ liệu thử. Mọi thay đổi DB QA dùng chung cần kế hoạch riêng; task hiện tại không áp dụng lên đó.

Kết quả local và giới hạn nằm ở [biên bản riêng](CATALOG-CART-COMPLETION-RESULTS.md). Chưa thay Word/Figma hoặc mục lục báo cáo.

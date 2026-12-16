---
tags: [changelog]
---
# CHANGELOG — Thay đổi phạm vi và quyết định

Quy định môn học: mọi thay đổi lớn sau khi chốt scope phải ghi ở đây và giải thích tác động. Bài tập cũ đã [lưu riêng](history/HOMEWORK-ARCHIVE.md); các bản ghi thay đổi trước đây được giữ. Về [HOME](../HOME.md).

| Ngày | Thay đổi | Lý do | Tác động (chức năng, test, tiến độ) | Người duyệt |
|---|---|---|---|---|
| 01/11/2026 | Chuyển `AI_USAGE_LOG.md` và `ai-logging-rules.md` vào `docs/ai-logs/` | Gom hệ nhật ký AI vào một thư mục | Sửa link trong tài liệu và dòng đầu 8 log cá nhân; nội dung các mục log cũ giữ nguyên | chờ PM duyệt |
| 01/11/2026 | `REQUIREMENTS.md`: thêm R01–R07, đánh mã NFR01–NFR09, thêm AC01–AC10 và mục yêu cầu môn học | Phase, test, báo cáo trích các mã này | FR01–FR18 giữ nguyên; phần phi chức năng viết lại theo mã, giữ các ý riêng của bản cũ | chờ PM duyệt |
| 01/11/2026 | `PROJECT_PLAN.md` mục 2–3: thay 6 giai đoạn và CV01–CV17 bằng lịch P0–P7 và ROADMAP | Thống nhất một lịch, theo dõi bằng Issue | Vai trò (mục 1) và rủi ro (mục 4) giữ nguyên | chờ PM duyệt |
| 30/10/2026 (theo task; cần xác nhận) | K09: mở rộng phạm vi giao diện để dùng được trên desktop 1366×768 và mobile 390×844 | Đáp ứng yêu cầu responsive AC08 | Cần đối chiếu giao diện và kiểm thử ở cả hai kích thước; chưa xác nhận kết quả kiểm thử | Chưa xác nhận; QA xác nhận có áp dụng theo Liêm |
| Chưa xác nhận | K10: thay phương án giao diện phong cách portfolio | Theo task, phương án này chưa phù hợp mục tiêu website bán hàng | Cần điều chỉnh thiết kế và kiểm tra lại giao diện theo phương án thay thế K11 | Chưa xác nhận; QA xác nhận có áp dụng theo Liêm |
| Chưa xác nhận | K11: dùng bố cục phù hợp website bán hàng thay K10 | Hướng giao diện cần hỗ trợ người dùng xem và mua sản phẩm | Cần đối chiếu các trang và kiểm thử điều hướng; chưa xác nhận kết quả hoặc ảnh hưởng tiến độ | Chưa xác nhận; QA xác nhận có áp dụng theo Liêm |

| 26/11/2026 | Chuyển thanh toán VNPay Sandbox sang SePay (QR và webhook), theo [quyết định K12](DECISIONS.md#kỹ-thuật) | Nhóm không tự đăng ký được VNPay Sandbox | Đồng bộ tài liệu lõi và đặc tả đích; backend, giao diện, môi trường và kiểm thử được triển khai theo task riêng. Khối contract-data vẫn chờ BD1 sinh lại. Chưa xác nhận giao dịch Test mode đầy đủ. | Nhóm chốt cổng ngày 26/11/2026; chưa ghi nhận phản hồi giảng viên |

| 02/12/2026 | Thêm migration `20261201123000_add_payment_webhook_event` cho giao dịch webhook chưa khớp đơn theo D12 | Lưu đối soát và chống xử lý trùng | Đã áp dụng lên Supabase DAYORA; schema đã được đối chiếu; chưa kiểm thử giao dịch SePay thật | Liêm chốt phương án; Hoàn báo Châu đã review model/migration |

| 02/12/2026 | Thêm migration `20261202150000_payment_contract_fields` cho hai trường hợp đồng Payment | Hoàn yêu cầu bổ sung `responseCode` và `rawPayload` theo contract | `responseCode` có thể rỗng; bản ghi cũ có `rawPayload` mặc định `{}`; đã áp dụng lên Supabase DAYORA | Hoàn yêu cầu; chờ review triển khai |

| 10/12/2026 | Thêm migration `20261210222000_order_location` cho `Order.province` và `Order.district` nullable | Lưu đầy đủ tỉnh/thành và xã/phường khi checkout | Đã áp dụng trên Supabase DAYORA; đơn cũ giữ null; cần đồng bộ migration khi triển khai | Chờ Châu review |

| 10/12/2026 | Add nullable `CartItem.ruleSetVersion` (migration `20261210223000_cart_rule_version`) | Preserve kit rule version in cart | Applied to shared Supabase DAYORA; old cart items remain nullable; frontend must run `npm run db:migrate -w api` after merge | Pending review |

| 10/12/2026 | Add nullable `CartItem.kitSnapshot` (migration `20261210224500_cart_kit_snapshot`) | Preserve kit inputs for checkout | Applied to Supabase DAYORA; frontend must send snapshot and run `npm run db:migrate -w api` after merge | Pending review |


| 11/12/2026 | Lưu riêng bài tập và cấu hình công cụ cũ; cập nhật tài liệu theo Codex | Liêm yêu cầu repo tập trung vào đồ án DAYORA | ZIP 155 tệp đã kiểm; giữ apps, lịch sử Git, log cũ và 88 task; bỏ kiểm Buổi 2; link GitHub Pages bài tập có thể ngừng khi merge. Xem [ghi nhận lưu trữ](history/HOMEWORK-ARCHIVE.md). Chưa commit/push hoặc nghiệm thu web | Liêm đồng ý phạm vi; kết quả chờ Liêm review |


## 16/12/2026 — Trang chi tiết ưu đãi và danh sách giá giảm

Theo PM, thêm /uu-dai/:id và API detail, nối nội dung/điều kiện/voucher quản trị, giữ response list cũ. Migration thêm ba cột nullable và FK tới Voucher. Chuẩn bị 8 SKU/6 Product có salePrice mẫu cùng script vận hành mặc định dry-run, seed chỉ đặt giá khi tạo mới. Không thay code QA, checkout hoặc công thức giá. [Biên bản](testing/PROMOTION-DETAIL.md). Bản local chờ PM duyệt, chưa push/deploy hoặc áp DB.


## 16/12/2026 — Bổ sung hai ưu đãi và chỉnh catalog theo yêu cầu trình bày

Thêm dữ liệu Giữ mát cho ngày đi chơi (PICNIC50K/GN) và Uống mát, mang gọn (DAYORA10/BL). Nối bằng Promotion/Voucher hiện có, không tạo luật giảm riêng theo nhóm. Catalog có kiểu thẻ không khung trắng, giá gạch gọn và nút thêm giỏ rộng, giữ kiểu thẻ mặc định ở trang khác. Căn giữa mã voucher. [Minh chứng](testing/PROMOTION-CATALOG-REFINEMENT.md). Chưa commit/push/deploy hoặc ghi DB thật.


## 16/12/2026 — Banner, Về chúng tôi và phản hồi tương tác

Theo PM, chỉnh banner chữ/nhấn vàng/số liệu API/ví dụ bốn người, bố cục Về chúng tôi theo giao diện DAYORA, giữ tám thành viên và FAQ. Thêm hover/pressed/focus công khai cùng phản hồi thêm giỏ chỉ sau response thành công. Giữ nghiệp vụ, QA và các thay đổi ưu đãi trước đó. [Biên bản](testing/STOREFRONT-EXPERIENCE.md). Bản local chưa commit/push/deploy.


## 16/12/2026 — Hoàn tất phần dưới trang chủ, FAQ và bản gom

Đồng bộ marquee/story/kit demo/shelf/trips/offers/CTA/footer theo yêu cầu PM, giữ Bán chạy và ba ưu đãi. Bốn FAQ đã thống nhất, accordion có aria và animation. Giữ dữ liệu Kit mẫu cùng cảnh báo, không thay engine. Thêm preview portable loopback-only. PM yêu cầu gom ưu đãi/catalog/hover/banner/About và tài liệu trong một đợt commit/push/PR. [Bàn giao mới nhất](testing/STOREFRONT-DELIVERY.md).


## 16/12/2026 — Chốt Kit demo và kiểu câu chuyện trang chủ

Theo ảnh PM, thay snapshots minh họa bằng ba bộ món thiết yếu không có thẻ tùy chọn rỗng, tính tiền theo từng món và ghi rõ giá minh họa. Khối story dùng nền xanh nhạt/số bước lớn/ảnh ngang của bản cũ cùng tương tác cuộn và tab hiện tại. Giữ backend và QA, push tiếp cùng nhánh PR #1015 theo chỉ đạo Liêm. [Phạm vi và kiểm tra](testing/HOME-DEMO-REFINEMENT.md).


## 16/12/2026 — Điều hướng/menu, bìa và nút về đầu trang

Theo ảnh PM, header/menu chung dùng logo/nút tròn/panel phải, giữ tài khoản/giỏ/quyền ADMIN. Chỉ trang chủ có header trong suốt trên bìa, cuộn đổi nền sáng. Back-to-top đặt chung tại App, bỏ instance trùng. Tiêu đề tab dùng dấu -. Sửa wrap email ở màn hình 320 px, không đổi nội dung chính sách. Tiếp tục cùng PR #1015. [Minh chứng](testing/NAVIGATION-REFINEMENT.md).
## 15/12/2026 — Cải thiện trải nghiệm Kit AI

PM Liêm chấp thuận giữ ngữ cảnh, hỏi bổ sung, tóm tắt nhu cầu có thể chỉnh và phân biệt đã mang đủ với chưa chọn món. API ai-parse mở rộng context tùy chọn, giữ tương thích yêu cầu text-only và ai-chat. Không sửa engine tính bộ, giỏ, checkout, SePay, quản trị, schema hoặc cấu hình triển khai. Thêm kiểm thử độc lập, không sửa tệp QA. [Phạm vi, kết quả và lưu ý triển khai](testing/KIT-AI-EXPERIENCE.md).


### Điều chỉnh tiếp theo phản hồi PM — bố cục Tạo bộ theo yêu cầu trình bày

Thay vùng AI lớn bằng trợ lý nhỏ trong cột thông tin bên trái, thu gọn tóm tắt và đồ mang sẵn, giữ danh sách sản phẩm và tổng tiền cạnh nhau trong bố cục tạo bộ của DAYORA. Đổi món có ảnh và trạng thái đang chọn. Giữ bốn cải thiện logic và giữ nguyên backend. UI 24/24, web unit 29/29 và lint/build web đạt. Nguồn, giới hạn mô phỏng và minh chứng tại [biên bản](testing/KIT-AI-EXPERIENCE.md).


### Căn khung AI theo ảnh PM cung cấp

Giữ nhãn Kể chuyến đi của bạn, nội dung ví dụ và nút Điền giúp tôi sau khi gửi. Chuyển Làm mới vào tóm tắt mở rộng và đặt công cụ bổ sung ngoài khung xanh. Căn cỡ chữ trên cột hẹp và điện thoại. Không đổi nghiệp vụ hoặc bố cục các phần còn lại trong lượt này. UI 26/26, unit web 29/29 và lint/build web đạt, nguồn tại [biên bản](testing/KIT-AI-EXPERIENCE.md). Chưa triển khai hoặc nghiệm thu runtime.
| 15/12/2026 | Ghi nhận [K14](DECISIONS.md#k14-catalog-cart-acceptance-20261215): PM Liêm đã tự kiểm tra và chấp nhận ba phần bổ sung catalog/giỏ | PM xác nhận đã tự kiểm tra và yêu cầu kết thúc trạng thái chờ review/QA của đợt bổ sung | Không cần thêm vòng review hoặc QA kiểm thử lại nhãn giảm giá, gợi ý giỏ và quản trị Product/Category của đợt này. Giữ kết quả cũ theo đúng nguồn, các phần khác và CI không thay đổi | PM Liêm |


## 16/12/2026 - Đối chiếu số người và ngân sách Kit AI

Khắc phục trường hợp AI bỏ trống dữ liệu dù note nhắc đúng câu nhập. Đối chiếu khai báo rõ ràng, giữ ngữ cảnh khi chỉnh tiếp và phân biệt sức chứa thảm với số người. Không đổi Kit Engine hoặc các chức năng khác. [Kiểm tra và phạm vi](testing/KIT-AI-INPUT-FIX.md).


## Việt hóa chú thích và giải thích mã nguồn

Việt hóa phần chú thích còn tiếng Anh, bổ sung giải thích hàm, thành phần giao diện, mô hình dữ liệu và các bước xử lý chính. Thêm [hướng dẫn đọc mã](SOURCE-CODE-GUIDE.md) và [biên bản kiểm tra](testing/VIETNAMESE-SOURCE-COMMENTS.md). Giữ nguyên mã thực thi, dữ liệu cấu hình, chuỗi chỉ dẫn AI, lịch sử migration và các kết quả QA đã có.

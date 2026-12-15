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

| 15/12/2026 | Ghi nhận [K14](DECISIONS.md#k14-catalog-cart-acceptance-20261215): PM Liêm đã tự kiểm tra và chấp nhận ba phần bổ sung catalog/giỏ | PM xác nhận đã tự kiểm tra và yêu cầu kết thúc trạng thái chờ review/QA của đợt bổ sung | Không cần thêm vòng review hoặc QA kiểm thử lại nhãn giảm giá, gợi ý giỏ và quản trị Product/Category của đợt này. Giữ kết quả cũ theo đúng nguồn, các phần khác và CI không thay đổi | PM Liêm |

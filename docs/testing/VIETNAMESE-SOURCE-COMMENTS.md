# Việt hóa chú thích và giải thích mã nguồn

## Phạm vi thực hiện

Đối chiếu mã nguồn từ commit `ec63e929ec2c5ed03f6c8a8382acfa31a7fd7a25`. Đợt thay đổi này phục vụ yêu cầu chú thích và giải thích mã bằng tiếng Việt của đồ án.

| Nội dung | Kết quả |
| --- | --- |
| Tệp nguồn, cấu hình và công cụ đã rà | 278 tệp |
| Tệp thuộc ứng dụng/công cụ, không phải ca thử | 197 tệp |
| Tệp có thay đổi chú thích | 211 tệp, gồm 197 tệp ứng dụng/công cụ và 14 tệp kiểm thử |
| Chú thích được Việt hóa hoặc chuẩn hóa lời giải thích | 190 |
| Phần giải thích hàm/phương thức được bổ sung | 514 |
| Hàm có tên/phương thức có giải thích sau cập nhật | 545/545, gồm 31 vị trí đã có giải thích phù hợp |
| Mô hình Prisma được bổ sung vai trò | 19 |
| Chú thích còn nguyên đoạn diễn giải thuần tiếng Anh trong phạm vi rà | 0 |

Phạm vi thống kê gồm TypeScript/JavaScript do nhóm quản lý, CSS, HTML, schema Prisma, cấu hình và công cụ trong `apps/`, `scripts/`, `tools/`, workflow và các cấu hình gốc liên quan. “Hàm có tên” gồm khai báo hàm, phương thức, hàm gán biến và hàm được đặt tên trong thành phần React. Không dùng số này để khẳng định mọi hàm mũi tên ẩn danh trong JSX hoặc hàm gọi lại đều cần một khối chú thích riêng.

Tên hàm/biến, mã trạng thái, URL, ví dụ cấu trúc dữ liệu, chỉ thị công cụ và chuỗi chỉ dẫn gửi AI được giữ đúng tên kỹ thuật. Đây không phải các đoạn diễn giải tiếng Anh bị bỏ sót. Mã sinh tự động, thư viện và migration đã lưu không thuộc phạm vi sửa chú thích.

## Nội dung được bổ sung

- Giới thiệu vai trò của các tệp giao diện, mô-đun API, cấu hình và công cụ vận hành.
- Giải thích các hàm và thành phần giao diện của khách hàng, quản trị, xác thực, giỏ, checkout, đơn và ưu đãi.
- Giải thích quyền sở hữu dữ liệu, tồn khả dụng, giá kỳ vọng, khóa voucher, phiên bản quy tắc và bản chụp dữ liệu đơn.
- Giải thích tạo QR, xác thực webhook SePay, chống giao dịch trùng, xử lý hết hạn và thanh toán đến muộn.
- Giải thích nhu cầu, đồ mang sẵn, số lượng tối thiểu, giới hạn ngân sách và ranh giới xử lý của trợ lý AI.
- Bổ sung [hướng dẫn đọc mã](../SOURCE-CODE-GUIDE.md), liên kết từ README gốc, README frontend và HOME. Nối mục hoạt động vào nhật ký Liêm, giữ nguyên lịch sử trước đó.

## Cách kiểm tra bảo toàn mã

Đối chiếu từng tệp với commit gốc, chuẩn hóa khác biệt xuống dòng LF/CRLF của Git trên Windows trước khi so sánh.

| Loại tệp | Cách đối chiếu |
| --- | --- |
| TypeScript/JavaScript/TSX | So sánh cây cú pháp nguồn bỏ vị trí/chú thích và cây cú pháp mã JavaScript sau biên dịch. Các câu lệnh, kiểu, định danh, giá trị chuỗi và JSX được đối chiếu |
| CSS | So sánh cây quy tắc, bộ chọn, thuộc tính và giá trị sau khi bỏ nút chú thích |
| HTML | Bỏ chú thích rồi so sánh nội dung còn lại |
| Prisma, YAML, tệp môi trường mẫu và gitignore | Bỏ dòng chú thích/khoảng trắng trống rồi so sánh các dòng dữ liệu |
| Chỉ thị công cụ | Đối chiếu nguyên chỉ thị ESLint/TypeScript và tham chiếu công cụ |
| Phạm vi Git | Xác nhận không sửa migration, mã sinh, package/lockfile hoặc minh chứng QA cũ |

Kết quả: không phát hiện thay đổi mã thực thi, cấu trúc kiểu, quy tắc CSS, nội dung giao diện hoặc giá trị cấu hình. Danh sách tệp, kết quả đối chiếu và SHA-256 trước/sau nằm trong [bản ghi xác minh](evidence/vietnamese-source-comments/verification.json).

## Kết quả kiểm tra cục bộ

Môi trường chạy kiểm tra: Windows, Node.js `24.24.0`, thư viện cài từ lockfile bằng `npm ci`. Không thay phiên bản phụ thuộc của dự án. Prisma validate/generate dùng địa chỉ PostgreSQL minh họa tại localhost, không mở kết nối tới cơ sở dữ liệu thật.

| Lệnh/kiểm tra | Kết quả |
| --- | --- |
| `npm run prisma:validate -w api` | Schema hợp lệ |
| `npm run prisma:generate -w api` | Sinh Prisma Client thành công, tệp sinh được Git bỏ qua |
| `npm run lint` | Frontend và backend đạt |
| `npm test -w api -- --maxWorkers=2` | 66 tệp, 670/670 ca đạt |
| `npm test -w web` | 4 tệp, 35/35 ca đạt |
| `npm run build` | Backend NestJS và frontend TypeScript/Vite dựng thành công |
| Kiểm tra hợp đồng API theo lệnh dưới đây | 0 lỗi, 0 ghi chú |
| Đối chiếu chú thích, cây cú pháp, CSS và cấu hình | 211/211 tệp thay đổi giữ nguyên phần xử lý |
| `git diff --check` | Không có lỗi khoảng trắng |

```bash
node tools/contract-check.mjs apps/api --models Order,OrderItem,OrderStatusLog,Payment,Voucher,VoucherUsage,Review --routes /admin/orders,/orders,/payments,/reviews,/me --strict-routes
```

Lượt `npm test` đầu tiên chạy cùng các tác vụ kiểm tra khác có 5 ca vượt giới hạn 5 giây và 665 ca đạt. Chạy lại toàn bộ backend với tối đa hai tiến trình đạt 670/670. Không thay thời gian chờ, điều kiện kiểm tra, cấu hình kiểm thử hoặc kết quả mong đợi để đạt kết quả này. Các lỗi giả lập được in ra trong ca kiểm tra che giấu lỗi nội bộ hoặc webhook thất bại là đầu vào của ca thử, không phải sự cố cơ sở dữ liệu thật.

Đợt này không chạy lại kịch bản ghi PostgreSQL, seed, migration, Playwright, giao dịch SePay hay gọi Gemini thật vì phần xử lý và giao diện không thay đổi. Các kết quả QA trước đó được giữ nguyên. Bảng trên chỉ ghi những kiểm tra đã thực hiện cho đợt chú thích, không thay thế hay viết lại biên bản QA.

Không triển khai website hoặc thực hiện thao tác dữ liệu trong đợt cập nhật này.

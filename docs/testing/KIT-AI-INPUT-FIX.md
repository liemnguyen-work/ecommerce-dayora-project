# Khắc phục AI bỏ sót số người và ngân sách

## Nguyên nhân và phạm vi

Gemini có thể trả people/budget là null hoặc bỏ trường trong patch, dù note nhắc đúng yêu cầu. Backend bổ sung đối chiếu khai báo rõ ràng trong câu nhập trước khi trả snapshot cho biểu mẫu. Note không được dùng làm dữ liệu tính bộ.

Hỗ trợ các dạng 600k, 600000 đồng, 600.000 VND, ngân sách 600000, 1tr2 và 1,5 triệu. Câu điều chỉnh thêm/bớt người hoặc tăng/giảm tiền dùng ngữ cảnh trước yêu cầu, không cộng hai lần. Phân biệt sức chứa thảm, giá món, khoảng tiền và số tiền theo người. Giá trị chốt sau cùng được ưu tiên. Giữ dữ liệu cũ khi model tự trả null ở một yêu cầu không thay đổi trường đó. Cho phép khai báo chưa chốt số người hoặc bỏ ngân sách, tiếp tục từ chối số người ngoài 1–8 và dữ liệu model sai kiểu.

Chỉ sửa bộ chuyển đổi ai-parse. Không đổi giao diện, Kit Engine, sản phẩm, giá, tồn, giỏ, checkout, thanh toán, quản trị, schema, seed hay các tệp kiểm thử QA. Không bổ sung dịch vụ hay thư viện. Lỗi nhà cung cấp vẫn trả lỗi hiện có, không giả lập thành công hoặc tự mặc định số người/ngân sách. Câu mơ hồ ngoài các khai báo rõ ràng tiếp tục do AI diễn giải và người dùng có thể chỉnh form.

## Kiểm tra local

- Toàn bộ backend: 661/661 ca, 65 tệp.
- Kiểm thử mới: 28 ca khai báo và 11 ca tích hợp service với phản hồi nhà cung cấp mô phỏng, gồm lỗi null/thiếu/sai giá trị, chỉnh tiếp, chưa chốt, ngoài khoảng, lỗi upstream và contract text-only.
- Trạng thái giao diện: 35/35 ca.
- Kit AI desktop/mobile: 26/26 ca, phản hồi API mô phỏng.
- Lint và build cả hai ứng dụng đạt.
- Toàn bộ QA source và kết quả cũ giữ nguyên. Không ghi những kiểm tra local này là QA nghiệm thu hoặc thử Gemini thật.

Lệnh: npm test, npm run lint, npm run build, npm run test -w web, npm exec -w web -- playwright test --config playwright.kit-ai.config.ts.

## Triển khai

PM Liêm yêu cầu kiểm tra đầy đủ và cập nhật website. Kết quả main/CI/Render và yêu cầu Gemini thật sẽ được ghi bổ sung sau khi triển khai, không suy từ các kiểm thử mô phỏng trên.


## Trạng thái bàn giao PR #1016

Commit mã nguồn 8c2cf61 đã qua CI check và contract-check, Vercel preview thành công. PR: https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1016. CI check: https://github.com/liemnguyen-work/ecommerce-dayora-project/actions/runs/49649196346.

GitHub từ chối merge vì main yêu cầu một approval và require_last_push_approval, trạng thái REVIEW_REQUIRED. Repository không cho bật auto-merge. Không dùng admin bypass và không đổi bảo vệ nhánh. Backend production vẫn ở 740ab65, chưa triển khai bản sửa này và chưa kiểm tra Gemini thật của bản sửa. Cần thành viên khác approve lần đẩy cuối, sau đó merge và triển khai dịch vụ ecommerce-dayora-project trên Render. Khi Live, kiểm tra health qua Render/Vercel và thử lại các câu 3 người/600k, câu điều chỉnh tương đối và sức chứa thảm.

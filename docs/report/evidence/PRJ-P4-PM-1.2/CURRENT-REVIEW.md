# Tái hiện review R01–R05 ngày 11/12/2026

Nguồn nhóm: b0a5151ded32f533eb31a788e10e5b710ea5e5f8. Đây là kiểm tra local với Prisma mock, không dùng dữ liệu Supabase hoặc khóa thật.

1. Tạo checkout cô lập của đúng SHA, cài dependencies theo lockfile và chuẩn bị Prisma client nếu môi trường yêu cầu.
2. Copy current-http-review.spec.ts thành apps/api/src/kit/kit-rules-current-http-review.spec.ts trong checkout đó. Không sửa file test/code nghiệp vụ gốc.
3. Chạy từ root bằng PowerShell:

~~~powershell
$env:DAYORA_R05_REVIEW_OUTPUT = Join-Path $env:TEMP 'kit-current-observations.json'
npm test -w api -- kit-engine kit-budget-change kit-quantity-change kit-rules-current-http-review --reporter=json --outputFile=kit-rules-current-vitest.json
~~~

Kết quả đã quan sát: **66 ca, 64 Pass, 2 Fail, exit 1**. Hai ca Fail giữ assertion cũ về request chỉ lines và request thiếu dòng trước khi đổi. Hai ca mô phỏng cách gửi frontend hiện tại đều Pass. Không chỉnh Expected để làm toàn bộ suite Pass.

- current-rules-review.json: thời gian, nguồn, manifest Git blob và từng assertion.
- current-http-observations.json: request/response trên controller/service thật với dữ liệu mock.
- current-review-adapter.json: SHA-256 harness cũ, 12 assertion cũ giữ nguyên và các thay đổi adapter cho nguồn mới.
- current-http-review.spec.ts: harness chạy đúng đường dẫn ở bước 2; tên lưu trong báo cáo khác tên được runner ghi trong manifest.

Harness mock PrismaService trước import, thêm ShippingRate fixture và provider AI không được gọi. RuleSet fixture HTTP version=1 chỉ phục vụ test; ca validate riêng đọc 21 quy tắc từ kit-rules-v1.ts và không import seed.ts. Ứng dụng không kết nối database chung.

Đọc mã frontend cho thấy chooseSku giữ snapshot đầy đủ và quantity đi qua change. Hai ca HTTP thêm mô phỏng payload đó; không phải kiểm thử trình duyệt tự động.

Các kết quả lịch sử cùng thư mục được giữ nguyên, không cộng vào lượt 66 ca này. Dữ liệu thật, API QA và review của thành viên là phạm vi riêng.

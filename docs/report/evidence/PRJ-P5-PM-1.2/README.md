# Tái hiện bằng chứng PRJ-P5-PM-1.2

Nguồn đóng băng: **3bed36aa256ab95f4489a4027bfc9e3648b5df98**.

1. Dùng checkout cô lập của đúng SHA, cài dependencies theo lockfile và sinh Prisma client cục bộ. Không copy .env hoặc khóa thật; không chạy seed/migration.
2. Copy pm-web-protection-probe.spec.ts vào apps/api/src/common/ trong checkout đó. Đây là harness bằng chứng, không phải thay đổi API production.
3. Chạy từ root bằng PowerShell:

~~~powershell
$env:DAYORA_PM_PROTECTION_OUTPUT = Join-Path $env:TEMP 'dayora-protection-observations.json'
npm test -w api -- security --reporter=json --outputFile=security-results.json
npm test -w api -- src/auth/auth-rate-limit.spec.ts src/auth/auth.spec.ts src/common/pm-web-protection-probe.spec.ts --reporter=json --outputFile=protection-support-results.json
~~~

Kết quả đã quan sát: 5/5 và 30/30, exit 0 cho cả hai. Lượt cuối gồm 32 ca có sẵn + 3 probe; không cộng lượt .1.

AuthService trong probe cookie là mock trả dữ liệu/giá trị thử, nhưng dùng AuthController, configureSecurity và HTTP adapter thật. Probe CORS dùng endpoint echo không xác thực, không database. Không kết luận browser đã chấp nhận cookie HTTPS hoặc đã khai thác CSRF từ phép thử đó. Giá trị cookie được bỏ khỏi observations.

- web-protections-verification.json: thời điểm, tên từng ca, source hash, lượt đầu và giới hạn.
- probe-observations.json: status/header/response được chọn; không có giá trị cookie.
- pm-web-protection-probe.spec.ts: harness final. Lượt đầu dự đoán JSON hỏng 500 sai; Actual 400; đã sửa probe mới theo HTTP 400 mà không sửa code/test sẵn có.
- ../../../../results/T34.md: biên bản được lập mới từ kết quả local, không phải biên bản QA cũ.

Sau khi chạy, giữ harness ở thư mục bằng chứng; không để nhầm endpoint/test fixture thành API triển khai. Các gói runtime và test đã có được giữ nguyên.

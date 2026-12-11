# Tái hiện minh họa PRJ-P4-PM-1.3

## Phạm vi

Chạy controller, DTO, KitService, kit-engine và pricing/shipping thật tại SHA `b0a5151ded32f533eb31a788e10e5b710ea5e5f8`; chỉ mock Prisma và provider AI không được gọi. Fixture version1001 không phải RuleSet đã publish. Không dùng .env thật, seed, migration hoặc Supabase.

## Chuẩn bị

1. Tạo checkout/bản xuất Git cô lập của SHA trên, cài dependencies đúng package-lock. Giữ bản làm việc khác nguyên trạng.
2. Lấy `kit-report-cross-check.spec.ts` ở thư mục bằng chứng này, đặt bản sao vào `apps/api/src/kit/kit-report-cross-check.spec.ts` của bản cô lập. Không thay file test nghiệm thu hiện có.
3. Trong PowerShell tại thư mục gốc bản cô lập, chạy:

```powershell
$env:REPORT_SOURCE_SHA = 'b0a5151ded32f533eb31a788e10e5b710ea5e5f8'
$env:REPORT_OUTPUT = Join-Path (Get-Location) 'cross-check-results.json'
npm test -w api -- kit-engine kit-report-cross-check --reporter=json --outputFile=kit-report-vitest.json
```

Harness mock module PrismaService trước khi nạp controller/service. Không cần tạo .env hoặc Prisma connection để chạy hai suite trên. Không gọi hai route AI hay chạy toàn bộ ứng dụng kết nối DB.

## Kết quả cần kiểm tra

- 45 ca kit-engine và 6 ca harness cùng Pass ở lượt ghi nhận; các thay đổi nguồn khác cần ghi SHA và kết quả mới.
- Ba ca people1/4/5 đều HTTP201, từng dòng chênh0. Tổng có phí lần lượt260500/275500/365500đ; charter subtotal335500đ, vượt budget15500đ.
- Input chính khai owned cooler_bag capacityPeople5 và chọn boardgame qua lines. Ba controls kiểm riêng nguyên payload ngắn, món optional chưa chọn và phí giao.
- `verification.json` là bản tóm tắt từ Vitest, kèm hash nguồn; `cross-check-results.json` là output đầy đủ từ lần chạy.
- `qa-build-results.json` ghi ba HTTP500 từ API QA. Giữ riêng bằng chứng này; không dùng Pass local để đổi QA thành Pass.

## Quy ước fixture

Thảm4chỗ85000đ;set5suất45000đ;ly5000đ;gói khăn5lượt20000đ;cuộn rác5lượt15000đ;cooler5người100000đ(đã có nên0đ trong ba ca chính);boardgame5người60500đ được khách chọn. Đây là quy cách minh họa cho charter, không phải danh mục sản phẩm thật.

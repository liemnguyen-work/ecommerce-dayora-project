# Chương 3 · Kit Builder

Phạm vi: **PRJ-P4-PM-1.1**, **PRJ-P4-PM-1.2** và **PRJ-P4-PM-1.3 — Minh họa kết quả**. Mục 1 giữ mốc nguồn được dẫn tại phần đó; mục 2 cập nhật R01–R05 theo SHA b0a5151 ngày 11/12/2026, ghi rõ 64/66 ca đạt cùng hai giới hạn request cũ. Mục 3 giữ nguyên ba bảng tính tay–máy và bằng chứng fixture local, tách kết quả QA HTTP 500. Bước **.4 không thực hiện theo quyết định PM ngày 11/12/2026**, không đánh dấu đã hoàn thành kiểm tra kiến thức. Chưa xác nhận nghiệm thu dữ liệu Supabase.

## 1. Mô hình đầu vào (Input Model)

Kit Builder giúp khách chuẩn bị đồ theo chuyến đi và tận dụng vật dụng đã có, thay vì luôn mua nguyên một combo cố định. Người dùng cung cấp bốn nhóm thông tin: tình huống, số người, ngân sách và đồ tự mang. Engine dùng các thông tin này cùng quy tắc và dữ liệu sản phẩm để tính phần cần mua, giải thích kết quả và cảnh báo khi chưa đủ điều kiện.

### 1.1. Bốn nhóm tham số

| Tham số | Kiểu và giới hạn trong BuildKitDto | Ý nghĩa | Khi không gửi |
|---|---|---|---|
| `scenario` | Chuỗi, đúng một trong `PICNIC`, `DATE`, `BEACH`; bắt buộc | Chọn tình huống để áp dụng nhóm định mức tương ứng; cũng là căn cứ lọc SKU phù hợp tình huống. | Không hợp lệ; không tự suy đoán tình huống. |
| `people` | Số nguyên JSON từ 1 đến 8; bắt buộc | Quy mô nhóm dùng để xác định nhu cầu theo người và sức chứa cần đáp ứng. | Không hợp lệ; không tự lấy mặc định từ phía API. |
| `budget` | Số nguyên JSON >= 0; tùy chọn theo DTO | Mức tối đa khách muốn chi, đơn vị đồng; dùng để so với chi phí dự kiến và cảnh báo phần vượt. | Bỏ hẳn trường nghĩa là chưa giới hạn ngân sách. |
| `owned` | Mảng đối tượng `{ useType, quantity?, capacityPeople? }`; tùy chọn | Vật dụng khách tự mang; khấu trừ theo công dụng và lượng/sức chứa trước khi tính số lượng mua mới. | Engine dùng mảng rỗng, không khấu trừ vật dụng nào. |

Nguồn đối chiếu: [BuildKitDto và OwnedKitItemDto](../../apps/api/src/kit/kit.dto.ts), [engine tính bộ](../../apps/api/src/kit/kit-engine.ts), [giao diện nhập nhu cầu](../../apps/web/src/pages/KitBuilderPage.tsx).

### 1.2. Tình huống chuyến đi — scenario

- `PICNIC`: picnic ăn nhẹ, ví dụ đi công viên hoặc thảm cỏ.
- `DATE`: hẹn hò buổi chiều. Hai người là ví dụ thường gặp; DTO vẫn chấp nhận 1–8 người, không có ràng buộc riêng bắt buộc đúng hai người.
- `BEACH`: đi biển trong ngày; không mở rộng thành kịch bản cắm trại qua đêm.

Mã gửi lên API phải viết đúng như trên; tên hiển thị tiếng Việt không thay cho mã. Engine chỉ lấy quy tắc của tình huống đã chọn và SKU có danh sách tình huống chứa mã đó. Danh sách đồ đã có vẫn được đối chiếu theo `useType`, không phải theo tên sản phẩm hoặc ID SKU.

### 1.3. Quy mô nhóm — people

`people` phải là số nguyên từ 1 đến 8, bao gồm hai biên. Ví dụ `4` hợp lệ; `0`, `9`, `1.5` và chuỗi `"4"` không hợp lệ theo kiểm tra DTO. Số người làm thay đổi tổng nhu cầu; vật dụng dùng chung cần xét sức chứa, không mặc định mỗi người luôn mua một chiếc.

Giao diện có nút tăng/giảm trong khoảng 1–8. Kiểm tra tại giao diện hỗ trợ thao tác; API vẫn cần kiểm tra lại dữ liệu bằng DTO.

### 1.4. Ngân sách tối đa — budget

Ngân sách nhập bằng đồng, không kèm ký hiệu tiền hoặc dấu phân nhóm: gửi `300000`, không gửi `"300.000đ"`. Khi người dùng để trống ô ngân sách, giao diện bỏ trường `budget` khỏi JSON; engine không áp giới hạn ngân sách. Không dùng chuỗi rỗng hoặc `null` để thay cho thao tác bỏ trường.

Theo code đang đối chiếu, `budget: 0` là một giới hạn bằng không, khác với không gửi ngân sách; giá trị âm hoặc số lẻ không hợp lệ. Mốc 200.000đ không phải mức tối thiểu được DTO áp đặt. Engine hiện so ngân sách với `total = subtotal + shippingFee`, trong đó phí giao tạm tính là 30.000đ và có cờ `shippingFeeEstimated`. Phí thật còn phụ thuộc địa chỉ ở checkout; chưa thể kết luận bộ nằm trong ngân sách cuối cùng khi chưa biết phí giao thật. Engine cảnh báo vượt ngân sách, không tự nâng mức khách nhập.

**Điểm cần đồng bộ tài liệu:** [FR06 trong yêu cầu](../../REQUIREMENTS.md#fr06-nhập-nhu-cầu-tạo-bộ) đang ghi “ngân sách dương”, trong khi DTO, giao diện và bài tập bước này cho phép số nguyên >= 0. Báo cáo ghi đúng hợp đồng code hiện tại và nêu chênh lệch để PM/QA đối chiếu; bước này không tự sửa yêu cầu hoặc đổi validation. Quy tắc trình bày chi phí đối chiếu [R04](../../REQUIREMENTS.md#r04-kiểm-soát-ngân-sách-và-minh-bạch-cấu-trúc-chi-phí).

### 1.5. Vật dụng đã có — owned

Mỗi phần tử mô tả công dụng và lượng đồ khách mang theo, không yêu cầu món đó phải là SKU bán tại DAYORA:

| Trường con | Kiểm tra DTO | Cách dùng khi khấu trừ |
|---|---|---|
| `useType` | Chuỗi không rỗng; bắt buộc trong mỗi phần tử. | Phải khớp công dụng của quy tắc để được tính. Ví dụ giao diện gửi `seating` cho thảm và `drink_personal` cho bình nước cá nhân. DTO chỉ kiểm kiểu/không rỗng, chưa xác thực mã thuộc danh mục công dụng; mã không khớp quy tắc không được khấu trừ. |
| `quantity` | Số nguyên >= 0; tùy chọn theo DTO. | Số lượng theo đơn vị công dụng tương ứng, không mặc nhiên là số gói SKU. Engine hiện coi thiếu trường này là 0; để thể hiện đã có đồ, nên gửi rõ số lượng. |
| `capacityPeople` | Số nguyên >= 1; tùy chọn theo DTO. | Sức chứa của mỗi món dùng chung. Với quy tắc dùng chung, sức chứa đã có = quantity × capacityPeople. Thiếu sức chứa thì engine hiện tính đóng góp sức chứa bằng 0. |

Ví dụ bốn người đi picnic, tự mang một thảm đủ hai người: gửi `useType: "seating"`, `quantity: 1`, `capacityPeople: 2`. Vật dụng này cung cấp hai chỗ ngồi; nếu định mức cần bốn chỗ thì còn thiếu hai chỗ để chọn sản phẩm phù hợp. Đây là ví dụ giải thích đầu vào, chưa phải kết quả chạy API hoặc quyết định mua một SKU cụ thể.

Với đồ dùng theo người, engine dùng `quantity` để khấu trừ; `capacityPeople` không nhân vào lượng đã có. Ví dụ hai bình cá nhân gửi `useType: "drink_personal", quantity: 2`. Nếu có nhiều dòng cùng công dụng, engine cộng lượng/sức chứa tương ứng. Phần cần mua luôn chặn dưới tại 0; mang dư đồ không tạo lượng mua âm. Không gửi `owned` hoặc gửi `[]` đều có nghĩa chưa khai báo đồ tự mang.

Giao diện hiện cho mỗi vật dụng được chọn số lượng 1 và hỏi thêm sức chứa của thảm; DTO cho phép mô tả số lượng rộng hơn. Không suy từ hợp đồng API rằng giao diện hiện đã cho chỉnh mọi trường con.

### 1.6. Ví dụ JSON gửi khi tạo bộ

Hợp đồng gọi `POST /kits/build`; với tiền tố toàn cục trong [main.ts](../../apps/api/src/main.ts), đường dẫn đầy đủ phía API là `POST /api/kits/build`. Ví dụ body:

```json
{
  "scenario": "PICNIC",
  "people": 4,
  "budget": 300000,
  "owned": [
    { "useType": "seating", "quantity": 1, "capacityPeople": 2 },
    { "useType": "drink_personal", "quantity": 2 }
  ]
}
```

Ví dụ tối thiểu, chưa giới hạn ngân sách và chưa khai báo đồ tự mang:

```json
{
  "scenario": "DATE",
  "people": 2
}
```

Ngoài bốn nhóm nhu cầu, DTO còn có `lines` cho trạng thái điều chỉnh dòng; `AdjustKitDto` kế thừa đầu vào và thêm `change`. Đây là dữ liệu phục vụ chỉnh bộ qua `POST /kits/adjust`, không phải nhóm nhu cầu thứ năm cần nhập lúc tạo bộ lần đầu. Các ví dụ trên chủ động không gửi hai trường đó.

Cấu hình [ValidationPipe](../../apps/api/src/main.ts) có `whitelist` và `forbidNonWhitelisted`: khi DTO được gắn vào route, trường không được khai báo sẽ bị từ chối thay vì được tin cậy để tính bộ.

### 1.7. Giới hạn và cách đối chiếu bước .1

- Bảng tham số và hai mẫu JSON được đối chiếu với DTO; hành vi không gửi ngân sách/owned và cách khấu trừ được đối chiếu engine. Có [test DTO hiện có](../../apps/api/src/kit/kit-dto.spec.ts) kiểm biên số người, tình huống/ngân sách/trường lạ và dữ liệu lồng nhau; đọc test không đồng nghĩa đã chạy hoặc đã nghiệm thu API.
- Tại SHA được dẫn ở đầu chương, thư mục kit có DTO/engine nhưng chưa có controller/service/module Kit Builder được nối vào [AppModule](../../apps/api/src/app.module.ts). Giao diện đã gọi build/adjust/options theo hợp đồng; tài liệu này không khẳng định các route đó đã chạy thành công trên main hay bản deploy.
- Chưa đọc/ghi dữ liệu Supabase, seed/publish RuleSet, xác nhận tồn kho thật hoặc tính kết quả cho dữ liệu thực tế trong bước này. Việc nghiệm thu API và dữ liệu cần đối chiếu đúng commit tích hợp sau đó.

### 1.8. Kiểm tra đã thực hiện cho bước .1

Ngày 07/12/2026, chạy trên checkout cô lập cùng mã nguồn API/web tại SHA 00865f6, không dùng .env thật hoặc database chung:

- `npm test -w api -- src/kit/kit-dto.spec.ts`: **9/9 ca Pass**, không có ca Fail. Đây là suite DTO hiện có, không phải kiểm thử HTTP hoặc tính bộ từ Supabase.
- `npm run lint`: API và web đạt, exit code 0.
- `npm run build`: API và web đạt, exit code 0; frontend còn cảnh báo gói build lớn hơn 500 kB.
- Hai mẫu JSON parse hợp lệ; chín đường dẫn nội bộ tồn tại; đối chiếu các kiểu và trường bắt buộc với DTO; `git diff --check` đạt trước commit.

Kết quả trên xác nhận phạm vi kiểm tra đã nêu, không chứng minh các API build/adjust/options đã tích hợp hoặc RuleSet đã được publish.

## 2. Hệ thống quy tắc nghiệp vụ Kit Engine (Business Rules R01–R05)

### 2.1. Nguồn đối chiếu và phạm vi

Mục này hoàn thiện **PRJ-P4-PM-1.2**, đối chiếu ngày 11/12/2026 tại mã nguồn **b0a5151ded32f533eb31a788e10e5b710ea5e5f8** trong repo nhóm:

- [Yêu cầu Kit Builder](../../REQUIREMENTS.md) và [quyết định D09](../DECISIONS.md).
- [Kit Engine](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/b0a5151ded32f533eb31a788e10e5b710ea5e5f8/apps/api/src/kit/kit-engine.ts), [KitService](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/b0a5151ded32f533eb31a788e10e5b710ea5e5f8/apps/api/src/kit/kit.service.ts) và DTO/controller cùng phiên bản.
- [RuleSet v1 trong code](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/b0a5151ded32f533eb31a788e10e5b710ea5e5f8/apps/api/prisma/kit-rules-v1.ts) và [giao diện Kit Builder](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/b0a5151ded32f533eb31a788e10e5b710ea5e5f8/apps/web/src/pages/KitBuilderPage.tsx).

Đường dẫn design/catalog/KIT-RULES-PROPOSAL.md nêu trong đề không có ở nguồn đối chiếu; [file đề xuất trong docs/catalog](../catalog/KIT-RULES-PROPOSAL.md) còn là khung. Vì vậy, bảng định mức ở mục 2.8 lấy từ 21 quy tắc đã validate trong code, không tự suy ra định mức hoặc khẳng định dữ liệu Supabase đã được publish.

Hai phụ thuộc PRJ-P4-BD2-1.2 (KitService.build/options) và PRJ-P4-BD1-1.5 (biên ngân sách) đã được đối chiếu CLOSED/Done ngày 07/12; xem [bằng chứng tiến độ](evidence/PRJ-P4-PM-1.2/progress-reconciliation-20261207.json). Không tiếp tục coi các phụ thuộc đã Done hoặc task P5 là điều kiện chặn tài liệu .2. Tiêu chí của bước này là diễn giải đủ năm quy tắc bằng lời, công thức và ví dụ; nghiệm thu runtime/QA là kết luận riêng.

### 2.2. Bảng tóm tắt R01–R05

Ví dụ số dùng dữ liệu giả lập để giải thích, không phải giá hoặc tồn kho đã xác nhận trên Supabase.

| Mã | Nội dung | Công thức / điều kiện | Ví dụ |
|---|---|---|---|
| R01 | Nhu cầu theo người, quy cách và sức chứa | required = people × perPerson; đồ cá nhân mua ceil(required / unitQty), đồ chung mua ceil(required / capacityPeople), trước khấu trừ. | 5 người, thảm 4 chỗ: ceil(5/4) = 2 thảm. |
| R02 | Khấu trừ đồ đã có trước khi làm tròn | remaining = max(0, required − ownedContribution); mua ceil(remaining / đơn vị đáp ứng của SKU). | 5 người có 1 thảm 2 chỗ: còn thiếu 3 chỗ, mua 1 thảm 4 chỗ. |
| R03 | Thiết yếu, tùy chọn, SKU hợp lệ và đủ tồn | Đúng useType/scenario, SKU và Product ACTIVE; quy cách dương; stock − reserved − used >= lượng mua. Thiếu ESSENTIAL thì complete=false và có cảnh báo. OPTIONAL mặc định chưa chọn. | Cần 2 thảm; stock=3, reserved=2 chỉ còn 1 nên không đủ. |
| R04 | Tổng dự kiến và ngân sách | subtotal = tổng tiền dòng; total = subtotal + shippingFee; overBy = max(0,total−budget). Không tự bỏ thiết yếu hoặc tăng budget. | 70.000 tiền hàng + 30.000 phí = 100.000; ngân sách 100.000 hợp lệ, 90.000 vượt 10.000. |
| R05 | Điều chỉnh SKU/số lượng và phiên bản | Tính lại nhu cầu theo SKU mới; kiểm sức chứa, tồn; từ chối change nếu total mới > budget và > total trước. Service gắn ruleSetVersion. | Bộ 40.000, budget 40.000: change tăng lên 50.000 bị HTTP 422. Giảm từ 60.000 xuống 50.000 khi budget 35.000 vẫn được giữ kèm cảnh báo. |

### 2.3. R01–R02: nhu cầu, đồ đã có và Math.ceil

Gọi P là số người, d là định mức một người, q là unitQty của SKU và C là capacityPeople của SKU. Các đơn vị phải tương thích với useType của quy tắc; không suy sức chứa từ tên hoặc kích thước sản phẩm.

**Đồ cá nhân / tiêu hao:**

- required = P × d.
- ownedContribution = tổng quantity của đồ cùng useType, theo đơn vị công dụng.
- remaining = Math.max(0, required − ownedContribution).
- purchaseQuantity = Math.ceil(remaining / q).

Ví dụ 4 người cần 5 tờ/người: required=20 tờ. Đã có 7 tờ thì thiếu 13; SKU 100 tờ/gói cần ceil(13/100)=1 gói. Số mua là số gói, còn số đã có là số tờ; không tự hiểu quantity=7 là 7 gói.

**Đồ dùng chung:**

- required = P × d; với seating v1, d=1 nên required=P chỗ.
- ownedContribution = tổng(quantity × capacityPeople) của đồ cùng useType.
- remaining = Math.max(0, required − ownedContribution).
- purchaseQuantity = Math.ceil(remaining / C).

Ví dụ 5 người chưa có thảm cần ceil(5/4)=2 thảm 4 chỗ. Nếu mang 1 thảm 2 chỗ, còn thiếu 3 chỗ nên chỉ mua ceil(3/4)=1 thảm. Phải khấu trừ sức chứa trước khi làm tròn; không trừ số chiếc giữa các thảm có sức chứa khác nhau.

Mang dư thì remaining=0, không tạo nhu cầu mua âm. Trong engine, quantity thiếu đóng góp 0; đồ chung thiếu capacityPeople cũng đóng góp 0 chỗ. Khách không cần sở hữu sản phẩm của cửa hàng, nhưng phải mô tả đúng công dụng và sức chứa để được khấu trừ.

### 2.4. R03: thiết yếu, tùy chọn và chọn SKU

KitService lấy SKU ACTIVE thuộc Product ACTIVE, đưa Product.scenarios sang engine. Engine lọc đúng useType và scenario; C hoặc q phải lớn hơn 0. Điều kiện stock > reserved chỉ cho biết còn hàng. Để đáp ứng một dòng cần thêm:

    available = stock − reserved − lượng SKU đã phân bổ trong lần tính
    available >= purchaseQuantity

Thiếu một món thiết yếu còn nhu cầu thì thêm cảnh báo và complete=false. Nếu đồ mang theo đã đáp ứng hết nhu cầu thì không phải mua thêm để được coi là đầy đủ. Khách bỏ món thiết yếu khi còn thiếu cũng làm bộ không đầy đủ.

Ở phiên bản đối chiếu, **engine chỉ tự chọn món ESSENTIAL**; món OPTIONAL mặc định chưa chọn. Khách có thể chọn món tùy chọn qua lines hoặc change hợp lệ. Thiếu món tùy chọn không tự tạo cảnh báo thiếu thiết yếu. Vì vậy, boardgame trong ví dụ mục 3 phải được khách chọn rõ, không tự có trong mọi bộ.

Ứng viên tự chọn được so theo **tổng tiền mua đủ nhu cầu**: needed × (salePrice nếu có, nếu không là price). Bằng tiền thì ưu tiên ít đơn vị bán hơn, sau đó code SKU. Cần 3 món: 3 món lẻ × 5.000 = 15.000 rẻ hơn 1 gói 6 món giá 24.000 dù giá mỗi món trong gói thấp hơn. Đây là cách chọn theo từng dòng, chưa phải thuật toán tối ưu toàn cục mọi tổ hợp.

KitService.options chỉ liệt kê SKU đủ điều kiện cơ bản, sắp theo giá một SKU và trả availableStock. Có trong options chưa chứng minh SKU đủ toàn bộ số lượng cho nhu cầu cụ thể; build/adjust kiểm lại sức chứa và tồn.

### 2.5. R04: tiền hàng, phí giao tạm tính và biên ngân sách

    effectivePrice = salePrice ?? price
    lineTotal = quantity × effectivePrice
    subtotal = tổng lineTotal
    total = subtotal + shippingFee
    overBy = budget không gửi ? 0 : Math.max(0, total − budget)
    overBudget = overBy > 0

Trong nguồn hiện tại, **phí giao không được hardcode trong engine**. KitService đọc ShippingRate khu vực HCM_OUTER; thiếu cấu hình thì trả 503. Engine dùng phí đó để ước tính và gắn shippingFeeEstimated=true; ngưỡng miễn phí được vô hiệu hóa trong phép ước tính Kit này. Dữ liệu seed mặc định và fixture kiểm tra dùng 30.000đ. Đây không phải phí giao thật cho mọi địa chỉ.

Kit chưa áp voucher riêng trong phép tính này. Checkout phải kiểm lại giá, giảm giá hợp lệ và phí theo địa chỉ trước khi chốt đơn.

- total bằng budget thì không vượt; thấp hơn cũng không vượt.
- Không gửi budget thì overBy=0, overBudget=false.
- DTO HTTP tại SHA này yêu cầu budget là số nguyên từ 1 nếu có; không dùng ví dụ budget=0 như request hợp lệ. Mục 1 giữ mốc nguồn lịch sử riêng.
- Tạo bộ ban đầu vượt ngân sách vẫn trả bộ và khoản chênh; không tự bỏ món thiết yếu.
- complete phản ánh đủ hạng mục thiết yếu, độc lập với ngân sách. Bộ có thể complete=true và overBudget=true cùng lúc.

Ví dụ charter mục 3: subtotal 335.500 + giao tạm 30.000 = total 365.500; budget 350.000 nên overBy=15.500. PM đã xác nhận giữ phép tính này. Gợi ý khách đổi SKU hoặc bỏ món tùy chọn không đồng nghĩa hệ thống được tự tăng ngân sách; giao diện chỉ gửi ngân sách mới khi khách chủ động chọn thao tác đó.

### 2.6. R05: đổi SKU, điều chỉnh số lượng và giữ trạng thái trước

Đổi SKU phải gắn đúng ruleId, useType/scenario, trạng thái, quy cách và tồn khả dụng. Khi gửi change.skuId **không gửi change.quantity**, engine tính lại lượng theo remaining và sức chứa/quy cách của SKU mới. Ví dụ 4 người: từ 1 thảm 4 chỗ sang thảm 2 chỗ cần 2 thảm, không giữ mặc định quantity=1.

Nếu gửi số lượng cụ thể thì dùng số đó và kiểm lại đủ nhu cầu, tồn, tính nguyên và giới hạn DTO. Quantity-only change giữ SKU trước đó. Không đạt điều kiện thì KitService chuyển KitAdjustmentError thành HTTP 422 có ruleId; lỗi vượt ngân sách có thêm overBy.

Để so ngân sách, engine dựng beforeChange từ input khi bỏ change. Điều kiện từ chối là đồng thời:

    có change và có budget
    total sau > budget
    total sau > beforeChange.total

Do đó, đổi làm tăng tiền nhưng vẫn trong trần được chấp nhận; total bằng budget được chấp nhận; bộ ban đầu vượt trần không bị xóa. Đổi giảm tổng từ 60.000 xuống 50.000 khi budget=35.000 vẫn được chấp nhận và cảnh báo vượt 15.000. Không diễn giải thành mọi bộ vượt trần đều bị từ chối.

Giao diện tại SHA đối chiếu đã giữ snapshot đầy đủ của kit.lines, bao gồm dòng sắp đổi:

- chooseSku gửi lines hiện tại và change gồm ruleId, skuId.
- Điều chỉnh quantity của dòng được chọn gửi lines hiện tại và change gồm ruleId, quantity.
- Bỏ một dòng gửi selected=false trong lines; nếu là thiết yếu còn nhu cầu thì bộ mất complete.
- Chỉ thay kit đang hiển thị sau khi API thành công; khi lỗi giữ kết quả trước và hiển thị lỗi tương ứng.

Hai ca HTTP mô phỏng đúng cách gửi hiện tại đã đạt: tăng quantity gây vượt trần trả 422, đổi giảm giá còn vượt trần trả 201. Đây là kiểm tra controller/service với Prisma mock và đọc mã frontend; chưa phải một lượt thao tác trình duyệt hoặc nghiệm thu database.

**Giới hạn còn tồn:** API vẫn nhận request chỉ sửa quantity trong lines mà không có change; ca đó tăng tổng 40.000→50.000 ở budget 40.000 trả 201 thay vì 422. Request bỏ dòng mục tiêu cũ khỏi lines làm engine dựng mốc trước khác bộ khách đang giữ, có thể từ chối một lần giảm tiền. Hai assertion kiểm tra các dạng request cũ vẫn Fail; không gọi đây là lỗi còn tồn của cách gửi frontend hiện tại, cũng không khẳng định server đã bao phủ mọi client. Xem mục 2.9.

### 2.7. ruleSetVersion và quyết định D09

Engine là hàm tính trên rules/SKU được truyền vào; không tự truy vấn hoặc gắn phiên bản. KitService chọn RuleSet PUBLISHED có version cao nhất, chuẩn hóa dữ liệu rồi thêm ruleSetVersion vào phản hồi. Không có RuleSet, rules không phải mảng hoặc dòng quy tắc sai cấu trúc thì service trả 503.

Mapping giữa DB và engine:

| Trường | Dữ liệu lưu / Admin | Engine |
|---|---|---|
| mode | shared / per_person | shared / personal |
| essential | true / false | kind ESSENTIAL / OPTIONAL |
| id | scenario và useType | ruleId = scenario:useType |
| version | RuleSet.version | ruleSetVersion do service thêm |

D09 yêu cầu checkout đối chiếu phiên bản khi quy tắc đổi và yêu cầu khách xác nhận lại; trong DECISIONS trạng thái D09 vẫn là đề xuất. REQUIREMENTS tách phiên bản thành R06, còn đề bước .2 gộp vào R05 nên báo cáo giải thích mà không đánh lại mã quy tắc. Việc service trả ruleSetVersion không đủ chứng minh toàn bộ snapshot đơn và xác nhận lại ở checkout đã được nghiệm thu.

### 2.8. Bảng định mức RuleSet v1

Nguồn là kit-rules-v1.ts tại SHA mục 2.1: **7 công dụng × 3 tình huống = 21 quy tắc**, validate ngoại tuyến thành công. E = thiết yếu, T = tùy chọn. Định mức là đơn vị công dụng cho một người, trước khi quy đổi sang SKU bán.

| Hạng mục / useType | Mode DB → engine | Đơn vị | PICNIC | DATE | BEACH |
|---|---|---|---|---|---|
| Chỗ ngồi / seating | shared → shared | chỗ/người | 1 · E | 1 · E | 1 · E |
| Bình cá nhân / drink_personal | per_person → personal | bình/người | 1 · E | 1 · E | 1 · E |
| Hộp thực phẩm / food_container | per_person → personal | hộp/người | 1 · E | 1 · T | 1 · T |
| Dụng cụ ăn / utensils | per_person → personal | bộ/người | 1 · T | 1 · T | 1 · T |
| Ly/cốc / drink_cup | per_person → personal | ly/người | 1 · T | 1 · T | 1 · T |
| Khăn giấy / tissue | per_person → personal | tờ/người | 5 · E | 5 · E | 10 · E |
| Túi rác / trash_bag | per_person → personal | túi rời/người | 1 · E | 1 · E | 1 · E |

Thảm 4 chỗ dùng capacityPeople=4 ở SKU, không đổi perPerson của quy tắc thành 4. Khăn/túi bán theo gói hoặc cuộn phải khai unitQty phù hợp. Đây là dữ liệu nguồn code, chưa xác nhận RuleSet thực tế trên Supabase trùng bảng hoặc đã PUBLISHED. Fixture version=1001 ở mục 3 được ghi riêng để không nhầm với bảng v1 này.

### 2.9. Kiểm chứng tại nguồn b0a5151 ngày 11/12/2026

Chạy trong bản sao API cô lập, mã nghiệp vụ và ba file test gốc được giữ nguyên, Prisma được mock; không seed, migration, publish hoặc gọi Gemini:

    npm test -w api -- kit-engine kit-budget-change kit-quantity-change kit-rules-current-http-review --reporter=json --outputFile=kit-rules-current-vitest.json

| Nhóm | Kết quả | Phạm vi |
|---|---|---|
| kit-engine.spec.ts | 45/45 Pass | Định mức, khấu trừ, đóng gói, tồn, tùy chọn, điều chỉnh. |
| kit-budget-change.spec.ts | 5/5 Pass | Biên và thay đổi ngân sách. |
| kit-quantity-change.spec.ts | 6/6 Pass | Tính lại SKU và quantity change. |
| Harness HTTP / RuleSet | 8 Pass, 2 Fail | 7 ca cũ giữ nguyên assertion, thêm 2 ca cách gửi hiện tại và 1 ca validate 21 rules. |
| **Tổng** | **64 Pass / 66 ca, 2 Fail** | Lệnh exit 1; không trình bày thành toàn bộ tích hợp Pass. |

Hai ca Fail giữ Expected ban đầu để thấy rõ giới hạn:

| Request giả lập | Expected | Actual |
|---|---|---|
| Chỉ lines nâng quantity 1→2; tổng 40.000→50.000; budget 40.000 | HTTP 422 | HTTP 201, total=50.000, overBy=10.000 |
| Bỏ dòng dear cũ khỏi lines, change sang mid; bộ đang giữ 60.000→50.000; budget 35.000 | HTTP 201 | HTTP 422, overBy=15.000; baseline dựng lại là 40.000 |

Với lines giữ dòng cũ và change đúng như code frontend hiện tại: ca tăng quantity trả **422**, ca đổi giảm tiền trả **201**, total=50.000, overBy=15.000. Không sửa hoặc nới assertion cũ để làm số test xanh.

Bằng chứng mới được lưu riêng, không ghi đè review lịch sử:

- [Biên bản và manifest nguồn](evidence/PRJ-P4-PM-1.2/current-rules-review.json).
- [Request/response đầy đủ](evidence/PRJ-P4-PM-1.2/current-http-observations.json).
- [Harness tái hiện](evidence/PRJ-P4-PM-1.2/current-http-review.spec.ts).
- [Đối chiếu adapter](evidence/PRJ-P4-PM-1.2/current-review-adapter.json) và [hướng dẫn chạy](evidence/PRJ-P4-PM-1.2/CURRENT-REVIEW.md).

### 2.10. Phân biệt review lịch sử và kết luận bước .2

Review đầu ở engine fc0a0b1 phát hiện thiếu guard ngân sách; [rules-review.json](evidence/PRJ-P4-PM-1.2/rules-review.json) giữ nguyên kết quả đó. Review ghép engine 53c6228 với KitService 225e441 sau đó đạt 57 test engine/DTO, 35 test service/HTTP, nhưng 7 ca bổ sung còn 2 Fail; chi tiết ở [biên bản lịch sử](evidence/PRJ-P4-PM-1.2/r05-53c6228-review.json) và [hướng dẫn cũ](evidence/PRJ-P4-PM-1.2/R05-REVIEW.md). Các số này thuộc phiên bản và phạm vi cũ, không cộng dồn thành số test mới.

Nguồn b0a5151 đã có cách gửi frontend mới và cấu hình phí giao; vì vậy các mô tả hiện hành ở mục 2.4–2.6 thay cho kết luận về giao diện/code cũ. Hai dạng request cũ vẫn được giữ kiểm tra để phản ánh phạm vi server thực tế.

**Kết luận tài liệu:** đã diễn giải đủ R01–R05 bằng lời, công thức, ví dụ, bảng 21 định mức và bằng chứng đối chiếu. Phần .2 sẵn sàng review/nộp commit; không phụ thuộc việc hoàn thành task P5. Chưa xác nhận reviewer đã duyệt, toàn bộ runtime đạt, dữ liệu Supabase hay API QA đã được nghiệm thu. Lượt này chỉ sửa báo cáo/bằng chứng; không sửa code nghiệp vụ hoặc dữ liệu chung.

## 3. Kịch bản thực nghiệm và kiểm chứng số liệu

### 3.1. Mục tiêu, phiên bản và phạm vi

Bước **PRJ-P4-PM-1.3** kiểm tra ba nhóm **1, 4 và 5 người** bằng bảng tính tay độc lập, rồi gửi dữ liệu qua **HTTP local `POST /api/kits/build`**. Controller, DTO, KitService, engine và hàm phí giao lấy nguyên trạng từ [main b0a5151](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/b0a5151ded32f533eb31a788e10e5b710ea5e5f8). Dữ liệu Prisma được giả lập; không seed, publish RuleSet hoặc ghi Supabase.

**Bộ dữ liệu charter dưới đây là fixture minh họa riêng**, không phải danh mục giá đang bán hoặc RuleSet v1 trong mục 2.8. Phiên bản `1001` chỉ là nhãn của RuleSet giả lập trong test, chưa được phát hành trong database. Giá, quy cách và định mức dùng để tái hiện phép tính trong đề được công khai tại mục 3.2 và trong [output đầy đủ](evidence/PRJ-P4-PM-1.3/cross-check-results.json). Không dùng kết quả này để khẳng định API QA/Supabase đã nghiệm thu.

**Quyết định PM ngày 11/12/2026:** giữ ngân sách 350.000đ và ghi số tiền đúng theo engine. Con số **335.500đ là tiền hàng**; cộng phí giao tạm tính 30.000đ thì **total = 365.500đ**, vượt **15.500đ**. Không bỏ phí giao, đổi giá hoặc nâng ngân sách để làm ví dụ trông nằm trong trần.

### 3.2. Bộ dữ liệu tính tay và các giả định có thể tái hiện

| Công dụng / SKU minh họa | Kiểu định mức | Sức chứa hoặc quy cách | Đơn giá (đ) | Cách chọn |
|---|---|---|---:|---|
| Thảm — `DEMO-MAT4` | Thiết yếu, dùng chung, 1 chỗ/người | 4 người/tấm | 85.000 | Làm tròn lên sau khấu trừ chỗ đã có. |
| Bộ chén dĩa — `DEMO-SET5` | Thiết yếu, 1 suất/người | 5 suất/set (`unitQty=5`) | 45.000 | `ceil(số người / 5)`. |
| Ly — `DEMO-CUP1` | Thiết yếu, 1 ly/người | 1 ly/đơn vị | 5.000 | Số người còn thiếu ly. |
| Khăn ướt — `DEMO-WIPE5` | Thiết yếu, 1 lượt dùng/người | Giả định 5 lượt/gói trong fixture | 20.000 | `ceil(số người / 5)`. |
| Túi rác — `DEMO-TRASH5` | Thiết yếu, 1 lượt dùng/người | Giả định 5 lượt/cuộn trong fixture | 15.000 | `ceil(số người / 5)`. |
| Túi giữ nhiệt — `DEMO-COOLER5` | Thiết yếu, dùng chung | 5 người/túi; khách đã có 1 túi | 100.000 | Ba ca chính không mua mới, thành tiền 0đ. Giá này chỉ phục vụ ca kiểm soát khi thiếu thông tin sức chứa. |
| Boardgame — `DEMO-GAME5` | Tùy chọn, dùng chung | 5 người/bộ trong fixture | 60.500 | Khách chủ động chọn 1 bộ; không phải món tự được engine thêm. |

Tất cả SKU minh họa có `status=ACTIVE`, Product ACTIVE, `scenarios=[PICNIC]`, `stock=100`, `reserved=0`, không có salePrice. Phí HCM_OUTER trong Prisma mock là 30.000đ, `freeFromValue=null`; engine gắn `shippingFeeEstimated=true`. Hai thông số 5 lượt/gói khăn và 5 lượt/cuộn rác là **giả định của fixture để định lượng ví dụ**, không phải quy cách thực tế đã xác minh hay thay đổi RuleSet chung.

Để engine trừ đúng túi giữ nhiệt dùng chung, request khai báo thêm `capacityPeople=5`. Để đưa boardgame tùy chọn vào tổng, request có dòng `lines` chọn rõ SKU đó. Payload nguyên văn trong đề chỉ có quantity của túi và chưa chọn boardgame, nên không tự mang đủ hai ý nghĩa này; mục 3.7 kiểm tra riêng thay vì âm thầm sửa output.

Đầu vào cả ba ca giống nhau ở scenario, budget, owned và lựa chọn boardgame; chỉ thay `people` lần lượt 1, 4, 5. Payload nhóm charter:

```json
{
  "scenario": "PICNIC",
  "people": 5,
  "budget": 350000,
  "owned": [{ "useType": "cooler_bag", "quantity": 1, "capacityPeople": 5 }],
  "lines": [{ "ruleId": "PICNIC:boardgame", "skuId": "DEMO-GAME5", "quantity": 1, "selected": true }]
}
```

### 3.3. Nhóm 1 người — tính tay và output HTTP local

| Món | Công thức | SL tay | SL máy | Tiền tay (đ) | Tiền máy (đ) | Δ (đ) |
|---|---|---:|---:|---:|---:|---:|
| Thảm4chỗ | ceil(1/4) | 1 | 1 | 85.000 | 85.000 | 0 |
| Set chén dĩa5suất | ceil(1/5) | 1 | 1 | 45.000 | 45.000 | 0 |
| Ly | 1 | 1 | 1 | 5.000 | 5.000 | 0 |
| Khăn ướt5lượt/gói | ceil(1/5) | 1 | 1 | 20.000 | 20.000 | 0 |
| Túi rác5lượt/cuộn | ceil(1/5) | 1 | 1 | 15.000 | 15.000 | 0 |
| Túi giữ nhiệt đã có | max(1−1×5,0)=0 | 0 | 0 | 0 | 0 | 0 |
| Boardgame tùy chọn | ceil(1/5), khách chọn | 1 | 1 | 60.500 | 60.500 | 0 |
| **Tiền hàng** | | | | **230.500** | **230.500** | **0** |
| **Phí giao tạm tính** | | | | **30.000** | **30.000** | **0** |
| **Tổng dự kiến** | | | | **260.500** | **260.500** | **0** |
| **Vượt ngân sách** | | | | **0** | **0** | **0** |

### 3.4. Nhóm 4 người — tính tay và output HTTP local

| Món | Công thức | SL tay | SL máy | Tiền tay (đ) | Tiền máy (đ) | Δ (đ) |
|---|---|---:|---:|---:|---:|---:|
| Thảm4chỗ | ceil(4/4) | 1 | 1 | 85.000 | 85.000 | 0 |
| Set chén dĩa5suất | ceil(4/5) | 1 | 1 | 45.000 | 45.000 | 0 |
| Ly | 4 | 4 | 4 | 20.000 | 20.000 | 0 |
| Khăn ướt5lượt/gói | ceil(4/5) | 1 | 1 | 20.000 | 20.000 | 0 |
| Túi rác5lượt/cuộn | ceil(4/5) | 1 | 1 | 15.000 | 15.000 | 0 |
| Túi giữ nhiệt đã có | max(4−1×5,0)=0 | 0 | 0 | 0 | 0 | 0 |
| Boardgame tùy chọn | ceil(4/5), khách chọn | 1 | 1 | 60.500 | 60.500 | 0 |
| **Tiền hàng** | | | | **245.500** | **245.500** | **0** |
| **Phí giao tạm tính** | | | | **30.000** | **30.000** | **0** |
| **Tổng dự kiến** | | | | **275.500** | **275.500** | **0** |
| **Vượt ngân sách** | | | | **0** | **0** | **0** |

### 3.5. Nhóm charter 5 người — làm tròn thảm và tách tiền hàng/phí giao

| Món | Công thức | SL tay | SL máy | Tiền tay (đ) | Tiền máy (đ) | Δ (đ) |
|---|---|---:|---:|---:|---:|---:|
| Thảm4chỗ | ceil(5/4) | 2 | 2 | 170.000 | 170.000 | 0 |
| Set chén dĩa5suất | ceil(5/5) | 1 | 1 | 45.000 | 45.000 | 0 |
| Ly | 5 | 5 | 5 | 25.000 | 25.000 | 0 |
| Khăn ướt5lượt/gói | ceil(5/5) | 1 | 1 | 20.000 | 20.000 | 0 |
| Túi rác5lượt/cuộn | ceil(5/5) | 1 | 1 | 15.000 | 15.000 | 0 |
| Túi giữ nhiệt đã có | max(5−1×5,0)=0 | 0 | 0 | 0 | 0 | 0 |
| Boardgame tùy chọn | ceil(5/5), khách chọn | 1 | 1 | 60.500 | 60.500 | 0 |
| **Tiền hàng** | | | | **335.500** | **335.500** | **0** |
| **Phí giao tạm tính** | | | | **30.000** | **30.000** | **0** |
| **Tổng dự kiến** | | | | **365.500** | **365.500** | **0** |
| **Vượt ngân sách** | | | | **15.500** | **15.500** | **0** |

Tiền hàng charter: **170.000 + 45.000 + 25.000 + 20.000 + 15.000 + 0 + 60.500 = 335.500đ**. Hai tấm thảm đáp ứng 8 chỗ cho 5 người; một tấm chỉ đủ 4 chỗ nên không hợp lệ. Có thể `complete=true` vì đủ món thiết yếu nhưng vẫn `overBudget=true` vì tổng dự kiến 365.500đ lớn hơn 350.000đ.

### 3.6. Biên bản đối chiếu ba kịch bản

| Nhóm | HTTP | Tiền hàng tay/máy (đ) | Phí giao tay/máy (đ) | Total tay/máy (đ) | Vượt trần tay/máy (đ) | Δ total (đ) |
|---|---:|---:|---:|---:|---:|---:|
| 1 người | 201 | 230.500 / 230.500 | 30.000 / 30.000 | 260.500 / 260.500 | 0 / 0 | 0 |
| 4 người | 201 | 245.500 / 245.500 | 30.000 / 30.000 | 275.500 / 275.500 | 0 / 0 | 0 |
| 5 người | 201 | 335.500 / 335.500 | 30.000 / 30.000 | 365.500 / 365.500 | 15.500 / 15.500 | 0 |

Cả ba phản hồi local là **HTTP 201**; `ruleSetVersion=1001`, `complete=true`, `warnings=[]`. Từng số lượng và tiền dòng đều khớp bảng tính tay, không chỉ tổng cuối. Phí giao 30.000đ, subtotal, total và overBy đều có chênh lệch bằng 0. Hai ca 1/4 người không vượt ngân sách; ca 5 người vượt 15.500đ. Phần dư tương ứng 89.500đ và 74.500đ của hai ca đầu tính sau phí giao.

### 3.7. Ba kiểm tra kiểm soát, tránh khẳng định sai ví dụ charter

| Kiểm tra | Output thực tế trên cùng fixture | Ý nghĩa |
|---|---|---|
| Cộng đủ phí giao vào charter | subtotal 335.500; shippingFee 30.000; total 365.500; overBy 15.500 | 335.500đ không phải total đã gồm giao; không bỏ phí để làm test Pass. |
| Gửi đúng payload ngắn trong đề: owned chỉ có quantity=1, không capacityPeople và không lines | Túi được tính owned=0 chỗ, phải mua 1 túi 100.000đ; boardgame chưa chọn. subtotal 375.000; total 405.000; overBy 55.000 | Kết quả này thuộc fixture minh họa, không phải dữ liệu Supabase. Quantity đơn thuần chưa mô tả được sức chứa đồ dùng chung. |
| Đã khai đúng sức chứa túi nhưng chưa chọn boardgame | subtotal 275.000; shippingFee 30.000; total 305.000; overBudget=false | Có thể nằm trong trần khi chưa chọn món tùy chọn. Đây là lựa chọn của khách, không tự bỏ món thiết yếu. |

### 3.8. Lệnh chạy, bằng chứng và kết quả trên QA

Lượt chạy ngày 11/12/2026 trên bản nguồn cô lập b0a5151:

```text
npm test -w api -- kit-engine kit-report-cross-check --reporter=json --outputFile=kit-report-vitest.json
```

- **kit-engine.spec.ts: 45/45 Pass**; file test và code nghiệp vụ khớp nguyên bản SHA được ghi nhận.
- **kit-report-cross-check.spec.ts: 6/6 Pass** — ba ca tính tay/HTTP và ba ca kiểm soát ở mục 3.7.
- Tổng **51/51 Pass**, 0 Fail, 0 Pending. Đây là kiểm thử fixture local; không sửa test nghiệm thu hiện có.
- [verification.json](evidence/PRJ-P4-PM-1.3/verification.json): số test, tên ca, SHA nguồn và đối chiếu Git blob của các file thực thi.
- [cross-check-results.json](evidence/PRJ-P4-PM-1.3/cross-check-results.json): đầu vào, fixture, output HTTP đầy đủ và mảng chênh lệch từng dòng.
- [harness tái hiện](evidence/PRJ-P4-PM-1.3/kit-report-cross-check.spec.ts) và [hướng dẫn](evidence/PRJ-P4-PM-1.3/README.md). Chạy trong checkout cô lập của đúng SHA theo hướng dẫn; không copy vào API làm việc rồi nhầm fixture này với dữ liệu chung.

Kiểm tra bổ sung **API DAYORA-QA thực tế**: gửi ba request 1/4/5 người, budget 350.000đ, owned `cooler_bag` quantity=1, không thêm capacityPeople/boardgame. Cả ba trả **HTTP 500, “Lỗi máy chủ”**, không có output tính bộ. Chi tiết request/response và thời gian ở [qa-build-results.json](evidence/PRJ-P4-PM-1.3/qa-build-results.json). Chưa xác minh SHA deployment từ Render trong lượt này nên không gán lỗi QA cho nguồn b0a5151, thiếu RuleSet hoặc một thành viên cụ thể.

**Kết luận phạm vi:** ba bảng tính tay đã khớp 100% với output controller/service/engine local theo fixture công khai; PM đã xác nhận cách tính phí giao đúng. Không coi đây là nghiệm thu API QA hoặc RuleSet/danh mục Supabase. Lỗi HTTP 500 và sự khác nhau giữa dữ liệu charter với RuleSet v1 được giữ rõ để QA/backend đối chiếu; chưa tự đóng task hoặc xác nhận reviewer đã duyệt.

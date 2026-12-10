# Chương 3 · Kit Builder

Phạm vi: **PRJ-P4-PM-1.1**, **PRJ-P4-PM-1.2** và **PRJ-P4-PM-1.3 — Minh họa kết quả**. Mục1–2 ghi nhận các phiên bản P4 đã dẫn trong từng mục. Mục3 bổ sung ba bảng tính tay–máy và bằng chứng local ngày11/12/2026 tại SHA b0a5151; kết quả local dùng fixture công khai, còn ba lượt gọi QA trả HTTP500 được ghi riêng. Chưa thực hiện bước kiểm tra kiến thức .4 hoặc xác nhận nghiệm thu dữ liệu Supabase.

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

### 2.1. Nguồn đối chiếu và trạng thái phụ thuộc

Mục này phục vụ **PRJ-P4-PM-1.2**, đối chiếu ba nguồn trong repo nhóm:

- [Yêu cầu R01–R07](../../REQUIREMENTS.md#4b-quy-tắc-nghiệp-vụ-kit-builder) và [DECISIONS — D09](../DECISIONS.md): mô tả nghiệp vụ; D09 trong bảng quyết định hiện vẫn ghi trạng thái đề xuất.
- [Engine tại fc0a0b1](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/fc0a0b1c30487ee19a44019d45c63e06ff40bd4d/apps/api/src/kit/kit-engine.ts): code của Hoàn, PR nhóm748 đã merge. Blob engine này trùng code ở main68f5236 và nhánh PM khi kiểm tra.
- [KitService tại225e441](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/225e441a5bda34bb34e90bd47b77bc25ab402a20/apps/api/src/kit/kit.service.ts) cùng [kit-rules-v1.ts](https://github.com/liemnguyen-work/ecommerce-dayora-project/blob/225e441a5bda34bb34e90bd47b77bc25ab402a20/apps/api/prisma/kit-rules-v1.ts): nguồn code/định mức trên nhánh Châu, đã fetch để đọc; chưa merge nhánh backend này vào nhánh báo cáo.

Đường dẫn design/catalog/KIT-RULES-PROPOSAL.md được nêu trong bài không tồn tại ở lần kiểm tra. [Bảng đề xuất hiện có](../catalog/KIT-RULES-PROPOSAL.md) còn là khung trống, nên không dùng để tự điền định mức. Bảng ở mục2.8 được chép từ dữ liệu21 quy tắc trong code Châu, chưa phải xác nhận RuleSet đã publish trên Supabase.

**Đính chính trạng thái phụ thuộc ngày07/12/2026:** các bản theo dõi nhóm [#460](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/460) và [#510](https://github.com/liemnguyen-work/ecommerce-dayora-project/issues/510) ghi OPEN ở lần kiểm tra trước chưa đủ căn cứ kết luận task thực tế chưa hoàn thành. Đọc trực tiếp bảng tiến độ Liêm cung cấp xác nhận PRJ-P4-BD2-1.2 (KitService.build/options) và PRJ-P4-BD1-1.5 (biên ngân sách) đều CLOSED/Done; task Kit API của Châu, engine của Hoàn và Kit Builder frontend của Thành cũng Done. Không tiếp tục coi hai phụ thuộc ban đầu là đang chặn bước .2.

Hai điểm phát hiện ở mục2.10 là **lỗi tích hợp bổ sung của Kit Builder P4**, không tự chuyển thành phạm vi P5 chỉ vì nhóm đang làm các task P5. Tài liệu bước .2 đã có đủ lời giải thích/công thức cho năm quy tắc, bảng định mức và giới hạn code để nộp review; tiêu chí chốt tài liệu là tính đúng và đầy đủ của phần mô tả, không phải chờ cả nhóm hoàn thành P5 hoặc mặc định phải sửa mọi lỗi tích hợp mới. Việc nghiệm thu chức năng chạy và xử lý hai lỗi được theo dõi riêng. Xem [kết quả đối chiếu tiến độ](evidence/PRJ-P4-PM-1.2/progress-reconciliation-20261207.json).

### 2.2. Bảng tóm tắt năm quy tắc

Các ví dụ dưới đây dùng số liệu giả lập để giải thích công thức; không phải giá/tồn kho hay đơn hàng thật.

| Mã | Tên quy tắc | Công thức hoặc điều kiện | Ví dụ số |
|---|---|---|---|
| R01 | Định lượng theo người và sức chứa | required = people × perPerson; số đơn vị bán = Math.ceil(required / đơn vị đáp ứng của SKU), trước khấu trừ. | 5 người, thảm4 chỗ, perPerson1: Math.ceil(5/4) = 2 thảm. |
| R02 | Khấu trừ vật dụng đã có | Cùng useType; remaining = Math.max(0, required − ownedContribution); mua Math.ceil(remaining / đơn vị đáp ứng). | 5 người, có1 thảm2 chỗ: thiếu3 chỗ; thảm mới4 chỗ → mua1. |
| R03 | Thiết yếu/tùy chọn và đủ tồn khả dụng | SKU/Product ACTIVE, đúng công dụng và tình huống, sức chứa/quy cách hợp lệ; stock − reserved − lượng đã phân bổ >= lượng cần mua. Thiếu ESSENTIAL → complete=false kèm cảnh báo. | Cần2 thảm; stock3, reserved2 chỉ còn1 → không đủ; stock3, reserved1 còn2 → đủ. |
| R04 | Ngân sách và chi phí tạm tính | subtotal = tổng tiền các dòng; total = subtotal + 30.000; overBy = max(0,total−budget); overBudget = total > budget. Không có budget thì không đánh dấu vượt. | Tiền hàng70.000 + giao tạm30.000 = 100.000; budget100.000 → không vượt; budget90.000 → vượt10.000. |
| R05 | Đổi món, tính lại và phiên bản | Đổi SKU phải đúng công dụng/tình huống, đủ sức chứa và tồn; tính lại lượng/tiền. KitService gắn ruleSetVersion. Bản sửa53c6228 đã chặn change tăng tiền vượt trần; đường chỉnh quantity qua lines và payload thiếu dòng cũ còn chờ đối chiếu ở mục2.10. | Bộ40.000, budget40.000: change tăng lên50.000 được bản53c6228 từ chối; chỉnh quantity qua lines lên50.000 vẫn được nhận trong ca đối chiếu. |

### 2.3. R01 và R02 — nhu cầu, khấu trừ và làm tròn

Ký hiệu P là số người, d là định mức cho một người, q là số đơn vị đóng gói trong một SKU cá nhân, C là sức chứa của một SKU dùng chung. Chỉ dùng q/C đã được lưu hợp lệ; không suy sức chứa từ kích thước sản phẩm.

**Đồ cá nhân hoặc tiêu hao:**

- required = P × d.
- ownedContribution = tổng quantity của các vật dụng có cùng useType.
- remaining = Math.max(0, required − ownedContribution).
- purchaseQuantity = Math.ceil(remaining / unitQty của SKU).

Ví dụ4 người cần5 tờ giấy/người: required20 tờ. Có sẵn7 tờ thì thiếu13 tờ; SKU100 tờ/gói → Math.ceil(13/100) = 1 gói. Quantity mua là số gói; quantity đã có ở đầu vào phải theo đơn vị công dụng tương ứng, không tự hiểu7 là7 gói. Phải trừ đồ đã có trước rồi mới làm tròn quy cách.

**Đồ dùng chung:**

- required = P × d, tính bằng số người cần đáp ứng; định mức seating v1 có d=1 nên required=P.
- ownedContribution = tổng(quantity × capacityPeople) của đồ cùng useType.
- remaining = Math.max(0, required − ownedContribution).
- purchaseQuantity = Math.ceil(remaining / capacityPeople của SKU mới).

Ví dụ5 người, chưa mang thảm: SKU4 chỗ cần2 chiếc. Nếu tự mang1 thảm2 chỗ, còn thiếu3 chỗ → mua1 thảm4 chỗ. Không lấy2 thảm dự kiến rồi trừ1 thảm đã có khi sức chứa khác nhau. Mang dư không làm lượng cần mua âm; khi remaining=0, engine không chọn SKU mới cho nhu cầu đó.

Vật dụng đã có được khấu trừ theo công dụng, không cần là sản phẩm bán tại cửa hàng. Theo engine hiện tại, quantity bị thiếu được tính0 và sức chứa bị thiếu của đồ chung cũng đóng góp0; báo cáo không tự giả định một món thiếu dữ liệu đủ sức chứa.

### 2.4. R03 — phân loại, điều kiện chọn và cách so giá

KitService đọc SKU có trạng thái ACTIVE thuộc Product ACTIVE, rồi đưa Product.scenarios vào dữ liệu engine. Engine lọc thêm đúng useType, scenario, đơn vị đáp ứng dương và tồn khả dụng. Điều kiện stock > reserved mới chỉ cho biết còn hàng; ứng viên thực sự được chọn phải đủ toàn bộ purchaseQuantity, có trừ lượng đã phân bổ trong lần tính hiện tại.

Code chuẩn hóa RuleSet từ essential=true/false sang kind=ESSENTIAL/OPTIONAL. Nếu một nhu cầu thiết yếu còn thiếu mà không chọn được SKU, engine thêm cảnh báo và đặt complete=false. Nếu nhu cầu đã được đồ tự mang đáp ứng đầy đủ thì không cần mua để được tính là đầy đủ. Việc bỏ một dòng thiết yếu khi còn nhu cầu cũng làm bộ không đầy đủ; thiếu món tùy chọn không tự tạo cảnh báo thiếu thiết yếu.

Complete thể hiện đủ các hạng mục thiết yếu, không đồng nghĩa không vượt ngân sách. Bộ có thể complete=true và overBudget=true cùng lúc. Engine hiện xét ứng viên cho cả dòng tùy chọn khi còn nhu cầu; OPTIONAL không tự có nghĩa là mặc định bị loại khỏi mọi bộ.

Trong mỗi hạng mục, engine so **tổng tiền của lượng cần mua**, dùng salePrice nếu có, nếu không dùng price. Bằng tổng tiền thì ưu tiên ít đơn vị bán hơn, sau đó theo code SKU. Ví dụ cần3 món: mua3 món lẻ giá5.000/món hết15.000; một gói6 món giá24.000 dù rẻ hơn theo đơn vị nhỏ vẫn tốn24.000 → chọn15.000. Đây là lựa chọn theo từng hạng mục, không phải lời hứa tối ưu toàn cục mọi tổ hợp hoặc phí giao.

### 2.5. R04 — ngân sách bằng tổng, vượt tổng và phí giao

Engine tính lineTotal = quantity × (salePrice nếu có, nếu không là price), rồi cộng thành subtotal. Phí giao ở engine đang cố định30.000đ và shippingFeeEstimated=true; chưa áp voucher riêng vào phép tính Kit. Công thức nghiệp vụ đầy đủ trong yêu cầu có khoản giảm hợp lệ và phí giao theo địa chỉ; số tiền checkout phải được kiểm lại, không coi30.000đ là phí thật cho mọi đơn.

- total = subtotal + shippingFee tạm tính.
- Có budget: overBy = Math.max(0,total−budget), overBudget = overBy > 0.
- total = budget là đúng trần, không phải vượt; total nhỏ hơn budget cũng không vượt.
- Không gửi budget: overBy0, overBudget=false; budget0 vẫn là một trần bằng0.

Nếu vượt, engine giữ các nhu cầu và trả khoản chênh để khách điều chỉnh; không tự nâng ngân sách hoặc xóa món thiết yếu để làm số tiền trông phù hợp. Nếu khách chủ động bỏ món thiết yếu thì phải mất nhãn bộ đầy đủ, không được vừa thiếu đồ vừa gọi là đủ.

### 2.6. R05 — thay món, số lượng và đối chiếu ban đầu

Khi đổi SKU, engine kiểm tra ruleId hợp lệ, công dụng, scenario, trạng thái kinh doanh, sức chứa và tồn. Trường change chọn SKU mới cho đúng quy tắc. Khi không gửi quantity điều chỉnh, engine tính lại bằng Math.ceil(remaining / sức chứa hoặc unitQty của SKU mới); nếu gửi quantity thì dùng số được yêu cầu và kiểm tra số nguyên an toàn, không âm, đủ nhu cầu, không vượt tồn. Sai điều kiện ném KitAdjustmentError; KitService đổi lỗi này thành HTTP422 có ruleId. Các thay đổi hợp lệ được tính lại tổng tiền và cảnh báo ngân sách.

Ví dụ còn thiếu5 chỗ: thảm4 chỗ cần2 chiếc, thảm6 chỗ cần1 chiếc nếu không ép số lượng cũ. Nếu khách gửi rõ một chiếc thảm4 chỗ thì chỉ đáp ứng4/5 chỗ và phải bị từ chối. Code giao diện chỉ gán kết quả mới sau khi API trả thành công; khi yêu cầu báo lỗi thì không thay kết quả đang giữ bằng kết quả lỗi.

**Chênh lệch tại engine fc0a0b1, trước bản sửa53c6228:** bài yêu cầu chặn thay đổi tăng tổng tiền khi bộ sau điều chỉnh vượt ngân sách. Engine được đối chiếu chưa có nhánh từ chối theo điều kiện này; nó chỉ tính overBudget/overBy. Kiểm tra ngoại tuyến bằng một dòng seating giả lập:

| Tình huống | Theo yêu cầu bài | Kết quả thực tế của engine |
|---|---|---|
| 2 người, budget40.000, SKU rẻ10.000 + giao30.000 | Đúng trần, không vượt. | total40.000, overBudget=false, overBy0. |
| Đổi sang SKU20.000, sức chứa/tồn vẫn hợp lệ | Cần từ chối đổi làm tăng tổng lên50.000 khi budget40.000 và giữ kết quả trước. | Không ném lỗi; trả total50.000, overBudget=true, overBy10.000. |

Đây là kết quả tái hiện một khoảng thiếu nghiệp vụ, không phải ca được nghiệm thu Pass cho chức năng chặn ngân sách. Lượt đầu cần Hoàn/QA xử lý và không coi43 test hiện có là đã chứng minh điều kiện này. Hoàn đã bàn giao bản sửa53c6228 sau đó; kết quả kiểm tra mới ở mục2.10 thay cho kết luận về bản engine cũ, vẫn giữ ví dụ cũ để phân biệt hai nguồn.

### 2.7. Phiên bản quy tắc và D09

Engine là hàm tính trên rules/SKU được truyền vào, không tự truy vấn hoặc tự gắn ruleSetVersion. KitService trong nhánh Châu chọn RuleSet có status=PUBLISHED, version lớn nhất; dữ liệu không có hoặc sai cấu trúc bị trả503. Service chuẩn hóa id thành scenario:useType, mode DB shared/per_person thành shared/personal cho engine và essential thành kind, sau đó thêm ruleSetVersion cùng essential vào kết quả.

Theo hướng D09, bộ cần giữ phiên bản đã dùng để giải thích kết quả; khi quy tắc đổi, checkout phải đối chiếu và yêu cầu khách xác nhận lại thay vì âm thầm dùng bộ cũ. Đây là yêu cầu phiên bản, được REQUIREMENTS tách thành R06; bài bước2 gộp phần này vào R05 nên báo cáo diễn giải cả hai, không đánh lại mã yêu cầu. Mục này chưa chứng minh đầy đủ snapshot đơn hàng hoặc cơ chế xác nhận phiên bản ở checkout đã được nghiệm thu.

### 2.8. Danh mục định mức RuleSet v1 từ code nhánh Châu

Nguồn: kit-rules-v1.ts ở SHA225e441 được dẫn ở mục2.1;7 công dụng ×3 tình huống =21 quy tắc. Ký hiệu **E** = thiết yếu, **T** = tùy chọn. Định mức theo đơn vị công dụng, trước khi đổi sang quy cách bán của SKU.

| Hạng mục / useType | Mode lưu DB → engine | Đơn vị định mức | PICNIC | DATE | BEACH |
|---|---|---|---|---|---|
| Chỗ ngồi / seating | shared → shared | chỗ/người | 1 · E | 1 · E | 1 · E |
| Bình cá nhân / drink_personal | per_person → personal | bình/người | 1 · E | 1 · E | 1 · E |
| Hộp thực phẩm / food_container | per_person → personal | hộp/người | 1 · E | 1 · T | 1 · T |
| Dụng cụ ăn / utensils | per_person → personal | bộ/người | 1 · T | 1 · T | 1 · T |
| Ly/cốc / drink_cup | per_person → personal | ly/người | 1 · T | 1 · T | 1 · T |
| Khăn giấy / tissue | per_person → personal | tờ/người | 5 · E | 5 · E | 10 · E |
| Túi rác / trash_bag | per_person → personal | túi rời/người | 1 · E | 1 · E | 1 · E |

Ví dụ thảm4 chỗ tương ứng capacityPeople4 của SKU, không phải perPerson4 trong quy tắc. Giấy/túi bán theo gói hoặc cuộn cần dùng unitQty để làm tròn; không thay định mức tờ/túi bằng số gói. Bảng này mô tả dữ liệu code đã validate ngoại tuyến, chưa khẳng định dữ liệu Supabase hiện tại trùng bảng hoặc RuleSet v1 đã PUBLISHED.

### 2.9. Kiểm tra và điều kiện còn chờ

Ngày07/12/2026 chạy các test hiện có trên checkout cô lập cùng blob engine đã đối chiếu: npm test -w api -- src/kit/kit-engine.spec.ts src/kit/kit-integration.spec.ts → **2 file,43/43 ca Pass,0Fail**. Có các ca bằng tổng/thiếu1đ/dư1đ, giữ món thiết yếu khi vượt ngân sách, khấu trừ, đóng gói và điều kiện đổi món. Không suy kết quả này thành test HTTP/DB thật hoặc chứng minh chặn đổi tăng tiền khi vượt trần.

Kiểm tra bổ sung thực thi engine và dữ liệu quy tắc độc lập, không import seed.ts: validate21 quy tắc, mỗi tình huống7 quy tắc; ví dụ thảm5 người cho kết quả2 chiếc nếu chưa có,1 chiếc khi đã có2 chỗ; ngân sách bằng40.000 không vượt; ca đổi40.000→50.000 tái hiện khoảng thiếu R05. Xem [kết quả đối chiếu bước .2](evidence/PRJ-P4-PM-1.2/rules-review.json).

Lượt kiểm tra ban đầu chưa chạy API KitService hoặc database. Bản cập nhật ở mục2.10 đã chạy controller/KitService với Prisma mock, vẫn chưa có nghiệm thu dữ liệu thật, seed, migration, publish RuleSet hoặc Supabase.

### 2.10. Cập nhật review bản sửa R05 — engine53c6228 và KitService225e441

Hoàn bàn giao [commit53c6228](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/53c622838711cc927e51dc3ffa7b903af514cf18) trên prj/p4-bd1-1. Lượt kiểm tra này ghép **engine53c6228 + controller/KitService225e441** trong thư mục tạm, không merge các nhánh vào báo cáo và không truy cập Supabase. Đây là bản ghép để đối chiếu tích hợp, chưa phải SHA đã merge/deploy. Payload giao diện được đọc từ main68f5236.

Bản sửa tính beforeChange bằng cách chạy lại engine khi bỏ trường change. Nếu có change và budget, tổng mới vừa lớn hơn budget vừa lớn hơn beforeChange.total thì ném KitAdjustmentError. Service bắt đúng lỗi và trả HTTP422 có ruleId. Ngân sách bằng tổng, bộ tạo ban đầu vượt trần, đổi không có ngân sách và đổi giảm tổng khi truyền đủ dòng cũ đều được kiểm tra.

| Nhóm kiểm tra | Kết quả quan sát | Phạm vi |
|---|---|---|
| Bốn file test Hoàn bàn giao: kit-engine, kit-dto, kit-integration, kit-budget-change | 57/57 Pass,0Fail | Tái lập đúng lệnh Hoàn gửi. |
| Test KitService và HTTP hiện có của Châu | 35/35 Pass,0Fail | Service/controller thật, Prisma mock. |
| Bảy ca HTTP bổ sung để đối chiếu R05 | 5Pass,2Fail | Gồm ca chặn change trả422, bằng trần trả201 và hai điểm còn thiếu dưới đây. |
| Lint/build API trên bản ghép | Cả hai exit0 | Không thay cho kiểm tra DB, bản deploy hoặc review QA. |

**Điểm1 — điều chỉnh quantity qua lines:** giao diện adjustLine gửi lines, không gửi change. Với4 người, SKUcheap10.000đ/chiếc, phí30.000đ, budget40.000đ, nâng quantity từ1 lên2 tạo total50.000đ. POST /api/kits/adjust hiện trả201, overBudget=true, overBy10.000; theo yêu cầu chặn điều chỉnh làm tăng tiền vượt trần, ca này cần bị từ chối. Guard mới chỉ chạy khi có input.change nên chưa bao phủ đường này.

**Điểm2 — thiếu dòng mục tiêu trước khi đổi:** giao diện chooseSku bỏ dòng sắp đổi khỏi lines rồi gửi change. Trong dữ liệu giả lập, bộ trước có SKUdear30.000đ + giao30.000đ =60.000đ, budget35.000đ; đổi sang SKUmid20.000đ sẽ giảm còn50.000đ. Gửi kèm dòng dear cũ thì được201; bỏ dòng cũ theo hình dạng payload giao diện thì bị422. Engine dựng lại bộ mặc định rẻ40.000đ làm beforeChange, vì payload không còn trạng thái dòng mục tiêu để so với tổng cũ60.000đ. Cần thống nhất cách truyền/đọc trạng thái trước thay đổi giữa frontend, KitService và engine; không chỉ giả định beforeChange luôn là bộ khách đang giữ. Trạng thái trước trong ca này được tạo qua build có lines; chưa chạy trình duyệt hoặc khẳng định hành trình UI thực đã tạo trạng thái đó.

Chi tiết payload/response, nguồn và tên ca: [JSON review53c6228](evidence/PRJ-P4-PM-1.2/r05-53c6228-review.json). [Hướng dẫn tái hiện](evidence/PRJ-P4-PM-1.2/R05-REVIEW.md) và [harness HTTP](evidence/PRJ-P4-PM-1.2/r05-http-review.spec.ts) được lưu cùng bằng chứng. Bộ test bổ sung còn2Fail, không được trình bày thành toàn bộ tích hợp đã Pass.

Kết luận về code: bản sửa đã xử lý được nhánh change tăng tiền vượt trần và Service trả lỗi đúng; hai điểm tích hợp bổ sung cần Hoàn/Châu phối hợp frontend, rồi Ngọc đối chiếu đúng bản. **Kết luận về bước .2:** phần tài liệu đã soạn đủ để review theo tiêu chí mô tả năm quy tắc; không yêu cầu chờ task P5 hoặc các phụ thuộc P4 đã Done. Chưa có phản hồi review tài liệu mới và chưa kết luận toàn bộ runtime đã nghiệm thu. Không thay đổi trạng thái issue, code nghiệp vụ, cấu hình hoặc dữ liệu chung trong lượt đối chiếu này.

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

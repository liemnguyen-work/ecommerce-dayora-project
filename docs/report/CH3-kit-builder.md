# Chương 3 · Kit Builder

Phạm vi bước này: **PRJ-P4-PM-1.1 — Mô tả đầu vào tạo bộ**. Đối chiếu mã nguồn trên main tại commit [00865f6](https://github.com/liemnguyen-work/ecommerce-dayora-project/commit/00865f64ab9e9bd55c78f8d055e550ec978c55c6). Nội dung mô tả hợp đồng đầu vào và hành vi engine hiện có; chưa phải kết quả nghiệm thu API hoặc dữ liệu Supabase.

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

## 2. Quy tắc nghiệp vụ R01–R05

Phần giải thích chi tiết được thực hiện ở bước PRJ-P4-PM-1.2; chưa triển khai trong bước .1. Nguồn yêu cầu hiện có thêm R06–R07; bước sau cần phân biệt phạm vi bài với phần mở rộng của tài liệu yêu cầu.

## 3. Kịch bản thực nghiệm và kiểm chứng số liệu

Thực hiện ở bước PRJ-P4-PM-1.3 sau khi có dữ liệu và bằng chứng tương ứng; chưa có kết quả thực nghiệm mới được ghi nhận ở bước .1.

# PRJ-P6-BD1-3 — Kiểm tra kiến thức

- [x] Các ca kit-engine.spec.ts
- [x] Các ca kit-ai.spec.ts
- [x] Báo số vượt ngân sách
- [x] Tự tính số lượng khi đổi SKU
- [x] Mua lại món tự lo
- [x] Chuẩn hóa owned trong parse và chat
- [x] Khó khăn và cách xử lý

1. Mỗi ca trong kit-engine.spec.ts kiểm tra điều gì?
Các ca Kit Engine từ P4
1. Khấu trừ cá nhân đúng công dụng: Trừ số đồ đã có theo từng useType, như bình nước và cốc.
2. Khấu trừ dư không âm: Khi đồ đã có nhiều hơn nhu cầu, số cần mua vẫn bằng 0, không bị âm.
3. Làm tròn đóng gói sau khấu trừ: Tính số gói cần mua sau khi trừ số khăn đã có.
4. Khấu trừ sức chứa đồ dùng chung: Trừ số chỗ được đáp ứng bởi thảm đã có trước khi tính số thảm cần mua.
5. Chọn SKU khác khi tồn bị giữ: Nếu một SKU không còn hàng khả dụng do đã được giữ hết, chọn SKU thay thế.
6. Chọn SKU theo tổng tiền dòng thay vì đơn giá: So sánh tổng chi phí mua đủ nhu cầu để chọn SKU phù hợp.
7. Thiếu thiết yếu đánh dấu chưa đầy đủ: Nếu không có SKU cho món thiết yếu, bộ kit được đánh dấu chưa đầy đủ và có cảnh báo.
8. Ngân sách bằng tổng không vượt: Khi ngân sách đúng bằng tổng tiền, overBudget là false và overBy bằng 0.
9. Báo vượt ngân sách không bỏ thiết yếu: Khi tổng tiền vượt ngân sách, hệ thống báo vượt nhưng vẫn giữ các món thiết yếu.
10. Thay thiếu sức chứa bị từ chối: Từ chối lựa chọn thảm không đủ chỗ cho cả nhóm.
11. Khấu trừ bình cho nhiều trường hợp: Với các mức số người và số bình đã có khác nhau, kiểm tra số bình cần mua còn lại.
12. Đóng gói khăn cho nhiều trường hợp: Kiểm tra số khăn còn thiếu và số gói cần mua sau khi trừ đồ đã có.
13. Kiểm tra tồn drink: So sánh hàng trong kho sau khi trừ hàng đã được giữ để xác định có đủ bán hay không.
14. Kiểm tra chênh lệch ngân sách: Với các mức ngân sách thấp hơn, bằng hoặc cao hơn tổng tiền, kiểm tra overBudget và overBy.
15. Kiểm tra các lựa chọn thay không hợp lệ: Từ chối SKU sai công dụng, số lượng vượt tồn hoặc không đủ nhu cầu cá nhân.
16. Cộng các vật dụng đã có cùng công dụng: Nếu có nhiều dòng owned cùng useType, cộng chúng trước khi tính số cần mua.
17. Tổng tiền gồm phí giao hàng tạm tính: Kiểm tra tổng tiền bằng tiền sản phẩm cộng phí giao hàng dự kiến.
18. Dùng giá sale khi so tổng tiền dòng: Dùng giá khuyến mãi để tính và so sánh chi phí giữa các SKU.
19. Không chọn SKU đã ngừng kinh doanh: Bỏ qua SKU có trạng thái INACTIVE và chọn SKU hợp lệ khác.
Các mục 11–15 dùng it.each(...), tức là một mẫu test được chạy với nhiều bộ dữ liệu hoặc tình huống.
Các ca bổ sung cho P6
20. Báo số vượt ngân sách khi thay món: Khi đổi sang thảm đắt hơn làm vượt ngân sách, ném KitAdjustmentError kèm đúng ruleId và overBy: 10000.
21. Đổi thảm tự tính số lượng: Đổi từ thảm 4 chỗ sang thảm 2 chỗ cho nhóm 4 người thì tự tính cần 2 thảm.
22. Bật món tùy chọn tự tính số lượng: Khi bật cốc theo gói 2 chiếc cho 4 người, hệ thống tự tính cần 2 gói.
23. Tự tính sau khi trừ đồ tự lo: Nếu đã có thảm đủ 2 chỗ trong nhóm 4 người, chỉ tính mua thêm đủ cho 2 người còn thiếu.
24. Tôn trọng số lượng khách chọn: Nếu khách gửi số lượng đủ thì dùng số đó; nếu số lượng được gửi không đủ sức chứa thì từ chối.
2. Mỗi ca trong kit-ai.spec.ts kiểm tra điều gì?
Theo file bạn đã gửi trước đó, có 7 ca:
1. Kiểm tra text: Từ chối văn bản không hợp lệ bằng 400 và không gọi Gemini.
2. Gửi schema, key và văn bản: Kiểm tra request gửi đúng dữ liệu cần thiết và xử lý phản hồi giả lập có ngân sách 800000.
3. Lọc useType lạ và cắt note: Loại công dụng không có trong RuleSet, làm sạch ghi chú và giới hạn 200 ký tự.
4. Trả 503 khi AI không khả dụng: Kiểm tra thiếu key, lỗi mạng, timeout hoặc Gemini trả 429.
5. Giới hạn 10 lượt theo IP: Lượt thứ 11 bị trả 429, có Retry-After và không gọi Gemini thêm.
6. Từ chối số người ngoài khoảng 1–8: Nếu AI trả 12 người thì hệ thống trả 422.
7. Trả 502 khi Gemini trả JSON hỏng: Phát hiện nội dung JSON không đọc được và trả 502.
Lưu ý: Bản kit-ai.spec.ts mình đã thấy chưa có các ca P6 về mua lại đồ tự lo và chuẩn hóa owned trong parse, chat. Nếu bạn có bản test mới bổ sung các ca này, cần đối chiếu thêm trước khi khẳng định chúng đã được kiểm thử.
3. Báo overBy để làm gì? Nếu bỏ thì điều gì hỏng?
Trả lời:

overBy cho biết số tiền vượt ngân sách khi khách điều chỉnh bộ kit. Ví dụ, tổng mới là 50.000 đồng và ngân sách là 40.000 đồng thì overBy là 10.000 đồng.

Thông tin này giúp giao diện báo cụ thể cho khách để họ cân nhắc đổi món hoặc điều chỉnh ngân sách. Nếu bỏ overBy, hệ thống có thể vẫn từ chối điều chỉnh vượt ngân sách nhưng không cho biết vượt bao nhiêu; ca test kiểm tra lỗi có overBy: 10000 sẽ không đạt.
4. Vì sao đổi SKU không gửi quantity cần tự tính số lượng? Nếu khách gửi số lượng thì sao?
Trả lời:

Mỗi SKU có thể có quy cách hoặc sức chứa khác nhau, nên khi khách đổi SKU mà không nhập số lượng, hệ thống cần tự tính lại theo nhu cầu còn thiếu sau khi trừ đồ đã có.

Ví dụ, nhóm 4 người đang dùng một thảm 4 chỗ. Nếu đổi sang thảm 2 chỗ, hệ thống tự tính cần 2 thảm. Nếu đã tự lo được 2 chỗ, chỉ cần mua thêm 1 thảm 2 chỗ.

Nếu khách chủ động gửi quantity, hệ thống dùng số lượng khách chọn nhưng vẫn kiểm tra các điều kiện liên quan, như có đủ sức chứa và hàng tồn hay không. Nếu số lượng không đủ nhu cầu, hệ thống từ chối điều chỉnh.
5. Khi khách muốn mua lại bình nước đã tự lo, hệ thống cần làm gì?
Trả lời:

Hệ thống cần nhận diện ý định muốn mua lại và loại bình nước tương ứng khỏi danh sách owned. Sau đó, Kit Engine tính lại số bình cần mua theo nhu cầu của nhóm.

Nếu không làm vậy, hệ thống vẫn coi bình nước là đồ khách tự lo và tiếp tục khấu trừ, dẫn đến không đề xuất mua hoặc đề xuất thiếu số bình khách muốn mua lại.
6. Vì sao cần chuẩn hóa owned tự lo trong parse và chat?
Trả lời:

Khi khách nói “tôi tự lo”, AI có thể trả số lượng hoặc sức chứa không chính xác. Vì vậy, backend cần chuẩn hóa theo RuleSet và số người trước khi đưa dữ liệu vào Kit Engine.

Ví dụ, nhóm 4 người tự lo thảm và định mức cần 4 chỗ, hệ thống cần ghi nhận thảm tự lo có sức chứa đủ 4 người. Nhờ đó, Kit Engine không đề xuất mua thêm thảm không cần thiết.

Cần áp dụng nhất quán ở cả parse và chat để cùng một ý định của khách cho ra dữ liệu tự lo tương ứng, dù khách nhập qua cách nào. Phần tích hợp ai-chat vẫn cần được hoàn thiện và kiểm tra theo hợp đồng chung của nhóm.
7. Bạn gặp khó khăn nào trong task và đã xử lý thế nào?
Trả lời:

Trong task này, em gặp hai điểm cần làm rõ.

Thứ nhất, quy tắc số lượng ở P4 khác với yêu cầu của P6. Sau khi thảo luận, nhóm thống nhất em thực hiện theo yêu cầu P6; các thành viên liên quan sẽ rà soát và điều chỉnh phần P4 sau để đảm bảo thống nhất.

Thứ hai, hiện tại nhóm chưa có hợp đồng ai-chat. Em đã thực hiện phần này theo đề xuất trước, sau đó sẽ nhờ thành viên phụ trách tích hợp vào hợp đồng chung và kiểm tra lại.

Như vậy, hai phần còn cần theo dõi là việc đồng bộ quy tắc P4 với P6 và tích hợp, kiểm thử ai-chat theo hợp đồng của nhóm.

## Bổ sung các ca kit-ai.spec.ts

8. Chuẩn hóa owned tự lo từ AI trong parse: Kiểm tra dữ liệu đồ khách tự lo được AI trích xuất qua parse được chuẩn hóa theo định mức của hệ thống.
9. Chuẩn hóa đồ dùng chung tự lo theo sức chứa: Kiểm tra đồ dùng chung khách tự lo được chuẩn hóa sức chứa đủ theo nhu cầu của nhóm.
10. Mua lại bình nước đã tự lo: Kiểm tra khi khách muốn mua lại bình nước, hệ thống bỏ bình nước khỏi owned để tính mua lại.
11. Chuẩn hóa owned tự lo từ AI trong parse và chat: Kiểm tra việc chuẩn hóa đồ tự lo được áp dụng nhất quán ở cả hai luồng parse và chat.
12. Chat giữ đồ tự lo khi không chọn mua lại: Kiểm tra danh sách đồ tự lo được giữ lại khi khách không yêu cầu mua lại món đó.
13. Chat từ chối thay đổi rule không có trong bộ: Kiểm tra chat từ chối yêu cầu điều chỉnh một quy tắc không thuộc bộ kit hiện tại.
14. Chat chuẩn hóa sức chứa tự lo nhưng giữ lượng đồ đã có: Kiểm tra sức chứa của đồ tự lo được chuẩn hóa, đồng thời lượng đồ đã có cần giữ lại vẫn được bảo toàn.
15. Từ chối chuẩn hóa tự lo khi không có định mức trong kịch bản: Kiểm tra hệ thống từ chối chuẩn hóa đồ tự lo nếu không tìm thấy định mức tương ứng trong kịch bản.

### Làm rõ sau đối chiếu

Ca mua lại còn kiểm tra thay đổi chọn mua và ghi chú; cần chạy lại Kit Engine với dữ liệu đã cập nhật để tính số cần mua. Ca rule không có trong bộ kiểm tra backend từ chối thay đổi do AI trả về nếu rule không thuộc các dòng được gửi. File kit-ai.spec.ts đã có 15 ca, bao gồm tám ca bổ sung ở trên; test dùng Gemini giả lập.

## Hai câu luyện thêm

1. Nhóm 4 người đã tự lo thảm đủ 2 chỗ, đổi sang SKU thảm 2 chỗ mà không gửi quantity: engine tính mua 1 thảm. Nhóm chỉ còn thiếu 2 chỗ, mỗi thảm đáp ứng 2 chỗ nên cần 2 ÷ 2 = 1 thảm.

2. Chat không chọn mua lại bình nước: không xóa bình nước khỏi owned. Khi tính bộ tiếp theo, Kit Engine khấu trừ số bình đã có khỏi nhu cầu rồi chỉ tính mua phần còn thiếu; nếu đã đủ thì số cần mua bằng 0.

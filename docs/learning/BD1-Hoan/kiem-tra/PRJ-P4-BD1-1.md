# Tự kiểm tra kiến thức PRJ-P4-BD1-1

- [x] Các ca kiểm thử
- [x] Khấu trừ cá nhân
- [x] Làm tròn đóng gói
- [x] Chọn SKU khi tồn bị giữ
- [x] Kiểm tra ngân sách
- [x] Từ chối thay thiếu sức chứa
- [x] Điều khó nhất

1. Mỗi it(...) trong kit-engine.spec.ts kiểm tra điều gì?
1. Khấu trừ cá nhân đúng công dụng: Kiểm tra số lượng đồ đã có được trừ đúng theo từng công dụng; đồ uống chỉ trừ vào đồ uống, ly chỉ trừ vào ly.
2. Khấu trừ dư không âm: Kiểm tra khi số đồ đã có nhiều hơn nhu cầu thì số cần mua bằng 0, không bị âm.
3. Làm tròn đóng gói sau khấu trừ: Kiểm tra số khăn cần mua được tính sau khi trừ khăn đã có, sau đó làm tròn lên theo số khăn trong một gói.
4. Khấu trừ sức chứa đồ dùng chung: Kiểm tra đồ dùng chung đã có được quy đổi thành số người đáp ứng được trước khi trừ vào nhu cầu.
5. Chọn SKU khác khi tồn bị giữ: Kiểm tra hệ thống chọn sản phẩm khác cùng công dụng khi sản phẩm ban đầu không còn hàng khả dụng do hàng đã được giữ.
6. Chọn SKU theo tổng tiền dòng thay vì đơn giá: Kiểm tra hệ thống chọn phương án có tổng tiền cần mua thấp hơn, dựa trên cả giá bán và số lượng gói phải mua.
7. Thiếu thiết yếu đánh dấu chưa đầy đủ: Kiểm tra bộ vật dụng được đánh dấu chưa đầy đủ và có cảnh báo khi không tìm được sản phẩm thiết yếu.
8. Ngân sách bằng tổng không vượt: Kiểm tra khi ngân sách vừa bằng tổng tiền thì không báo vượt ngân sách và số tiền vượt bằng 0.
9. Báo vượt ngân sách không bỏ thiết yếu: Kiểm tra khi tổng tiền vượt ngân sách, hệ thống vẫn giữ các món thiết yếu và báo số tiền vượt.
10. Thay thiếu sức chứa bị từ chối: Kiểm tra hệ thống báo lỗi khi người dùng chọn số lượng sản phẩm thay thế không đủ sức chứa cho số người cần phục vụ.
11. it.each khấu trừ bình: Kiểm tra nhiều trường hợp khác nhau về số người và số bình đã có, bảo đảm tính đúng số bình cần mua và không âm.
12. it.each đóng gói khăn: Kiểm tra nhiều trường hợp khăn đã có ít hơn, bằng hoặc nhiều hơn nhu cầu để tính đúng số khăn còn thiếu và số gói cần mua.
13. it.each tồn drink: Kiểm tra khả năng đáp ứng dựa trên tồn khả dụng = tồn kho − số lượng đã giữ; nếu không đủ thì đánh dấu bộ vật dụng chưa đầy đủ.
14. it.each ngân sách chênh tổng: Kiểm tra các trường hợp ngân sách thấp hơn, bằng hoặc cao hơn tổng tiền; đồng thời kiểm tra số tiền vượt và trạng thái đầy đủ của bộ vật dụng.
15. it.each từ chối thay sản phẩm: Kiểm tra việc báo lỗi trong ba trường hợp: sản phẩm thay sai công dụng, số lượng chọn vượt tồn khả dụng hoặc không đủ đáp ứng nhu cầu cá nhân.
16. Cộng các vật dụng đã có cùng công dụng: Kiểm tra các mục đồ đã có cùng công dụng được cộng lại trước khi tính số lượng cần mua.
17. Tổng tiền gồm phí giao hàng tạm tính: Kiểm tra tổng tiền bằng tiền sản phẩm cộng với phí giao hàng tạm tính.
18. Dùng giá sale khi so tổng tiền dòng: Kiểm tra hệ thống sử dụng giá khuyến mãi để tính tiền và lựa chọn SKU phù hợp.
19. Không chọn SKU đã ngừng kinh doanh: Kiểm tra hệ thống bỏ qua sản phẩm ngừng kinh doanh và chọn sản phẩm đang hoạt động khác.
Các nhóm it.each chạy nhiều bộ dữ liệu, nên nếu tính từng bộ dữ liệu riêng lẻ thì đoạn mã có 38 ca kiểm thử.
2. Bước 1 — Khấu trừ cá nhân đúng công dụng
Trả lời: Bước này dùng để tính số lượng cần mua sau khi trừ đi các vật dụng người dùng đã có, đồng thời bảo đảm mỗi vật dụng chỉ được trừ vào đúng công dụng của nó.

Ví dụ, cần 4 đồ uống và đã có 2 thì chỉ cần mua thêm 2; số ly đã có không được dùng để trừ vào đồ uống. Nếu bỏ bước này, hệ thống có thể yêu cầu mua dư hoặc trừ nhầm giữa các loại. Test “khấu trừ cá nhân đúng công dụng” sẽ không đạt; các test khác về khấu trừ đồ đã có cũng có thể thất bại.
3. Bước 2 — Làm tròn đóng gói sau khấu trừ
Trả lời: Bước này dùng để tính số gói sản phẩm phải mua sau khi đã trừ số lượng người dùng có sẵn. Vì sản phẩm được bán theo gói nên số gói cần làm tròn lên.

Ví dụ, 4 người cần 20 tờ khăn, đã có 7 tờ nên còn thiếu 13 tờ. Nếu một gói có 100 tờ thì cần mua 1 gói. Nếu bỏ bước này, hệ thống có thể tính sai số gói hoặc tính sai tiền. Test “làm tròn đóng gói sau khấu trừ” và nhóm test “đóng gói khăn” sẽ không đạt.
4. Bước 3 — Chọn SKU khác khi tồn bị giữ
Trả lời: Bước này giúp hệ thống kiểm tra lượng hàng thực sự có thể mua bằng cách lấy tồn kho trừ đi số lượng đã được giữ. Nếu SKU ban đầu không đủ hàng khả dụng, hệ thống sẽ tìm SKU khác cùng công dụng.

Ví dụ, SKU đầu tiên có 20 sản phẩm nhưng cả 20 đã được giữ thì không còn hàng khả dụng; hệ thống cần chọn SKU dự phòng nếu SKU đó đáp ứng đủ. Nếu bỏ bước này, hệ thống có thể chọn sản phẩm không còn đủ hàng hoặc không tìm sản phẩm thay thế. Test “chọn SKU khác khi tồn bị giữ” và một số trường hợp trong nhóm “tồn drink” có thể thất bại.
5. Bước 4 — Ngân sách bằng tổng không vượt
Trả lời: Bước này xử lý trường hợp ranh giới: khi ngân sách bằng đúng tổng tiền, hệ thống xác định đơn hàng không vượt ngân sách. Chỉ khi tổng tiền lớn hơn ngân sách thì mới báo vượt.

Nếu xử lý sai điều kiện này, chẳng hạn dùng total >= budget để xác định vượt ngân sách, đơn hàng vừa đủ tiền vẫn bị báo vượt. Test “ngân sách bằng tổng không vượt” và trường hợp chênh lệch bằng 0 trong nhóm test ngân sách sẽ không đạt.
6. Bước 5 — Từ chối thay món thiếu sức chứa
Trả lời: Bước này kiểm tra món đồ dùng chung do người dùng chọn có đủ sức chứa để đáp ứng nhu cầu hay không.

Ví dụ, có 8 người nhưng người dùng chỉ chọn 1 sản phẩm đáp ứng được 4 người thì hệ thống từ chối điều chỉnh và báo lỗi KitAdjustmentError. Nếu bỏ bước này, bộ vật dụng có thể được chấp nhận dù không đủ phục vụ mọi người. Test “thay thiếu sức chứa bị từ chối” sẽ không đạt.
7. Điều khó nhất trong task
Trả lời: Khó khăn của em lúc đầu là chưa rõ ai phụ trách phần DTO và tích hợp API, nên em lo nếu tự thực hiện thì có thể bị trùng công việc với thành viên khác. Sau khi kiểm tra và làm rõ phạm vi công việc, em thực hiện phần DTO, còn phần tích hợp API do bạn Châu phụ trách. Việc này giúp nhóm phân chia công việc rõ ràng và tránh chồng lấn.

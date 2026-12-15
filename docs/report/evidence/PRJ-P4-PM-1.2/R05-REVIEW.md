# Review R05 sau commit53c6228

Bằng chứng: r05-53c6228-review.json. Harness r05-http-review.spec.ts dùng controller/KitService225e441 và engine53c6228, Prisma mock, HTTPlocalhost. Đây là bản ghép kiểm tra, không phải xác nhận đã merge, deploy hoặc chạy Supabase.

Để tái hiện trong một checkout cô lập đã ghép đúng hai nguồn, chép harness vào apps/api/src/kit/r05-review-http.spec.ts rồi chạy npm test -w api -- r05-review-http. Có thể đặt DAYORA_R05_REVIEW_OUTPUT để chọn nơi ghi response; bản harness lưu kèm chỉ đổi đích ghi artifact sang đường dẫn tương đối so với bản đã chạy. Không chép .env thật, không chạy seed/migration.

Kết quả tại lần kiểm tra:57/57 test Hoàn Pass;35/35 test Service/HTTP có sẵn Pass;7 ca HTTP bổ sung có5Pass,2Fail. Hai ca Fail là bằng chứng khoảng thiếu còn cần xử lý, chưa phải test thuộc suite CI của repo. File trong docs/evidence không tự được npm test của workspace api thu thập.

Ca thứ hai tạo trạng thái đầu bằng build với lines cho SKU dear giá30.000đ, phí30.000đ, total60.000đ, budget35.000đ. Đổi sang mid giá20.000đ là giảm còn50.000đ. Cung cấp dòng cũ thì được nhận, bỏ dòng cũ theo hình dạng payload frontend thì bị422. Đây là kiểm tra hợp đồng truyền trạng thái trước thay đổi; chưa chứng minh luồng thao tác người dùng trên trình duyệt thực tế đã đi qua trạng thái này.

Giữ nguyên rules-review.json của lượt trước để phân biệt engine trước và sau bản sửa; không dùng kết quả43 test cũ làm kết quả của57 test mới.

---
tags: [release, p7]
---
# Checklist phát hành (AC09, P7)

Người chịu trách nhiệm: DO Kiệt (deploy), QA Ngọc (test), PM Liêm (báo cáo). Đánh dấu khi có bằng chứng, ghi commit hoặc link.

## Link (phải sống tới khi có điểm)
- [ ] Website: [DAYORA trên Vercel](https://ecommerce-dayora-project.vercel.app/)
- [ ] API: [Render health](https://ecommerce-dayora-project.onrender.com/api/health) và [health qua Vercel](https://ecommerce-dayora-project.vercel.app/api/health). Ghi SHA đang chạy trước buổi demo
- [ ] GitHub: https://github.com/liemnguyen-work/ecommerce-dayora-project
- [ ] Google Drive phụ lục (báo cáo, video, ảnh): ______
- [ ] Kiểm lại cả 4 link vào ngày nộp và ngày bảo vệ

## Source và lịch sử
- [ ] CI GitHub Actions xanh trên `main` (lint, test, build và kiểm tra hợp đồng theo workflow hiện hành)
- [ ] Lịch sử commit theo task trong [ROADMAP](ROADMAP.md), không dồn cuối kỳ
- [ ] Mỗi thành viên có commit thật trong repo nhóm ([PROGRESS](PROGRESS.md))
- [ ] Không có `.env`, khóa, mật khẩu trong git (`git ls-files | grep -i env` chỉ ra `.env.example`)

## Chức năng (không còn lỗi chặn mua)
- [ ] AC01 đi trọn: chọn hàng → giỏ → checkout → QR → giao dịch SePay Test mode → webhook → đơn "Đã thanh toán"
- [ ] Kit Builder giữ lựa chọn của Guest qua đăng nhập, kiểm tra lại rồi thêm vào giỏ. Không demo như guest checkout
- [ ] Không còn lỗi Critical/High mở sau usability ([USABILITY](testing/USABILITY.md))
- [ ] Tài khoản demo khách + admin ghi trong phụ lục, mật khẩu riêng cho buổi chấm
- [ ] Biến môi trường trên nền tảng deploy đủ, không dán khóa vào chat hay commit

## Kiểm thử
- [ ] ≥24 ca Kit Builder có expected/actual ([AC02-KIT-CASES](testing/AC02-KIT-CASES.md))
- [ ] Bảng AC03–AC07 ([TEST-CASES](testing/TEST-CASES.md)) đã điền Actual
- [ ] Ảnh 1366 px và 390 px các trang chính
- [ ] Ảnh minh chứng có ngày giờ hoặc gắn với commit

## Báo cáo và phụ lục
- [ ] File Word đặt tên theo quy định
- [ ] Bảng đánh giá mức độ tham gia chi tiết từng người
- [ ] Chương 3 đối chiếu đủ các khía cạnh yêu cầu, thiết kế, dữ liệu, xử lý, code/giải thích, trước/sau, kiểm tra và AI hỗ trợ theo [REPORT-OUTLINE](REPORT-OUTLINE.md)
- [ ] Phụ lục đủ mục theo REPORT-OUTLINE
- [ ] Đạo văn dưới ngưỡng của LMS
- [ ] Nhật ký AI mỗi người tự ghi ([quy tắc ghi log](ai-logs/ai-logging-rules.md)), `AI_USAGE_LOG.md` dẫn đủ 8 log

## Buổi bảo vệ
- [ ] Máy demo đã mở sẵn web, repo, VS Code; mạng dự phòng (4G)
- [ ] Video dự phòng luồng AC01 và Kit Builder (≤ 3 phút)
- [ ] Mỗi người tập một bài sửa đơn giản + một bài nâng cao trong module mình ([DEMO-SCRIPT](DEMO-SCRIPT.md))
- [ ] Trình bày 10–15 phút, bấm giờ khi tập


## Đối chiếu phiên bản và tài liệu trước bàn giao

- [ ] README, kiến trúc, nghiệp vụ và quyền khớp với commit được nộp.
- [ ] Backend đã hỗ trợ API mà frontend đang dùng, đối chiếu SHA nguồn và `/api/health`.
- [ ] Bản sửa Kit AI được đối chiếu đúng nhánh/commit, không mặc định push nhánh là đã triển khai website chính thức.
- [ ] Minh chứng phân biệt dữ liệu/API mô phỏng, tự kiểm kỹ thuật và kết quả QA.
- [ ] Không đổi lịch sử log, kết quả QA hoặc đánh dấu đạt khi chưa có bằng chứng.

Việc điền URL trong checklist không đánh dấu kiểm tra thành công. Link Drive/phụ lục, Figma và tài khoản trình bày lấy đúng bản nhóm dùng khi nộp, không tự tạo hoặc đoán giá trị.

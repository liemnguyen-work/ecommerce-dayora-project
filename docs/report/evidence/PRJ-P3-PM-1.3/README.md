# Bằng chứng PRJ-P3-PM-1.3

Code/test: 00865f64ab9e9bd55c78f8d055e550ec978c55c6, repo nhóm DAYORA.
Kết quả: 7 file, 25 test đạt, exit 0. Tên ca giữ đúng JSON/verbose output.

- vitest-output.txt: lần chạy đạt, chỉ loại mã màu ANSI; có log lỗi DB giả lập được mong đợi ở ca HTTP 500.
- vitest-results.json: dữ liệu do Vitest xuất.
- test-run.json: metadata thực thi, mức mock/HTTP, thời gian và bảng 25 ca đã đối chiếu.
- setup-attempt-1.txt: lần đầu 20 test chạy đạt, 3 suite chưa nạp do thiếu liên kết dependency API; không phải kết quả cuối.
- prisma-generate.txt, lint-output.txt, build-output.txt: kết quả chuẩn bị/kiểm tra thực tế.
- vitest-output-rendered.svg: bản hiển thị lại trích stdout thật, không phải ảnh chụp cửa sổ Terminal. Dùng TXT/JSON để kiểm toán.
- sepay-testmode-http200.png: ảnh Liêm cung cấp, Gửi thử 200/429 ms; chưa chứng minh đơn QA PAID.
- manifest.json: hash các tệp trong bộ.

Không dùng database hay khóa thật, không chạy migration/seed. Kết quả không thay chứng minh SQL rollback/unique/concurrency hoặc nghiệm thu toàn luồng.

vitest-output-rendered.png là cùng trích stdout được hiển thị thành PNG; SVG đi kèm là bản vector.

Chuẩn hóa tệp text trước đưa vào Git: xuống dòng LF, bỏ mã màu ANSI và khoảng trắng cuối dòng; không sửa tên ca, số liệu hoặc kết quả. Hash trong manifest tính theo byte của bản phát hành LF; checkout Windows có thể chuyển xuống dòng CRLF.

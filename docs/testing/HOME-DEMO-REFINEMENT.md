# Tinh chỉnh minh họa tạo bộ và câu chuyện trang chủ

## Phạm vi và nguồn

Liêm yêu cầu hai khối trang chủ theo ảnh gửi ngày 16/12/2026. Khối tạo bộ chỉ trình bày các món đã chọn, không có thẻ “Chưa có sản phẩm phù hợp”. Phần câu chuyện kết hợp nền xanh nhạt, số bước lớn và ảnh ngang của bản cũ với chuyển bước khi cuộn, nút bấm và thanh tiến độ. PM cho phép commit/push tiếp vào nhánh feat/promotion-detail-preview-20261216 của [PR #1015](https://github.com/liemnguyen-work/ecommerce-dayora-project/pull/1015), không tạo nhánh mới.

Đây là bổ sung sau commit 6fd42fb. Biên bản trước giữ kết quả lịch sử, riêng minh họa tạo bộ và bố cục story được cập nhật tại đây. Không thay Kit Engine, dữ liệu giá quản trị, tồn kho, checkout, SePay hoặc các tệp QA.

## Minh họa tạo bộ

Ba ví dụ được soạn thành bộ món thiết yếu, tách khỏi API trả giá. BEACH và DATE có chỗ ngồi, bình cá nhân, khăn giấy, túi rác. PICNIC bổ sung hộp thực phẩm, theo phân loại thiết yếu/tùy chọn trong prisma/kit-rules-v1.ts. Không lấy việc ẩn dòng thiếu làm bằng chứng một kết quả backend đã đủ. Không tự tăng ngân sách. Ví dụ không hiển thị các mục tùy chọn rỗng của snapshots cũ.

Giá bình 500 ml 129.000 đ là giá minh họa theo ảnh PM, không cập nhật giá SKU trong DB hoặc seed. Ghi chú ngay tại ví dụ nói rõ giá theo thời điểm soạn và giá/hàng được kiểm tra lại khi mở Tạo bộ. Link chuyển đúng scenario, people, budget và sức chứa thảm đã có, hệ thống tạo bộ thật vẫn tự tính lại theo dữ liệu hiện hành.

| Ví dụ | Món hiển thị | Tiền hàng | Phí giao minh họa | Tổng tạm tính | Ngân sách |
| --- | --- | --- | --- | --- | --- |
| Đi biển 5 người, đã có thảm 4 chỗ | 4 dòng, thảm cá nhân ×1, bình 500 ml ×5, khăn giấy ×1, túi rác ×1 | 782.000 đ | 30.000 đ | 812.000 đ | 900.000 đ |
| Hẹn hò 2 người | 4 dòng, thảm 2 chỗ ×1, bình 500 ml ×2, khăn giấy ×1, túi rác ×1 | 455.000 đ | 30.000 đ | 485.000 đ | 500.000 đ |
| Picnic 4 người | 5 dòng, thảm 4 chỗ ×1, bình 750 ml ×4, hộp 600 ml ×4, khăn giấy ×1, túi rác ×1 | 1.149.000 đ | 30.000 đ | 1.179.000 đ | Không giới hạn |

Tổng tiền được tính từ unitPrice × quantity, phí giao cộng một lần. Giữ typing, lần lượt hiện món, chọn câu để phát lại, trạng thái hoàn tất và cảnh báo vượt ngân sách nếu dữ liệu ví dụ thay đổi. Nền xanh/vàng có sắc đỏ nhẹ, thẻ món compact có hover, CTA Tạo bộ đỏ và CTA mở bộ xanh với hover đỏ. Giảm chuyển động bỏ typing/dịch chuyển.

## Câu chuyện bốn bước

Khôi phục tiêu đề “Một ngày cùng DAYORA”, số 01–04 lớn, nhãn hành trình, thông điệp “Mỗi chuyến đi đều có một câu chuyện”, ảnh ngang 1130/636 và nền xanh nhạt. Bước cuối dùng “Chỉnh theo ý bạn”. Thanh chọn bốn bước trải toàn chiều ngang dưới nội dung, có hover/focus, aria-current và tiến độ theo cuộn. Điện thoại hoặc chế độ giảm chuyển động dùng bốn thẻ vuốt ngang để không giữ một khối sticky quá dài.

## Kiểm tra của lượt này

| Kiểm tra | Kết quả |
| --- | --- |
| Frontend lint và build | Đạt |
| Vitest frontend | 24/24, gồm 4 ca mới về món thiết yếu và phép tính |
| UI storefront desktop/mobile | 26/26, cập nhật ca Kit và story theo yêu cầu mới |
| Trình duyệt thực tế | 320, 390, 768, 1366, 1918 px, không lỗi trang/tài nguyên/tràn ngang |
| Chuyển động thường | Gõ chữ, hiện đủ 4 món, phát lại đặt lại trạng thái, chuyển bước story và hover đạt |
| Phạm vi QA/backend | Không sửa tệp nghiệm thu cũ hoặc backend trong lượt này |

Backend và các bộ ưu đãi/hồi quy đã chạy ở commit 6fd42fb, không tính là được chạy lại tại lượt frontend này. Kết quả trên là localhost riêng, không gán thành QA hoặc kiểm chứng DB/production. Đã đọc ảnh desktop 1918 và mobile 390 để đối chiếu bố cục. Kiểm tra hover được ghi trong browser-checks.json.

## Ảnh và mã nguồn

- [Kit desktop](evidence/home-demo-refinement-20261216/kit-1918.png), [Kit 1366](evidence/home-demo-refinement-20261216/kit-1366.png), [Kit mobile](evidence/home-demo-refinement-20261216/kit-390.png).
- [Story desktop](evidence/home-demo-refinement-20261216/story-1918.png), [Story 1366](evidence/home-demo-refinement-20261216/story-1366.png), [Story mobile](evidence/home-demo-refinement-20261216/story-390.png).
- [Browser checks](evidence/home-demo-refinement-20261216/browser-checks.json), [UI results](evidence/home-demo-refinement-20261216/storefront-ui-results.json), [hashes và phạm vi](evidence/home-demo-refinement-20261216/verification.json).

Nguồn ảnh thiết kế: hai ảnh PM gửi trong phiên này và tài nguyên ảnh sẵn trong repo. Minh chứng do Codex chụp localhost bằng Playwright, có banner dữ liệu mẫu. Ảnh chụp phần tử cao có thể chứa header/banner sticky tại vị trí cuộn, không phải phần tử lặp trên trang.

Mã: [KitPreview](../../apps/web/src/components/home/KitPreview.tsx), [dữ liệu minh họa](../../apps/web/src/components/home/kit-demo-data.ts), [HomeStory](../../apps/web/src/components/home/HomeStory.tsx), [CSS khối trang chủ](../../apps/web/src/components/home/home-sections.css), [CSS Kit](../../apps/web/src/components/home/kit-preview.css).

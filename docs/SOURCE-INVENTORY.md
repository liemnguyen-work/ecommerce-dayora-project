---
tags: [assets]
---

# SOURCE-INVENTORY — Nguồn tài nguyên DAYORA

- **Người lập kiểm kê:** PD Đạt
- **Mã bước:** PRJ-P5-PD-1.3
- **Phạm vi:** Ảnh, biểu trưng và video trong `apps/web/public/`.
- **Đối chiếu tại commit `0f0cf17`:** 53 ảnh/icon, 6 video và 360 khung WebP. Hai bộ khung được kê theo thư mục, tổng cộng 61 dòng.
- **Cách ghi ngày:** Cột Ngày ghi ngày thêm tài nguyên khi xác minh được. Ngày mở trang điều khoản ghi trong cột Quyền sử dụng.

Cột **Người thêm** và **Ngày** dựa theo lịch sử Git của repo nhóm, tính theo giờ Việt Nam.

## Hình ảnh, biểu trưng và video

| File / thư mục | Loại | Nguồn | Công cụ | Quyền sử dụng | Người thêm | Ngày |
|---|---|---|---|---|---|---|
| `apps/web/public/brand/apple-touch-icon.png` | Icon Apple Touch | Biểu tượng chữ D từ bộ nhận diện DAYORA | ChatGPT (logo gốc) | Đạt và Thành đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/brand/favicon-64.png` | Favicon đang dùng | Cắt từ logo DAYORA theo Đạt | ChatGPT (logo gốc) | Đạt và Thành đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/brand/logo-badge-128.png` | Logo 128 px | Nhóm tự tạo, xem [hồ sơ logo](https://docs.google.com/document/d/1FQXAtMOLbeldr3GWxftq08hlt4W6koxkqLbuw8S678E/edit) | ChatGPT | Đạt và Thành đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/brand/logo-badge-480.png` | Logo 480 px | Nhóm tự tạo, xem [hồ sơ logo](https://docs.google.com/document/d/1FQXAtMOLbeldr3GWxftq08hlt4W6koxkqLbuw8S678E/edit) | ChatGPT | Đạt và Thành đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/brand/meta-app-icon-1024-transparent.png` | Icon ứng dụng Meta | Biến thể của logo DAYORA theo [nhật ký Liêm](ai-logs/liem.md), commit `dd81a85` | OpenAI ImageGen | [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content. Chờ xác nhận quyền sử dụng logo đầu vào. | Liêm | 01/12/2026 |
| `apps/web/public/favicon.svg` | SVG mẫu Vite React TS | [Tệp mẫu Vite](https://github.com/vitejs/vite/blob/main/packages/create-vite/template-react-ts/public/favicon.svg) | Không áp dụng | [MIT](https://github.com/vitejs/vite/blob/main/LICENSE) | Kiệt | 07/11/2026 |
| `apps/web/public/hero-last-frame.webp` | Ảnh hero và poster intro | Bộ bàn giao `3c33af3`. Nguồn Gemini theo thông tin bàn giao | Gemini Apps | Đạt xác nhận nhóm được dùng trong DAYORA. [Điều khoản Google](https://policies.google.com/terms?hl=vi) và [Chính sách sử dụng AI của Google](https://policies.google.com/terms/generative-ai/use-policy?hl=vi). File gốc còn watermark Gemini. Giao diện che dấu sao bằng một lớp phủ lấy nền cỏ lân cận | Kiệt | 07/11/2026 |
| `apps/web/public/home/basket.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/bottle.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/family.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/fruit.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/story-1.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/story-2.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/story-3.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/story-4.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/tree.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/trip-beach.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/trip-date.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/home/trip-picnic.jpg` | Ảnh trang chủ | Bộ bàn giao `3c33af3`. Tệp không có metadata nguồn theo thông tin bàn giao | AI (chưa rõ tên công cụ) | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-BL-001.jpg` | Ảnh SKU DAY-BL-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-BL-002.jpg` | Ảnh SKU DAY-BL-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-BL-003.jpg` | Ảnh SKU DAY-BL-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-BL-004.jpg` | Ảnh SKU DAY-BL-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-BL-005.jpg` | Ảnh SKU DAY-BL-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-GN-001.jpg` | Ảnh SKU DAY-GN-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-GN-002.jpg` | Ảnh SKU DAY-GN-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-GN-003.jpg` | Ảnh SKU DAY-GN-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-GN-004.jpg` | Ảnh SKU DAY-GN-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-GN-005.jpg` | Ảnh SKU DAY-GN-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-HD-001.jpg` | Ảnh SKU DAY-HD-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-HD-002.jpg` | Ảnh SKU DAY-HD-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-HD-003.jpg` | Ảnh SKU DAY-HD-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-HD-004.jpg` | Ảnh SKU DAY-HD-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-HD-005.jpg` | Ảnh SKU DAY-HD-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-PK-001.jpg` | Ảnh SKU DAY-PK-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-PK-002.jpg` | Ảnh SKU DAY-PK-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-PK-003.jpg` | Ảnh SKU DAY-PK-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-PK-004.jpg` | Ảnh SKU DAY-PK-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-PK-005.jpg` | Ảnh SKU DAY-PK-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-TM-001.jpg` | Ảnh SKU DAY-TM-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-TM-002.jpg` | Ảnh SKU DAY-TM-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-TM-003.jpg` | Ảnh SKU DAY-TM-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-TM-004.jpg` | Ảnh SKU DAY-TM-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-TM-005.jpg` | Ảnh SKU DAY-TM-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-VS-001.jpg` | Ảnh SKU DAY-VS-001 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-VS-002.jpg` | Ảnh SKU DAY-VS-002 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-VS-003.jpg` | Ảnh SKU DAY-VS-003 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-VS-004.jpg` | Ảnh SKU DAY-VS-004 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/products/DAY-VS-005.jpg` | Ảnh SKU DAY-VS-005 | Nhóm tự tạo, xem mục xác nhận người tạo | ChatGPT (OpenAI) | Người tạo đồng ý cho nhóm dùng trong DAYORA. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content | Kiệt | 07/11/2026 |
| `apps/web/public/dayora-picnic-intro.mp4` | Video intro gốc | Nhật ký sản xuất ghi dùng bản Flow. Theo thông tin bàn giao, C2PA ghi Google và `trainedAlgorithmicMedia` | Google Flow theo nhật ký sản xuất | Đạt xác nhận nhóm được dùng trong DAYORA. [Điều khoản Google](https://policies.google.com/terms?hl=vi) | Kiệt | 07/11/2026 |
| `apps/web/public/dayora-picnic-intro-optimized.mp4` | Video intro bản nén | Nén từ `dayora-picnic-intro.mp4` theo thông tin bàn giao | Google Flow (video nguồn) | Đạt xác nhận nhóm được dùng trong DAYORA. [Điều khoản Google](https://policies.google.com/terms?hl=vi) | Kiệt | 07/11/2026 |
| `apps/web/public/story/brand-story.mp4` | Video story desktop | Video nguồn của chuỗi khung desktop | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/brand-story-mobile.mp4` | Video story mobile | Video nguồn của chuỗi khung mobile | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/hero-idle.mp4` | Video lặp desktop | Video lặp sau intro theo manifest | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/hero-idle-mobile.mp4` | Video lặp mobile | Video lặp sau intro theo manifest | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/poster.webp` | Poster desktop | Poster đi cùng `story/brand-story.mp4` theo manifest | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/poster-mobile.webp` | Poster mobile | Poster đi cùng `story/brand-story-mobile.mp4` theo manifest | AI (chưa rõ tên công cụ), xử lý qua FFmpeg (`Lavf61.7.100`) theo thông tin bàn giao | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/desktop/` | 180 khung WebP desktop | `f-000.webp` đến `f-179.webp`, cắt từ `story/brand-story.mp4` (1600×900) theo thông tin bàn giao. Xem [manifest](../apps/web/public/story/manifest.json). | Theo video nguồn | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/story/mobile/` | 180 khung WebP mobile | `f-000.webp` đến `f-179.webp`, cắt từ `story/brand-story-mobile.mp4` (750×1333) theo thông tin bàn giao. Xem [manifest](../apps/web/public/story/manifest.json). | Theo video nguồn | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/t6-flow-3-5.webp` | Ảnh WebP rời | Bộ bàn giao `3c33af3`. Chưa có tên tệp gốc | Chưa xác định | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |
| `apps/web/public/t6-flow-8-2.webp` | Ảnh WebP rời | Bộ bàn giao `3c33af3`. Chưa có tên tệp gốc | Chưa xác định | Đạt xác nhận nhóm được dùng trong DAYORA. Chờ tên công cụ và điều khoản tương ứng | Kiệt | 07/11/2026 |

## Phông chữ

| File / thư mục | Loại | Nguồn (link hoặc "nhóm tự tạo") | Công cụ (nếu AI tạo) | Quyền sử dụng | Người thêm | Ngày |
|---|---|---|---|---|---|---|
| `@fontsource/be-vietnam-pro` trong `apps/web/src/main.tsx` | Be Vietnam Pro 400, 600 và 800 | [Fontsource](https://fontsource.org/fonts/be-vietnam-pro/about) | Không áp dụng | [SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/bevietnampro/OFL.txt) | Đạt | 08/11/2026 |

## Nguồn và quyền sử dụng

- **Ảnh SKU.** Theo xác nhận của Đạt, cả 30 ảnh được tạo bằng ChatGPT từ khuya 26/10 đến rạng sáng 27/10/2026. Điều khoản OpenAI, mục Content, được đối chiếu ngày 05/12/2026. Giữa người dùng và OpenAI, người dùng sở hữu đầu ra trong phạm vi pháp luật cho phép. [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/), mục Content
- **Gemini và Google Flow.** Điều khoản Google và chính sách sử dụng AI của Google được đối chiếu ngày 06/12/2026. Thông tin bàn giao xác nhận nguồn Gemini của ảnh hero và metadata C2PA của video intro. Nhật ký sản xuất ghi nhận bản Flow được đưa vào `dayora-picnic-intro.mp4`. [Điều khoản Google](https://policies.google.com/terms?hl=vi) · [Chính sách sử dụng AI của Google](https://policies.google.com/terms/generative-ai/use-policy?hl=vi)
- **Story desktop và mobile.** [Manifest](../apps/web/public/story/manifest.json) khai báo 12 giây, 15 fps, 180 khung mỗi bộ và ghép video, poster, video lặp theo kích thước. Hai chuỗi WebP được cắt từ hai tệp `brand-story` tương ứng theo thông tin bàn giao. Bốn video và hai poster đã qua FFmpeg. Các tệp này cùng 12 ảnh `home/` cần tên dịch vụ tạo cụ thể để dẫn đúng điều khoản. Hai ảnh WebP `t6-flow-*` cần tên tệp nguồn.
- **Ngày xác nhận.** Ngày trong bảng dưới là ngày ghi nhận khi biết được. Ngày đồng ý ban đầu của người tạo ảnh SKU cần đối chiếu theo tin nhắn.

## Xác nhận người tạo

| Người | Nhóm tài nguyên | Nội dung xác nhận | Ngày ghi nhận |
|---|---|---|---|
| Đạt và Thành | Logo DAYORA và favicon cắt từ logo | Cả hai cùng tạo logo bằng ChatGPT và đã xác nhận đồng ý cho nhóm dùng trong DAYORA theo Đạt | 06/12/2026 |
| Ngọc | Phần ảnh SKU do Ngọc tạo | Đã tạo phần ảnh của mình và đồng ý cho nhóm dùng trong DAYORA, theo Đạt | Chờ đối chiếu ngày trên tin nhắn |
| Hoàn | Phần ảnh SKU do Hoàn tạo | Đã tạo phần ảnh của mình và đồng ý cho nhóm dùng trong DAYORA, theo Đạt | Chờ đối chiếu ngày trên tin nhắn |
| Phúc | Phần ảnh SKU do Phúc tạo | Đã tạo phần ảnh của mình và đồng ý cho nhóm dùng trong DAYORA, theo Đạt | Chờ đối chiếu ngày trên tin nhắn |
| Liêm | Icon Meta | [Nhật ký Liêm](ai-logs/liem.md) ghi đã tạo biến thể từ logo với ImageGen và dùng cho ứng dụng DAYORA | 01/12/2026 theo commit `dd81a85` |
| Đạt | Ảnh `home/`, video, poster và WebP | Xác nhận các tệp được dùng trong DAYORA. Thông tin bàn giao về video gốc và cách xử lý đã ghi vào từng dòng | 06/12/2026 |

## Đối chiếu số lượng và watermark

- 61 dòng gồm 53 ảnh hoặc icon, 6 video và hai thư mục chứa tổng cộng 360 khung WebP. `apps/web/public/` có 423 tệp, trong đó 4 tệp là trang HTML, CSS hoặc manifest.
- Đã rà ảnh thu nhỏ của 52 ảnh raster và 14 khung WebP mẫu. Cần rà toàn bộ video và các khung ngoài mẫu trước khi đánh dấu đã kiểm tra toàn bộ.
- File gốc `hero-last-frame.webp` còn watermark Gemini, giữ nguyên. Component trong [HomePage.tsx](../apps/web/src/pages/HomePage.tsx) dùng một lớp phủ lấy nền cỏ lân cận để che dấu sao khi ảnh làm nền hero hoặc làm poster intro.

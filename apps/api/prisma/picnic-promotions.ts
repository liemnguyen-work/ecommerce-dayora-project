/**
 * Dữ liệu chương trình ưu đãi và mã voucher để tác vụ vận hành đối chiếu trước khi áp dụng.
 */

// Nội dung chương trình để PM xem trước. Điều kiện mã giảm giá do Voucher quản lý.
export const additionalPicnicPromotions = [
  {
    id: 'b96eeb81-0465-4862-948c-2e7c7aa50a01',
    title: 'Giữ mát cho ngày đi chơi',
    subtitle: 'Chọn túi giữ nhiệt, mang theo món ngon cùng mã PICNIC50K.',
    description: 'Từ buổi picnic trong công viên đến chuyến đi biển trong ngày, một chiếc túi giữ nhiệt giúp bạn sắp xếp đồ ăn và thức uống gọn gàng hơn.\n\nKhám phá nhóm túi giữ nhiệt của DAYORA và kết hợp những món cần thiết để chuẩn bị cho cả nhóm. Mức giảm và giá trị đơn tối thiểu của mã PICNIC50K được hiển thị ở phần thông tin mã.',
    terms: 'Nhóm túi giữ nhiệt là gợi ý mua sắm của chương trình. Mã PICNIC50K áp dụng theo giá trị đơn hàng và điều kiện voucher, không phải ưu đãi riêng cho từng túi.\nMỗi đơn sử dụng một mã. Tổng ưu đãi và phí giao được kiểm tra khi đặt hàng.\nGiá giảm hiển thị trên sản phẩm là hình thức riêng với mã giảm giá.',
    imageUrl: '/home/trip-beach.jpg', linkUrl: '/san-pham?category=GN', voucherCode: 'PICNIC50K', sortOrder: 1,
  },
  {
    id: 'b96eeb81-0465-4862-948c-2e7c7aa50a02',
    title: 'Uống mát, mang gọn',
    subtitle: 'Bình nước và ly cho mỗi chuyến đi, thêm ưu đãi với DAYORA10.',
    description: 'Mang theo bình nước cá nhân và chiếc ly yêu thích để cuộc vui luôn trọn vẹn. DAYORA gợi ý nhóm bình nước và ly với nhiều dung tích, phù hợp cho chuyến đi một mình hoặc cùng bạn bè.\n\nChọn món phù hợp, xem giá đang bán trên từng sản phẩm và tham khảo mã DAYORA10 nếu đơn hàng đáp ứng điều kiện.',
    terms: 'Bình nước và ly là nhóm sản phẩm gợi ý. Mã DAYORA10 được tính theo giá trị đơn hàng và điều kiện voucher hiện hành.\nĐây là cùng mã DAYORA10 của chương trình Ưu đãi mùa picnic. Hạn mức mỗi tài khoản được dùng chung, không phát sinh thêm lượt theo chương trình.\nMỗi đơn sử dụng một mã. Điều kiện cuối cùng và phí giao được kiểm tra khi đặt hàng.',
    imageUrl: '/home/bottle.jpg', linkUrl: '/san-pham?category=BL', voucherCode: 'DAYORA10', sortOrder: 2,
  },
] as const;

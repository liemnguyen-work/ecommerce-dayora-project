/**
 * Kế hoạch giá gốc và giá giảm theo mã SKU, chưa tự áp dụng vào dữ liệu đang chạy.
 */

// Dữ liệu giá giảm đề xuất để duyệt. Giữ giá gốc, không nâng giá để tạo mức giảm giả.
export const picnicSalePrices = [
  { code: 'DAY-TM-001', price: 149000, salePrice: 129000 },
  { code: 'DAY-TM-002', price: 229000, salePrice: 199000 },
  { code: 'DAY-TM-005', price: 229000, salePrice: 199000 },
  { code: 'DAY-BL-001', price: 159000, salePrice: 139000 },
  { code: 'DAY-BL-002', price: 79000, salePrice: 69000 },
  { code: 'DAY-BL-005', price: 79000, salePrice: 69000 },
  { code: 'DAY-HD-001', price: 89000, salePrice: 79000 },
  { code: 'DAY-GN-001', price: 249000, salePrice: 219000 },
] as const;

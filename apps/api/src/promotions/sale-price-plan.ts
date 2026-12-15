// Operational helper only. Does not participate in catalog/checkout pricing.
export type SaleProposal = { code: string; price: number; salePrice: number };
export type ExistingSaleSku = { code: string; price: number; salePrice: number | null; status: string; product: { status: string } };
export function planSalePrices(proposals: readonly SaleProposal[], rows: readonly ExistingSaleSku[]) {
  const seen = new Set<string>();
  return proposals.map(item => {
    if (seen.has(item.code) || !item.code || !Number.isSafeInteger(item.price) || !Number.isSafeInteger(item.salePrice) || item.salePrice < 1 || item.salePrice >= item.price) throw new Error('Giá giảm đề xuất không hợp lệ: ' + item.code);
    seen.add(item.code);
    const row = rows.find(row => row.code === item.code);
    const reason = !row ? 'Không tìm thấy SKU' : row.status !== 'ACTIVE' || row.product.status !== 'ACTIVE' ? 'SKU/sản phẩm không bán' : row.price !== item.price ? 'Giá gốc đã khác, cần duyệt lại' : row.salePrice !== null ? 'Giữ giá giảm do quản trị đã đặt' : null;
    return { code: item.code, currentPrice: row?.price ?? null, currentSalePrice: row?.salePrice ?? null, proposedSalePrice: item.salePrice, action: reason ? 'SKIP' as const : 'UPDATE' as const, reason };
  });
}

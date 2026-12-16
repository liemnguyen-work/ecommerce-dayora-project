/**
 * Chọn danh sách sản phẩm nổi bật theo giới hạn và thứ tự ưu tiên đã cấu hình.
 */
/**
 * Chọn sản phẩm nổi bật từ dữ liệu danh mục.
 */

export function selectFeaturedProducts<T extends { isFeatured: boolean }>(items: T[]): T[] {
  const featured = items.filter((item) => item.isFeatured);
  return (featured.length ? featured : items).slice(0, 8);
}

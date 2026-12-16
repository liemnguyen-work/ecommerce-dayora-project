/**
 * Danh sách gợi ý bổ sung cho giỏ và thao tác thêm nhanh.
 */

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import type { Product } from '../../lib/catalog';
import ProductCard from '../catalog/ProductCard';
import './cart-recommendations.css';

/**
 * Trình bày sản phẩm gợi ý, giá và trạng thái đang thêm để tránh nhấn lặp.
 */
export default function CartRecommendations({ productIds, disabled, onAdd }: {
  productIds: string[]; disabled: boolean; onAdd: (product: Product) => Promise<void>;
}) {
  const key = [...new Set(productIds)].sort().join(',');
  const [result, setResult] = useState<{ key: string; items: Product[]; error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ items: Product[] }>('/cart/recommendations').then(({ items }) => {
      if (active) setResult({ key, items, error: '' });
    }).catch(() => { if (active) setResult({ key, items: [], error: 'Chưa tải được gợi ý. Bạn vẫn có thể thanh toán bình thường.' }); });
    return () => { active = false; };
  }, [key, attempt]);
  const current = result?.key === key ? result : null;
  const excluded = new Set(productIds);
  const items = current?.items.filter(product => !excluded.has(product.id)).slice(0, 4) ?? [];
  return <section className="cart-recommendations" aria-labelledby="cart-recommendations-title">
    <h2 id="cart-recommendations-title">Có thể bạn cần thêm</h2>
    <p>Ưu tiên nhóm hàng và tình huống sử dụng trong giỏ. Mỗi món được thêm riêng khi bạn chọn.</p>
    {!current && <p role="status">Đang tìm sản phẩm phù hợp…</p>}
    {current?.error && <p role="status">{current.error} <button type="button" onClick={() => { setResult(null); setAttempt(value => value + 1); }}>Thử lại gợi ý</button></p>}
    {current && !current.error && !items.length && <p>Chưa có sản phẩm bổ sung phù hợp.</p>}
    <div className="cart-recommendations__grid">{items.map(product => <ProductCard key={product.id} product={product} quickAdd disabled={disabled} onQuickAdd={onAdd} />)}</div>
  </section>;
}

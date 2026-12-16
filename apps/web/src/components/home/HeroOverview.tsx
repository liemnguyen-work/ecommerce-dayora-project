/**
 * Các chỉ số và bộ đồ minh họa trong phần mở đầu trang chủ.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import type { Category } from '../../lib/catalog';

/**
 * Trình bày các chỉ số giới thiệu danh mục và quy mô bộ đồ.
 */
export function HeroNumbers() {
  const [counts, setCounts] = useState<{ products?: number; categories?: number }>({});
  useEffect(() => {
    let active = true;
    void Promise.allSettled([api<{ total: number }>('/products?limit=1'), api<Category[]>('/categories')]).then(([products, categories]) => {
      if (!active) return;
      setCounts({ products: products.status === 'fulfilled' && Number.isInteger(products.value.total) && products.value.total >= 0 ? products.value.total : undefined,
        categories: categories.status === 'fulfilled' ? categories.value.length : undefined });
    });
    return () => { active = false; };
  }, []);
  return <dl className="home-hero-numbers" aria-label="Khám phá DAYORA">
    <div><dt>Mẫu đồ dùng</dt><dd>{counts.products ?? '—'}</dd><span aria-hidden="true">mẫu đồ dùng</span></div>
    <div><dt>Nhóm đồ</dt><dd>{counts.categories ?? '—'}</dd><span aria-hidden="true">nhóm đồ</span></div>
    <div><dt>Người mỗi bộ</dt><dd>1–8</dd><span aria-hidden="true">người mỗi bộ</span></div>
  </dl>;
}

/**
 * Minh họa các công dụng trong một bộ picnic để người dùng hiểu cách chuẩn bị đồ.
 */
export function HeroKitExample() {
  return <aside className="home-hero-kit" aria-label="Ví dụ chuẩn bị bộ picnic cho bốn người">
    <p>Bộ picnic cho 4 người</p>
    <dl><div><dt>Thảm picnic</dt><dd>đủ chỗ 4 người</dd></div><div><dt>Bình nước</dt><dd>4 bình</dd></div><div><dt>Hộp đựng đồ ăn</dt><dd>4 hộp</dd></div></dl>
    <Link to="/tao-bo?scenario=PICNIC&people=4">Tùy chỉnh bộ của bạn <span aria-hidden="true">→</span></Link>
  </aside>;
}

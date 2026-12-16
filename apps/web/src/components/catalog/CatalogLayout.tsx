/**
 * Bố cục chung cho vùng bộ lọc và danh sách sản phẩm.
 */

import type { ReactNode } from 'react';

type CatalogLayoutProps = { title: string; children: ReactNode };

/**
 * Ghép bộ lọc và nội dung danh mục theo kích thước màn hình.
 */
export default function CatalogLayout({ title, children }: CatalogLayoutProps) {
  return (
    <main aria-label={title} className="min-h-screen min-w-0 bg-paper p-8 text-ink [overflow-wrap:anywhere]">
      {children}
    </main>
  );
}

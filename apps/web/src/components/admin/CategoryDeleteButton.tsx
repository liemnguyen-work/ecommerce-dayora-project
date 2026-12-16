/**
 * Thao tác xóa nhóm hàng có bước xác nhận và hiển thị lỗi nghiệp vụ.
 */

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api';
import './catalog-editor.css';

/**
 * Quản lý hộp xác nhận xóa nhóm và trạng thái đang gửi yêu cầu.
 */
export default function CategoryDeleteButton({ category, disabled, onDeleted }: {
  category: { id: string; name: string }; disabled: boolean; onDeleted: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const locked = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  /**
   * Gửi yêu cầu xóa nhóm, báo lỗi nếu còn sản phẩm và cập nhật danh sách khi thành công.
   */
  async function remove() {
    if (locked.current) return;
    locked.current = true; setSaving(true); setError('');
    try {
      await api(`/admin/categories/${encodeURIComponent(category.id)}`, { method: 'DELETE' });
      dialog.current?.close();
      await onDeleted();
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Không xóa được nhóm hàng.'); }
    finally { locked.current = false; setSaving(false); }
  }
  return <>
    <button ref={trigger} className="admin-button" type="button" disabled={disabled || saving} onClick={() => { setError(''); dialog.current?.showModal(); }}>Xóa<span className="sr-only"> nhóm {category.name}</span></button>
    {createPortal(<dialog className="category-delete-dialog" ref={dialog} aria-labelledby={`delete-category-${category.id}`} onCancel={event => { if (locked.current) event.preventDefault(); }} onClose={() => trigger.current?.focus()}>
      <h2 id={`delete-category-${category.id}`}>Xóa nhóm “{category.name}”?</h2>
      <p>Chỉ xóa nhóm không có sản phẩm, kể cả sản phẩm đã ẩn. Không xóa sản phẩm hoặc lịch sử đơn hàng.</p>
      {error && <p role="alert">{error}</p>}
      <div className="product-editor__actions"><button type="button" autoFocus disabled={saving} onClick={() => dialog.current?.close()}>Giữ lại</button><button type="button" disabled={saving} onClick={() => void remove()}>{saving ? 'Đang xóa…' : 'Xác nhận xóa nhóm'}</button></div>
    </dialog>, document.body)}
  </>;
}

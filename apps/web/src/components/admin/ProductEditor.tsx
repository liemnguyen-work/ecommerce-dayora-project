/**
 * Biểu mẫu tạo hoặc sửa thông tin sản phẩm tại trang quản trị.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import './catalog-editor.css';

export interface EditableProduct {
  id: string; name: string; slug: string; categoryId: string;
  description: string | null; guide: string | null; material: string | null;
  scenarios: string[]; status: 'ACTIVE' | 'INACTIVE'; isFeatured: boolean;
}

/**
 * Nạp dữ liệu ban đầu và quản lý trạng thái biểu mẫu sản phẩm.
 */
export default function ProductEditor({ product, onSaved, onCancel }: {
  product?: EditableProduct; onSaved: (product: EditableProduct) => Promise<void>; onCancel?: () => void;
}) {
  const [categories, setCategories] = useState<{ id: string; name: string }[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '');
  useEffect(() => {
    let active = true;
    api<{ id: string; name: string }[]>('/admin/categories').then(data => {
      if (active) { setCategories(data); setLoadError(''); }
    }).catch((err: unknown) => { if (active) setLoadError(err instanceof Error ? err.message : 'Không tải được nhóm hàng.'); });
    return () => { active = false; };
  }, [attempt]);

  /**
   * Kiểm tra trường nhập, chọn POST khi tạo mới hoặc PATCH khi sửa và xử lý phản hồi API.
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    /**
     * Đọc và chuẩn hóa giá trị trường văn bản trước khi gửi lên máy chủ.
     */
    const text = (name: string) => String(values.get(name) ?? '').trim();
    const body = { name: text('name'), slug: text('slug'), categoryId: text('categoryId'),
      description: text('description') || null, guide: text('guide') || null, material: text('material') || null,
      scenarios: values.getAll('scenarios'), isFeatured: values.has('isFeatured'), status: text('status') };
    setError(''); setMessage('');
    if (!body.name || !body.categoryId || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug)) {
      setError('Nhập tên, chọn nhóm hàng và slug chữ thường, số, dấu gạch nối.'); return;
    }
    locked.current = true; setSaving(true);
    try {
      const saved = await api<EditableProduct>(product ? `/admin/products/${encodeURIComponent(product.id)}` : '/admin/products', {
        method: product ? 'PATCH' : 'POST', body: JSON.stringify(body),
      });
      if (!product) { form.reset(); setCategoryId(''); }
      setMessage(product ? 'Đã cập nhật thông tin sản phẩm.' : 'Đã tạo sản phẩm. Chưa có SKU; chọn sản phẩm này trong phần Tạo SKU bên dưới.');
      await onSaved(saved);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Không lưu được sản phẩm. Dữ liệu nhập được giữ lại.'); }
    finally { locked.current = false; setSaving(false); }
  }

  return <section className="product-editor" aria-label={product ? `Sửa ${product.name}` : 'Tạo sản phẩm'}>
    <h2>{product ? `Sửa thông tin: ${product.name}` : 'Tạo sản phẩm'}</h2>
    <p>Thông tin chung của sản phẩm. Giá và tồn kho được quản lý riêng theo SKU.</p>
    <button type="button" disabled={saving} onClick={() => setAttempt(value => value + 1)}>Cập nhật danh sách nhóm hàng</button>
    {!categories && !loadError && <p role="status">Đang tải nhóm hàng…</p>}
    {loadError && <p role="alert">{loadError} <button type="button" onClick={() => setAttempt(value => value + 1)}>Tải lại nhóm hàng</button></p>}
    <form onSubmit={event => void submit(event)}>
      <fieldset disabled={saving}>
        <div className="product-editor__fields">
          <label>Tên sản phẩm<input name="name" required defaultValue={product?.name ?? ''} /></label>
          <label>Slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={product?.slug ?? ''} placeholder="tham-picnic" /></label>
          <label>Nhóm hàng<select aria-label="Nhóm hàng" name="categoryId" required value={categoryId} onChange={event => setCategoryId(event.target.value)}>
            <option value="" disabled>Chọn nhóm hàng</option>
            {categories?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select></label>
          <label>Chất liệu<input name="material" defaultValue={product?.material ?? ''} /></label>
          <label>Mô tả<textarea name="description" rows={3} defaultValue={product?.description ?? ''} /></label>
          <label>Hướng dẫn sử dụng<textarea name="guide" rows={3} defaultValue={product?.guide ?? ''} /></label>
          <label>Trạng thái<select name="status" defaultValue={product?.status ?? 'ACTIVE'}><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Đã ẩn</option></select></label>
          <label className="product-editor__check"><input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured ?? false} /> Sản phẩm nổi bật</label>
        </div>
        <fieldset className="product-editor__scenarios"><legend>Tình huống sử dụng</legend>{['PICNIC', 'DATE', 'BEACH'].map(value =>
          <label key={value}><input type="checkbox" name="scenarios" value={value} defaultChecked={product?.scenarios.includes(value) ?? false} /> {value}</label>)}</fieldset>
        <div className="product-editor__actions"><button type="submit" disabled={!categories?.length || Boolean(loadError)}>{saving ? 'Đang lưu…' : product ? 'Lưu thông tin sản phẩm' : 'Tạo sản phẩm'}</button>
          {onCancel && <button type="button" onClick={onCancel}>Đóng biểu mẫu</button>}</div>
      </fieldset>
    </form>
    {categories?.length === 0 && <p role="status">Tạo nhóm hàng trước khi tạo sản phẩm.</p>}
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
  </section>;
}

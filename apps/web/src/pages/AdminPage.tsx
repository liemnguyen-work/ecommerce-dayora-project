import { AiHistoryPanel } from '../components/CustomerActivity';
/**
 * Các vùng quản trị danh mục, tài khoản, ưu đãi, đơn hàng, quy tắc và đánh giá.
 */

import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';
import { api } from '../lib/api.ts';
import '../catalog.css';
import ProductEditor, { type EditableProduct } from '../components/admin/ProductEditor';
import CategoryDeleteButton from '../components/admin/CategoryDeleteButton';

type Section = 'tong-quan' | 'don-hang' | 'san-pham' | 'voucher' | 'khuyen-mai' | 'quy-tac' | 'tai-khoan' | 'danh-gia' | 'lich-su-ai';

const sections: [Section, string][] = [
  ['tong-quan', 'Tổng quan'],
  ['don-hang', 'Đơn hàng'],
  ['san-pham', 'Sản phẩm'],
  ['voucher', 'Voucher'],
  ['khuyen-mai', 'Khuyến mãi'],
  ['quy-tac', 'Quy tắc Kit'],
  ['tai-khoan', 'Tài khoản'],
  ['danh-gia', 'Đánh giá'],
  ['lich-su-ai', 'Lịch sử AI'],
];

/**
 * Chuẩn hóa lỗi API thành thông báo cho vùng quản trị đang thao tác.
 */
const errText = (error: unknown): string =>
  error instanceof Error ? error.message : 'Có lỗi xảy ra.';

/**
 * Quản lý tải dữ liệu quản trị, làm mới và loại bỏ phản hồi đã lỗi thời.
 */
function useLoad<T>(path: string) {
  const [result, setResult] = useState<{
    path: string;
    data: T | null;
    error: string;
    loading: boolean;
  }>({ path, data: null, error: '', loading: true });
  const version = useRef(0);

  /**
   * Tải dữ liệu theo địa chỉ API và chỉ nhận kết quả của lượt hiện tại.
   */
  const load = useCallback(() => {
    const current = ++version.current;
    return api<T>(path)
      .then(data => {
        if (version.current === current) {
          setResult({ path, data, error: '', loading: false });
        }
      })
      .catch((error: unknown) => {
        if (version.current === current) {
          setResult({ path, data: null, error: errText(error), loading: false });
        }
      });
  }, [path]);

  /**
   * Yêu cầu tải lại sau khi dữ liệu quản trị thay đổi.
   */
  const reload = useCallback(() => {
    setResult({ path, data: null, error: '', loading: true });
    return load();
  }, [path, load]);

  useEffect(() => {
    void load();
    // Vô hiệu hóa phản hồi đang chờ khi đổi đường dẫn hoặc rời mục.
    const invalidate = () => { version.current++; };
    return invalidate;
  }, [load]);

  // Không hiển thị dữ liệu API cũ trong lúc hiệu ứng của đường dẫn mới chưa chạy.
  const state = result.path === path
    ? result
    : { data: null, error: '', loading: true };
  return { data: state.data, error: state.error, loading: state.loading, reload };
}

type AdminProduct = EditableProduct & {
  id: string;
  slug: string;
  name: string;
  status: string;
  skus: {
    id: string;
    code: string;
    color: string | null;
    useType: string;
    capacityPeople: number | null;
    price: number;
    salePrice: number | null;
    stock: number;
    reserved: number;
    status: string;
  }[];
};

const skuUseTypeLabels: Record<string, string> = {
  seating: 'Thảm / chỗ ngồi', drink_personal: 'Bình nước', food_container: 'Hộp đựng thức ăn',
  drink_cup: 'Ly uống nước', utensils: 'Dụng cụ ăn uống', tissue: 'Khăn giấy',
  trash_bag: 'Túi thu gom rác', bag: 'Túi đựng đồ', carry: 'Mang đồ',
  cleaning: 'Vệ sinh', cooler: 'Giữ lạnh', mat_accessory: 'Phụ kiện thảm', used_items: 'Đựng đồ đã dùng',
};

type AdminCategory = { id: string; name: string; code: string; sortOrder: number };

/**
 * Chuẩn hóa tên nhóm thành mã đường dẫn đề xuất cho biểu mẫu.
 */
function categorySlug(name: string): string {
  return name.trim().toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Quản lý danh sách nhóm và các thao tác tạo, sửa, xóa có kiểm tra.
 */
function Categories() {
  const { data, loading, error, reload } = useLoad<AdminCategory[]>('/admin/categories');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugError, setSlugError] = useState('');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);

  /**
   * Gửi biểu mẫu tạo hoặc sửa nhóm rồi làm mới danh sách.
   */
  async function submit(event: FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    if (locked.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const categoryName = String(values.get('name') ?? '').trim();
    const rawOrder = String(values.get('sortOrder') ?? '').trim();
    const sortOrder = Number(rawOrder);
    const code = String(values.get('code') ?? '').trim();
    setSlugError(''); setActionError(''); setMessage('');
    if (!categoryName || !rawOrder || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 2147483647 || (!id && !code)) {
      setActionError('Nhập tên, slug và thứ tự hợp lệ (số nguyên không âm).');
      return;
    }
    locked.current = true; setSaving(true);
    try {
      await api(id ? `/admin/categories/${encodeURIComponent(id)}` : '/admin/categories', {
        method: id ? 'PATCH' : 'POST', body: JSON.stringify({ name: categoryName, sortOrder, ...(!id ? { code } : {}) }),
      });
      if (!id) { form.reset(); setName(''); setSlug(''); }
      setMessage(id ? 'Đã cập nhật nhóm hàng.' : 'Đã tạo nhóm hàng.');
      await reload();
    } catch (err: unknown) {
      if (!id && (err as { status?: number })?.status === 409) setSlugError('Slug này đã tồn tại. Vui lòng chọn slug khác.');
      else setActionError(errText(err));
    } finally { locked.current = false; setSaving(false); }
  }

  return <section className="space-y-4 rounded-2xl border border-ink/15 bg-white/40 p-4 text-sm sm:p-5" aria-labelledby="categories-heading" aria-busy={loading || saving}>
    <div><h2 id="categories-heading" className="text-base font-bold">Nhóm hàng</h2><p className="mt-1 text-ink/70">Tạo nhóm mới hoặc cập nhật tên và thứ tự hiển thị.</p></div>
    <form onSubmit={event => { void submit(event); }} className="grid gap-3 rounded-xl bg-leaf/30 p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_auto] lg:items-end">
      <label className="grid min-w-0 gap-1">Tên nhóm<input className="admin-input !w-full" name="name" required value={name} onChange={event => { setName(event.target.value); setSlug(categorySlug(event.target.value)); setSlugError(''); }} /></label>
      <label className="grid min-w-0 gap-1">Slug (mã nhóm)<input className="admin-input !w-full" name="code" required value={slug} onChange={event => { setSlug(event.target.value); setSlugError(''); }} aria-invalid={Boolean(slugError)} aria-describedby={slugError ? 'category-slug-error' : undefined} />{slugError && <span id="category-slug-error" role="alert" className="text-sm text-berry">{slugError}</span>}</label>
      <label className="grid min-w-0 gap-1">Thứ tự<input className="admin-input !w-full" name="sortOrder" type="number" min={0} max={2147483647} step={1} defaultValue={0} required /></label>
      <button className="admin-button whitespace-nowrap" type="submit" disabled={saving || loading}>Tạo nhóm</button>
    </form>
    {message && <p role="status">{message}</p>}{actionError && <p role="alert" className="text-berry">{actionError}</p>}{loading && <p role="status">Đang tải nhóm hàng…</p>}{error && <p role="alert" className="text-berry">{error}</p>}
    {data && (data.length ? <div className="space-y-2">{[...data].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'vi')).map(category => <form key={category.id} onSubmit={event => { void submit(event, category.id); }} className="grid gap-3 rounded-xl border border-ink/10 bg-paper p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_7rem_auto] lg:items-end">
      <label className="grid min-w-0 gap-1">Tên nhóm<input className="admin-input !w-full" name="name" defaultValue={category.name} required /></label>
      <p className="grid min-w-0 gap-1"><span className="text-ink/70">Slug (mã nhóm)</span><span className="min-h-10 break-all rounded-lg bg-leaf/30 px-3 py-2 font-semibold">{category.code}</span></p>
      <label className="grid min-w-0 gap-1">Thứ tự<input className="admin-input !w-full" name="sortOrder" type="number" min={0} max={2147483647} step={1} defaultValue={category.sortOrder} required /></label>
      <div className="flex flex-wrap gap-2"><button className="admin-button !border-berry !bg-berry !text-white hover:!bg-[#a93a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50" type="submit" disabled={saving || loading}>Lưu<span className="sr-only"> {category.name}</span></button><CategoryDeleteButton category={category} disabled={saving || loading} onDeleted={async () => { setMessage('Đã xóa nhóm hàng.'); await reload(); }} /></div>
    </form>)}</div> : <p>Chưa có nhóm hàng.</p>)}
    {error && <button type="button" className="admin-button" onClick={() => { void reload(); }}>Thử lại</button>}
  </section>;
}

/**
 * Hiển thị sản phẩm, SKU, tồn kho và các thao tác quản trị tương ứng.
 */
function Products() {
  const { data, error, loading, reload } = useLoad<AdminProduct[]>('/admin/products');
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const skuProductSelect = useRef<HTMLSelectElement>(null);
  const [msg, setMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);

  /**
   * Kiểm tra biểu mẫu SKU và gửi yêu cầu tạo biến thể cho sản phẩm.
   */
  async function createSku(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const code = String(values.get('code') ?? '').trim().toUpperCase();
    const color = String(values.get('color') ?? '').trim();
    const unit = String(values.get('unit') ?? '').trim();
    const productId = String(values.get('productId') ?? '');
    const useType = String(values.get('useType') ?? '');
    const price = Number(values.get('price'));
    const stock = Number(values.get('stock'));
    const optional: Record<string, number> = {};
    for (const key of ['lengthCm', 'widthCm', 'heightCm', 'capacityPeople']) {
      const raw = String(values.get(key) ?? '').trim();
      if (!raw) continue;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || (key === 'capacityPeople' ? !Number.isInteger(value) || value > 2147483647 : value > 99999.9 || Math.abs(value * 10 - Math.round(value * 10)) > 1e-7)) {
        setActionError('Kích thước cần không âm, tối đa một chữ số thập phân; sức chứa phải là số nguyên không âm.'); return;
      }
      optional[key] = value;
    }
    if (!/^DAY-[A-Z]{2}-[0-9]{3}$/.test(code) || !productId || !color || !unit || !useType || ![price, stock].every(value => Number.isInteger(value) && value >= 0 && value <= 2147483647)) {
      setActionError('Nhập đủ thông tin; mã SKU dạng DAY-XX-001, giá và tồn là số nguyên không âm.'); return;
    }
    locked.current = true; setSaving(true); setMsg(''); setActionError('');
    try {
      await api('/admin/skus', { method: 'POST', body: JSON.stringify({ productId, code, color, unit, useType, price, stock, ...optional }) });
      form.reset();
      setMsg(`Đã tạo SKU ${code}.`);
      await reload();
    } catch (error: unknown) { setActionError(errText(error)); }
    finally { locked.current = false; setSaving(false); }
  }

  /**
   * Thực hiện yêu cầu thay đổi dữ liệu sản phẩm và xử lý thông báo kết quả.
   */
  async function mutate(path: string, body?: object) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setMsg('');
    setActionError('');
    try {
      await api(path, { method: 'PATCH', ...(body ? { body: JSON.stringify(body) } : {}) });
      setMsg('Đã lưu.');
      await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }

  /**
   * Kiểm tra các giá trị SKU rồi gửi phần cập nhật cho máy chủ xác thực lại.
   */
  async function saveSku(event: FormEvent<HTMLFormElement>, sku: AdminProduct['skus'][number]) {
    event.preventDefault();
    if (locked.current) return;
    const form = new FormData(event.currentTarget);
    const rawPrice = String(form.get('price') ?? '').trim();
    const rawSale = String(form.get('salePrice') ?? '').trim();
    const rawStock = String(form.get('stock') ?? '').trim();
    const price = Number(rawPrice);
    const stock = Number(rawStock);
    const salePrice = rawSale === '' ? null : Number(rawSale);
    /**
     * Kiểm tra giá trị số nguyên hợp lệ trước khi gửi biểu mẫu SKU.
     */
    const validInt = (value: number) => Number.isInteger(value) && value >= 0 && value <= 2147483647;
    setMsg('');
    if (!rawPrice || !rawStock || !validInt(price) || !validInt(stock) || (salePrice !== null && !validInt(salePrice))) {
      setActionError('Giá và tồn kho phải là số nguyên không âm, tối đa 2.147.483.647.');
      return;
    }
    if (salePrice !== null && salePrice >= price) {
      setActionError('Giá giảm phải nhỏ hơn giá niêm yết.');
      return;
    }
    if (stock < sku.reserved) {
      setActionError('Tồn kho không được nhỏ hơn số lượng đang giữ.');
      return;
    }
    await mutate(`/admin/skus/${encodeURIComponent(sku.id)}`, { price, salePrice, stock });
  }

  /**
   * Đổi trạng thái ẩn/hiện của sản phẩm hoặc SKU theo thao tác đã chọn.
   */
  async function toggle(product: AdminProduct) {
    const path = `/admin/products/${encodeURIComponent(product.id)}`;
    await mutate(product.status === 'ACTIVE' ? `${path}/hide` : path,
      product.status === 'ACTIVE' ? undefined : { status: 'ACTIVE' });
  }

  const inputClass = 'admin-input';
  const buttonClass = 'admin-button';

  return (
    <div className="mt-4 space-y-4" aria-busy={loading || saving}>
      <Categories />
      <ProductEditor key={editing?.id ?? 'create'} product={editing ?? undefined} onCancel={editing ? () => setEditing(null) : undefined} onSaved={async product => {
        setSelectedProductId(product.id);
        await reload();
        if (!editing) { skuProductSelect.current?.focus(); skuProductSelect.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      }} />
      <section className="space-y-3 rounded-2xl border border-ink/15 bg-white/40 p-4 text-sm sm:p-5" aria-labelledby="create-sku-heading">
        <h2 id="create-sku-heading" className="text-base font-bold">Tạo SKU cho sản phẩm</h2>
        <form onSubmit={event => { void createSku(event); }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1">Sản phẩm<select aria-label="Sản phẩm" ref={skuProductSelect} name="productId" className="admin-input !w-full" required value={selectedProductId} onChange={event => setSelectedProductId(event.target.value)}><option value="" disabled>Chọn sản phẩm</option>{data?.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
          <label className="grid gap-1">Mã SKU<input name="code" className="admin-input !w-full" required pattern="DAY-[A-Za-z]{2}-[0-9]{3}" placeholder="DAY-XX-001" /></label>
          <label className="grid gap-1">Màu<input name="color" className="admin-input !w-full" required /></label>
          <label className="grid gap-1">Đơn vị<input name="unit" className="admin-input !w-full" required placeholder="Ví dụ: cái" /></label>
          <label className="grid gap-1">Công dụng<select name="useType" className="admin-input !w-full" defaultValue="" required><option value="" disabled>Chọn công dụng</option>{Object.entries(skuUseTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="grid gap-1">Giá (đ)<input name="price" className="admin-input !w-full" type="number" min={0} max={2147483647} step={1} required /></label>
          <label className="grid gap-1">Tồn kho<input name="stock" className="admin-input !w-full" type="number" min={0} max={2147483647} step={1} required /></label>
          {(['lengthCm', 'widthCm', 'heightCm'] as const).map((field, index) => <label key={field} className="grid gap-1">{['Dài (cm)', 'Rộng (cm)', 'Cao (cm)'][index]}<input name={field} className="admin-input !w-full" type="number" min={0} max={99999.9} step="0.1" /></label>)}
          <label className="grid gap-1">Sức chứa (người)<input name="capacityPeople" className="admin-input !w-full" type="number" min={0} max={2147483647} step={1} /></label>
          <button type="submit" className="admin-button !border-berry !bg-berry !text-white hover:!bg-[#a93a30] disabled:opacity-50" disabled={saving || loading || !data?.length}>{saving ? 'Đang xử lý…' : 'Tạo SKU'}</button>
        </form>
      </section>
      {msg && <p role="status">{msg}</p>}
      {actionError && <p role="alert" className="text-berry">{actionError}</p>}
      {loading && <p role="status">Đang tải…</p>}
      {error && <p role="alert" className="text-berry">{error}</p>}
      {data && (data.length === 0
        ? <p>Chưa có sản phẩm.</p>
        : <div className="admin-table-wrap" tabIndex={0}>
          <table className="admin-table admin-cards">
            <caption className="sr-only">Sản phẩm và các biến thể SKU; giá tính bằng đồng Việt Nam</caption>
            <thead><tr>{['Sản phẩm / SKU', 'Công dụng', 'Sức chứa', 'Giá (đ)', 'Giá giảm (đ)', 'Tồn kho', 'Đang giữ', 'Hành động'].map(label => <th key={label} scope="col" className="border-b border-ink/20 p-3">{label}</th>)}</tr></thead>
            <tbody>
              {data.map(product => <Fragment key={product.id}>
                <tr className="admin-group">
                  <th scope="rowgroup" colSpan={7} className="p-3">
                    <Link to={`/san-pham/${encodeURIComponent(product.slug)}`} className="underline underline-offset-4">{product.name}</Link>
                    <span className="ml-3 text-sm font-normal">{product.status === 'ACTIVE' ? 'Đang bán' : 'Đã ẩn'}</span>
                    <button type="button" className="admin-button ml-3" disabled={saving || loading} onClick={() => { setEditing(product); window.setTimeout(() => document.querySelector<HTMLElement>('.product-editor input')?.focus(), 0); }}>Sửa thông tin<span className="sr-only"> {product.name}</span></button>
                  </th>
                  <td data-label="Hành động" className="p-3"><button type="button" disabled={saving || loading} onClick={() => { void toggle(product); }} className={buttonClass}>{product.status === 'ACTIVE' ? 'Ẩn' : 'Hiện lại'}<span className="sr-only"> {product.name}</span></button></td>
                </tr>
                {product.skus.length === 0 && <tr><td data-label="SKU" colSpan={8} className="p-3">Chưa có SKU.</td></tr>}
                {product.skus.map(sku => {
                  const formId = `sku-${sku.id}`;
                  return <tr key={sku.id} className="border-b border-ink/15">
                    <th scope="row" className="p-3 font-normal"><form id={formId} onSubmit={event => { void saveSku(event, sku); }} />{sku.code} · {sku.color || 'Không phân màu'}<span className="block text-sm">{sku.status === 'ACTIVE' ? 'Đang bán' : 'Đã ẩn'}</span></th>
                    <td data-label="Công dụng" className="p-3">{skuUseTypeLabels[sku.useType] ?? sku.useType}</td>
                    <td data-label="Sức chứa" className="p-3">{sku.capacityPeople != null ? `${sku.capacityPeople} người` : 'Không có thông tin'}</td>
                    <td data-label="Giá (đ)" className="p-3"><input form={formId} name="price" type="number" min={0} max={2147483647} step={1} required defaultValue={sku.price} disabled={saving} aria-label={`Giá ${sku.code}`} className={inputClass} /></td>
                    <td data-label="Giá giảm (đ)" className="p-3"><input form={formId} name="salePrice" type="number" min={0} max={2147483647} step={1} defaultValue={sku.salePrice ?? ''} disabled={saving} aria-label={`Giá giảm ${sku.code}`} className={inputClass} /></td>
                    <td data-label="Tồn kho" className="p-3"><div className="sku-stock"><input form={formId} name="stock" type="number" min={sku.reserved} max={2147483647} step={1} required defaultValue={sku.stock} disabled={saving} aria-label={`Tồn kho ${sku.code}`} aria-describedby={`reserved-${sku.id}`} className={inputClass} /><small id={`reserved-${sku.id}`}>Đang giữ: {sku.reserved}</small></div></td>
                    <td data-label="Đang giữ" className="p-3">{sku.reserved}</td>
                    <td data-label="Hành động" className="p-3"><button form={formId} type="submit" disabled={saving || loading} className={`${buttonClass} !border-berry !bg-berry !text-white hover:!bg-[#a93a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50`}>Lưu<span className="sr-only"> {sku.code}</span></button></td>
                  </tr>;
                })}
              </Fragment>)}
            </tbody>
          </table>
        </div>)}
      <button
        type="button"
        disabled={loading || saving}
        onClick={() => { void reload(); }}
        className="admin-button"
      >
        {loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại'}
      </button>
    </div>
  );
}

type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'CUSTOMER';
  isActive: boolean;
  orderCount: number;
  createdAt: string;
};

/**
 * Tải, lọc tài khoản theo vai trò và quản lý trạng thái hoạt động.
 */
function Users() {
  const { user: actor } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (page > 1) query.set('page', String(page));
  const { data, error, loading, reload } = useLoad<{
    items: AdminUser[];
    total: number;
    page: number;
  }>(`/admin/users?${query}`);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const locked = useRef(false);

  /**
   * Gửi yêu cầu đổi trạng thái tài khoản và tải lại kết quả quản trị.
   */
  async function toggle(id: string, isActive: boolean) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setMsg('');
    setActionError('');
    try {
      await api(`/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      setMsg(isActive ? 'Đã mở tài khoản.' : 'Đã khóa tài khoản.');
      await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 space-y-4" aria-busy={loading || saving}>
      <SearchBox label="Tìm theo tên hoặc email" placeholder="Tên hoặc email" maxLength={100} onSearch={value => {
        setQ(value.trim());
        setPage(1);
      }} />
      {msg && <p role="status">{msg}</p>}
      {actionError && <p role="alert" className="text-berry">{actionError}</p>}
      {loading && <p role="status">Đang tải…</p>}
      {error && <p role="alert" className="text-berry">{error}</p>}
      {data && <>
        <p>Tổng số: {data.total} tài khoản. Trang {data.page}, hiển thị {data.items.length} tài khoản.</p>
        {data.items.length === 0 ? <p className="shop-muted">Không có tài khoản phù hợp.</p> : (
          <div className="admin-table-wrap" tabIndex={0}>
            <table className="admin-table admin-cards">
              <caption className="sr-only">Danh sách tài khoản và trạng thái hoạt động</caption>
              <thead><tr>{['Họ tên và email', 'Vai trò', 'Số đơn hàng', 'Ngày tạo', 'Hoạt động'].map(label => <th key={label} scope="col" className="border-b border-ink/20 p-3">{label}</th>)}</tr></thead>
              <tbody>{data.items.map(account => (
                <tr key={account.id} className="border-b border-ink/15">
                  <th scope="row" className="p-3 text-left font-normal"><span className="block font-semibold">{account.fullName}</span><span className="break-all text-sm">{account.email}</span></th>
                  <td data-label="Vai trò" className="p-3"><span className="whitespace-nowrap rounded-full bg-leaf px-3 py-1 text-sm">{account.role === 'ADMIN' ? 'Quản trị' : 'Khách'}</span></td>
                  <td data-label="Số đơn hàng" className="p-3">{account.orderCount}</td>
                  <td data-label="Ngày tạo" className="whitespace-nowrap p-3"><time dateTime={account.createdAt}>{new Date(account.createdAt).toLocaleDateString('vi-VN')}</time></td>
                  <td data-label="Hoạt động" className="p-3"><div>
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={account.isActive}
                        disabled={saving || loading || account.id === actor?.id}
                        onChange={event => { void toggle(account.id, event.target.checked); }}
                        aria-label={`Khóa hoặc mở tài khoản ${account.email}`}
                        aria-describedby={account.id === actor?.id ? 'admin-self-lock-help' : undefined}
                        className="h-5 w-5 accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      />
                      <span className="whitespace-nowrap">{account.isActive ? 'Đang mở' : 'Đã khóa'}</span>
                    </label>
                    {account.id === actor?.id && <p id="admin-self-lock-help" className="text-sm">Không thể tự khóa tài khoản đang đăng nhập.</p>}
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <Pager page={data.page} total={data.total} size={20} onPage={setPage} />
      </>}
      <button type="button" disabled={loading || saving} onClick={() => { void reload(); }} className="admin-button">
        {loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại'}
      </button>
    </div>
  );
}

type VoucherItem = {
  id: string;
  code: string;
  description: string | null;
  percentOff: number | null;
  amountOff: number | null;
  maxDiscount: number | null;
  minOrderValue: number | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string;
  perUserLimit: number | null;
  endsAt: string;
  isActive: boolean;
  status: string;
};

/**
 * Định dạng giá trị tiền cho bảng và biểu mẫu quản trị.
 */
const formatPrice = (value: number) => `${value.toLocaleString('vi-VN')} đ`;

/**
 * Chuyển mốc thời gian về định dạng phù hợp với ô nhập ngày giờ.
 */
function localDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 19);
}

/**
 * Hiển thị biểu mẫu sửa điều kiện và giới hạn của voucher.
 */
function VoucherEdit({ voucher, onSaved, onClose }: { voucher: VoucherItem; onSaved: () => Promise<void>; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  /**
   * Gửi dữ liệu voucher đã chỉnh và hiển thị lỗi nghiệp vụ nếu không được chấp nhận.
   */
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const values = new FormData(event.currentTarget);
    const description = String(values.get('description') ?? '').trim();
    const from = String(values.get('startsAt') ?? '');
    const to = String(values.get('endsAt') ?? '');
    if (!description || !from || !to || new Date(from).getTime() >= new Date(to).getTime()) { setError('Nhập mô tả và khoảng thời gian hợp lệ.'); return; }
    const body: Record<string, string | number | null> = { description };
    for (const field of ['usageLimit', 'perUserLimit', 'minOrderValue', 'maxDiscount']) {
      const raw = String(values.get(field) ?? '').trim();
      const value = raw ? Number(raw) : null;
      if (value !== null && (!Number.isSafeInteger(value) || value < 0 || value > 2147483647)) { setError('Giới hạn và ngưỡng phải là số nguyên không âm.'); return; }
      body[field] = value;
    }
    if (from !== localDateTime(voucher.startsAt)) body.startsAt = new Date(from).toISOString();
    if (to !== localDateTime(voucher.endsAt)) body.endsAt = new Date(to).toISOString();
    lock.current = true; setSaving(true); setError(''); setMessage('');
    try { await api(`/admin/vouchers/${encodeURIComponent(voucher.id)}`, { method: 'PATCH', body: JSON.stringify(body) }); await onSaved(); setMessage('Đã cập nhật voucher.'); }
    catch (err: unknown) { setError(errText(err)); }
    finally { lock.current = false; setSaving(false); }
  }
  return <form onSubmit={event => { void save(event); }} className="grid gap-3 sm:grid-cols-2" aria-label={`Sửa voucher ${voucher.code}`}>
    <label className="grid gap-1">Mô tả<input name="description" className="admin-input !w-full" defaultValue={voucher.description ?? ''} required /></label>
    <label className="grid gap-1">Bắt đầu<input name="startsAt" type="datetime-local" step="1" className="admin-input !w-full" defaultValue={localDateTime(voucher.startsAt)} required /></label>
    <label className="grid gap-1">Hết hạn<input name="endsAt" type="datetime-local" step="1" className="admin-input !w-full" defaultValue={localDateTime(voucher.endsAt)} required /></label>
    {([['usageLimit', 'Tổng lượt dùng', voucher.usageLimit], ['perUserLimit', 'Lượt mỗi tài khoản', voucher.perUserLimit], ['minOrderValue', 'Đơn tối thiểu (đ)', voucher.minOrderValue], ['maxDiscount', 'Trần giảm (đ)', voucher.maxDiscount]] as const).map(([field, label, value]) => <label key={field} className="grid gap-1">{label}<input name={field} className="admin-input !w-full" type="number" min={0} max={2147483647} step={1} defaultValue={value ?? ''} placeholder="Không giới hạn" /></label>)}
    <p className="text-sm sm:col-span-2">Để trống giới hạn hoặc ngưỡng để bỏ giá trị. Thời gian theo múi giờ trên máy.</p><div className="flex flex-wrap gap-2"><button type="submit" className="admin-button" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu voucher'}</button><button type="button" className="admin-button" disabled={saving} onClick={onClose}>Đóng</button></div>{error && <p role="alert" className="text-berry">{error}</p>}{message && <p role="status">{message}</p>}
  </form>;
}

type DashboardData = {
  revenue: number;
  orders: { total: number; byStatus: Record<string, number> };
  pendingShipping: number;
  users: { total: number; new: number };
  topProducts: { productId: string; name: string; quantity: number }[];
  revenueByDay: { date: string; revenue: number; orders: number }[];
};

/**
 * Tải và trình bày các chỉ số tổng quan theo khoảng thời gian.
 */
function Dashboard() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [dateError, setDateError] = useState('');
  const [focusedDay, setFocusedDay] = useState<string | null>(null);
  const query = new URLSearchParams();
  if (range.from) query.set('from', range.from);
  if (range.to) query.set('to', range.to);
  const { data, error, loading, reload } = useLoad<DashboardData>(`/admin/dashboard${query.size ? `?${query}` : ''}`);

  /**
   * Áp dụng khoảng ngày thống kê và làm mới dữ liệu tổng quan.
   */
  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const from = String(values.get('from') ?? '');
    const to = String(values.get('to') ?? '');
    if ((from && !to) || (!from && to) || (from && to && from > to)) {
      setDateError('Chọn đủ hai ngày và ngày bắt đầu không được sau ngày kết thúc.');
      return;
    }
    setDateError('');
    setFocusedDay(null);
    setRange({ from, to });
  }

  const maxRevenue = Math.max(1, ...(data?.revenueByDay.map(day => day.revenue) ?? []));

  return (
    <div className="space-y-6">
    <form onSubmit={applyRange} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="grid max-w-full gap-2 font-semibold">Từ ngày<input className="admin-input !w-44 max-w-full" type="date" name="from" /></label>
      <label className="grid max-w-full gap-2 font-semibold">Đến ngày<input className="admin-input !w-44 max-w-full" type="date" name="to" /></label>
      <button className="admin-button" type="submit">Áp dụng</button>
      {dateError && <p role="alert" className="w-full text-berry">{dateError}</p>}
    </form>
    {loading ? <p role="status">Đang tải số liệu tổng quan…</p> : error ? <div className="space-y-3"><p role="alert">{error}</p><button type="button" className="admin-button" onClick={() => { void reload(); }}>Thử lại</button></div> : !data ? <p>Không có số liệu tổng quan.</p> : <>
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số tổng quan">
      <div className="rounded-xl border border-ink/20 bg-paper p-4"><span>Doanh thu trong kỳ</span><strong className="mt-2 block text-xl">{formatPrice(data.revenue)}</strong></div>
      <div className="rounded-xl border border-ink/20 bg-paper p-4"><span>Đơn hàng trong kỳ</span><strong className="mt-2 block text-xl">{data.orders.total}</strong></div>
      <div className="rounded-xl border border-ink/20 bg-paper p-4"><span>Chờ giao</span><strong className="mt-2 block text-xl">{data.pendingShipping}</strong></div>
      <div className="rounded-xl border border-ink/20 bg-paper p-4"><span>Khách hàng</span><strong className="mt-2 block text-xl">{data.users.total}</strong><small>+{data.users.new} mới trong kỳ</small></div>
    </div>
    <section aria-label="Đơn hàng theo trạng thái">
      <h2 className="mb-3 text-lg font-bold">Đơn hàng theo trạng thái</h2>
      {Object.keys(data.orders.byStatus).length === 0 ? <p>Chưa có đơn hàng trong khoảng thời gian này.</p> : (
        <div className="flex flex-wrap gap-2">
          {Object.entries(data.orders.byStatus).map(([status, count]) => (
            <span key={status} className="rounded-full border border-ink/20 px-4 py-2">{orderStatusLabel[status] ?? status}: <strong>{String(count)}</strong></span>
          ))}
        </div>
      )}
    </section>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-xl border border-ink/20 bg-paper p-4">
        <h2 className="mb-4 text-lg font-bold">Doanh thu theo ngày</h2>
        {data.revenueByDay.length === 0 ? <p>Chưa có dữ liệu doanh thu.</p> : <>
          <p className="mb-3 text-sm text-ink/70">Cao nhất: {formatPrice(Math.max(...data.revenueByDay.map(day => day.revenue)))}</p>
          <div className="flex h-48 items-end gap-0.5 overflow-x-auto border-b border-ink/30 sm:gap-1" role="group" aria-label="Biểu đồ doanh thu theo ngày">
            {data.revenueByDay.map(day => (
              <button type="button" key={day.date} className="flex h-full min-w-3 flex-1 items-end justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink" aria-label={`Ngày ${day.date}, doanh thu ${formatPrice(day.revenue)}, ${day.orders} đơn`} onFocus={() => setFocusedDay(day.date)} onBlur={() => setFocusedDay(null)} title={`${day.date}: ${formatPrice(day.revenue)}, ${day.orders} đơn`}>
                <span className="w-full max-w-5 rounded-t-sm bg-berry/85" style={{ height: `${(day.revenue / maxRevenue) * 100}%`, minHeight: day.revenue === 0 ? '2px' : undefined, opacity: day.revenue === 0 ? 0.2 : 1 }} />
              </button>
            ))}
          </div>
          <div className="relative mt-2 h-6 text-xs text-ink/70 sm:text-sm" aria-label="Mốc thời gian">
            <span className="absolute left-0">{data.revenueByDay[0]?.date.slice(5)}</span>
            <span className="absolute left-1/2 -translate-x-1/2">{data.revenueByDay[Math.floor((data.revenueByDay.length - 1) / 2)]?.date.slice(5)}</span>
            <span className="absolute right-0">{data.revenueByDay.at(-1)?.date.slice(5)}</span>
          </div>
          <p className="mt-1 text-sm text-ink">{(() => { const day = data.revenueByDay.find(item => item.date === focusedDay); return day ? `Ngày ${day.date} · Doanh thu ${formatPrice(day.revenue)} · ${day.orders} đơn` : 'Dùng Tab hoặc di chuột lên cột để xem chi tiết.'; })()}</p>
        </>}
      </section>
      <section className="min-w-0 rounded-xl border border-ink/20 bg-paper p-4">
        <h2 className="mb-4 text-lg font-bold">Bán chạy</h2>
        {data.topProducts.length === 0 ? <p>Chưa có sản phẩm bán chạy trong khoảng thời gian này.</p> : (
          <ol className="space-y-3">
            {data.topProducts.map((product, index) => (
              <li key={product.productId} className="flex items-start gap-3 border-b border-ink/10 pb-3 last:border-0 last:pb-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/10 font-bold">{index + 1}</span>
                <div className="min-w-0"><span className="block break-words font-semibold">{product.name}</span><small>{product.quantity} món đã bán</small></div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
    </>}
    </div>
  );
}

/**
 * Quản lý danh sách voucher và biểu mẫu tạo mã mới.
 */
function Vouchers() {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set('q', query);
  if (status) params.set('status', status);
  const { data, error, loading, reload } = useLoad<{ items: VoucherItem[]; total: number; page: number }>(`/admin/vouchers?${params}`);
  const [kind, setKind] = useState('percent');
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const pending = useRef(false);

  /**
   * Kiểm tra và gửi dữ liệu tạo voucher đến API quản trị.
   */
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const now = new Date();
    const endsAt = new Date(`${String(values.get('endsAt'))}T00:00:00`);
    setMsg('');
    setActionError('');
    if (!Number.isFinite(endsAt.getTime()) || endsAt <= now) {
      setActionError('Ngày hết hạn phải sau thời điểm hiện tại.');
      return;
    }
    const code = String(values.get('code') ?? '').trim().toUpperCase();
    const description = String(values.get('description') ?? '').trim();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code) || !description) {
      setActionError('Nhập mã 3–30 ký tự chữ, số, gạch dưới hoặc gạch ngang và mô tả không rỗng.');
      return;
    }
    const value = Number(values.get('value'));
    if (!Number.isSafeInteger(value) || value <= 0 || (kind === 'percent' && value > 100)) {
      setActionError('Giá trị giảm phải là số nguyên dương; phần trăm không vượt quá 100.');
      return;
    }
    const optional: Record<string, number> = {};
    for (const field of ['maxDiscount', 'minOrderValue', 'usageLimit']) {
      if (field === 'maxDiscount' && kind !== 'percent') continue;
      const raw = String(values.get(field) ?? '').trim();
      if (!raw) continue;
      const number = Number(raw);
      if (!Number.isSafeInteger(number) || number < (field === 'minOrderValue' ? 0 : 1)) {
        setActionError('Trần giảm và tổng lượt phải là số nguyên dương; đơn tối thiểu không được âm.');
        return;
      }
      optional[field] = number;
    }
    pending.current = true;
    setSending(true);
    try {
      await api('/admin/vouchers', {
        method: 'POST',
        body: JSON.stringify({ code, description, ...optional,
          ...(kind === 'percent' ? { percentOff: value } : { amountOff: value }),
          perUserLimit: 1, startsAt: now.toISOString(), endsAt: endsAt.toISOString(),
        }),
      });
      form.reset();
      setKind('percent');
      setMsg(`Đã tạo voucher ${code}.`);
      await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  /**
   * Bật hoặc tắt voucher rồi làm mới danh sách.
   */
  async function toggle(id: string, isActive: boolean) {
    if (pending.current) return;
    pending.current = true;
    setSending(true);
    setMsg('');
    setActionError('');
    try {
      await api(`/admin/vouchers/${encodeURIComponent(id)}/active`, {
        method: 'PATCH', body: JSON.stringify({ isActive }),
      });
      setMsg(isActive ? 'Đã bật voucher.' : 'Đã tắt voucher.');
      if (status && page > 1 && data?.items.length === 1) setPage(page - 1);
      else await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  const statusLabels: Record<string, string> = {
    active: 'Đang hiệu lực',
    scheduled: 'Chưa bắt đầu',
    expired: 'Đã hết hạn',
    disabled: 'Đã tắt',
  };

  return (
    <div className="mt-4 space-y-4" aria-busy={loading || sending}>
      <form className="admin-form" onSubmit={event => { void create(event); }}>
        <fieldset disabled={sending || loading} className="grid min-w-0 gap-4 rounded-2xl border border-ink/20 p-4 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Tạo voucher</legend>
          <label className="grid gap-1">Mã voucher<input className="admin-input !w-full" name="code" required pattern="[A-Za-z0-9_-]{3,30}" minLength={3} maxLength={30} placeholder="VD: TEST2026" /></label>
          <label className="grid gap-1">Mô tả<input className="admin-input !w-full" name="description" required /></label>
          <label className="grid gap-1">Loại giảm<select className="admin-input !w-full" name="kind" value={kind} onChange={event => setKind(event.target.value)}><option value="percent">Giảm %</option><option value="amount">Giảm số tiền</option></select></label>
          <label className="grid gap-1">{kind === 'percent' ? 'Giá trị giảm (%)' : 'Giá trị giảm (đ)'}<input className="admin-input !w-full" name="value" type="number" min={1} max={kind === 'percent' ? 100 : undefined} step={1} required /></label>
          {kind === 'percent' && <label className="grid gap-1">Trần giảm (đ, tùy chọn)<input className="admin-input !w-full" name="maxDiscount" type="number" min={1} step={1} /></label>}
          <label className="grid gap-1">Đơn tối thiểu (đ, tùy chọn)<input className="admin-input !w-full" name="minOrderValue" type="number" min={0} step={1} /></label>
          <label className="grid gap-1">Tổng lượt dùng (trống: không giới hạn)<input className="admin-input !w-full" name="usageLimit" type="number" min={1} step={1} /></label>
          <label className="grid gap-1">Ngày hết hạn<input className="admin-input !w-full" name="endsAt" type="date" required aria-describedby="voucher-date-help" /></label>
          <p id="voucher-date-help" className="text-sm sm:col-span-2">Bắt đầu ngay; hết hạn lúc 00:00 ngày đã chọn theo múi giờ trên máy. Mỗi tài khoản tối đa 1 lượt sử dụng.</p>
          <button type="submit" className="admin-button sm:col-span-2">{sending ? 'Đang xử lý…' : 'Tạo voucher'}</button>
        </fieldset>
      </form>
      {msg && <p role="status">{msg}</p>}
      {actionError && <p role="alert" className="text-berry">{actionError}</p>}
      <div className="flex flex-wrap items-end gap-3">
        <SearchBox label="Tìm mã voucher" placeholder="Nhập mã voucher" maxLength={100} onSearch={value => { setQuery(value.trim()); setPage(1); }} />
        <label className="grid w-full gap-2 font-semibold sm:w-48">Trạng thái<select className="admin-input !w-full" value={status} onChange={event => { setStatus(event.target.value); setPage(1); setEditingId(null); }}><option value="">Tất cả trạng thái</option><option value="active">Đang hiệu lực</option><option value="scheduled">Chưa bắt đầu</option><option value="expired">Đã hết hạn</option><option value="disabled">Đã tắt</option></select></label>
      </div>
      {loading && <p role="status" className="shop-muted">Đang tải…</p>}
      {error && <p role="alert" className="text-berry">{error}</p>}
      {data && <>
        <p>Tổng số: {data.total} voucher. Trang {data.page}, hiển thị {data.items.length} voucher.</p>
        {data.items.length === 0 ? <p>Không tìm thấy voucher phù hợp.</p> : (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-label="Danh sách voucher, cuộn ngang để xem thêm">
            <table className="admin-table admin-cards">
              <caption className="sr-only">Mã giảm giá, điều kiện và trạng thái từ hệ thống</caption>
              <thead><tr>{['Mã', 'Giảm', 'Điều kiện', 'Đã dùng', 'Hết hạn', 'Trạng thái', 'Sửa'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{data.items.map(voucher => (
                <Fragment key={voucher.id}><tr>
                  <th scope="row" data-label="Mã"><span className="block font-semibold">{voucher.code}</span><span className="block text-sm font-normal">{voucher.description}</span></th>
                  <td data-label="Giảm">{voucher.percentOff !== null
                    ? <>{voucher.percentOff}%{voucher.maxDiscount !== null && <span className="block">Tối đa {formatPrice(voucher.maxDiscount)}</span>}</>
                    : formatPrice(voucher.amountOff ?? 0)}</td>
                  <td data-label="Điều kiện">{voucher.minOrderValue === null ? 'Không yêu cầu đơn tối thiểu' : `Đơn tối thiểu ${formatPrice(voucher.minOrderValue)}`}</td>
                  <td data-label="Đã dùng">{voucher.usedCount}/{voucher.usageLimit ?? '∞'}</td>
                  <td data-label="Hết hạn"><time dateTime={voucher.endsAt}>{new Date(voucher.endsAt).toLocaleDateString('vi-VN')}</time></td>
                  <td data-label="Trạng thái"><span className="block">{statusLabels[voucher.status] ?? voucher.status}</span><label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" checked={voucher.isActive} disabled={sending || loading} onChange={event => { void toggle(voucher.id, event.target.checked); }} aria-label={`Bật hoặc tắt voucher ${voucher.code}`} className="h-5 w-5 accent-ink" /></label></td>
                  <td data-label="Sửa"><button type="button" className="inline-grid min-h-11 min-w-11 place-items-center rounded-full border border-ink/20 hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" aria-label={`Sửa voucher ${voucher.code}`} aria-expanded={editingId === voucher.id} aria-controls={`voucher-edit-${voucher.id}`} onClick={() => setEditingId(editingId === voucher.id ? null : voucher.id)}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m4 20 4-.8L19 8.2 15.8 5 4.8 16zM14.5 6.3l3.2 3.2" /></svg></button></td>
                </tr>{editingId === voucher.id && <tr id={`voucher-edit-${voucher.id}`} className="admin-detail-row"><td colSpan={7} data-label="Chỉnh sửa"><VoucherEdit voucher={voucher} onClose={() => setEditingId(null)} onSaved={async () => { await reload(); setEditingId(null); setMsg('Đã cập nhật voucher.'); }} /></td></tr>}</Fragment>
              ))}</tbody>
            </table>
          </div>
        )}
        <Pager page={data.page} total={data.total} size={20} onPage={setPage} />
      </>}
      <button type="button" disabled={loading || sending} onClick={() => { void reload(); }} className="admin-button">
        {loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại'}
      </button>
    </div>
  );
}

type PromotionVoucher = { id: string; code: string };

/**
 * Hiển thị các trường nội dung và điều kiện của chương trình ưu đãi.
 */
function PromotionDetailsFields({ promotion }: { promotion?: PromotionItem }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(promotion?.voucherId ?? '');
  const { data, error } = useLoad<PromotionVoucher[] | { items: PromotionVoucher[] }>('/admin/vouchers' + (search.trim() ? '?' + new URLSearchParams({ q: search.trim() }) : ''));
  const vouchers = data ? Array.isArray(data) ? data : data.items : [];
  return <>
    <label className="grid gap-1 sm:col-span-2">Nội dung ưu đãi<textarea name="description" className="admin-input !w-full" defaultValue={promotion?.description ?? ''} maxLength={6000} rows={4} /></label>
    <label className="grid gap-1 sm:col-span-2">Điều kiện chương trình<textarea name="terms" className="admin-input !w-full" defaultValue={promotion?.terms ?? ''} maxLength={4000} rows={3} /></label>
    <label className="grid gap-1 sm:col-span-2">Tìm voucher<input type="search" className="admin-input !w-full" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nhập mã nếu chưa thấy trong danh sách" /></label>
    <label className="grid gap-1 sm:col-span-2">Voucher liên kết (tùy chọn)<select name="voucherId" className="admin-input !w-full" value={selected} onChange={event => setSelected(event.target.value)}><option value="">Không gắn mã giảm giá</option>{selected && !vouchers.some(item => item.id === selected) && <option value={selected}>Giữ voucher đã chọn</option>}{vouchers.map(item => <option key={item.id} value={item.id}>{item.code}</option>)}</select></label>
    {error && <p role="alert" className="text-berry sm:col-span-2">Chưa tải được danh sách voucher. Mã đã liên kết vẫn được giữ khi lưu.</p>}
  </>;
}

type PromotionItem = {
  description?: string | null;
  terms?: string | null;
  voucherId?: string | null;
  id: string;
  title: string;
  subtitle: string | null;
  link: string | null;
  endsAt: string | null;
  startsAt: string | null;
  isActive: boolean;
};

/**
 * Kiểm tra liên kết ưu đãi thuộc đường dẫn nội bộ hợp lệ.
 */
const validPromotionLink = (value: string) => /^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(value);

/**
 * Quản lý biểu mẫu chỉnh nội dung, lịch hiển thị và voucher liên kết.
 */
function PromotionEdit({ promotion, onSaved }: { promotion: PromotionItem; onSaved: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  /**
   * Gửi phần chỉnh sửa ưu đãi và xử lý kết quả cập nhật từ máy chủ.
   */
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const values = new FormData(event.currentTarget);
    const title = String(values.get('title') ?? '').trim();
    const subtitle = String(values.get('subtitle') ?? '').trim();
    const link = String(values.get('link') ?? '').trim();
    const from = String(values.get('startsAt') ?? '');
    const to = String(values.get('endsAt') ?? '');
    if (!title || (link && !validPromotionLink(link)) || (from && to && new Date(from).getTime() >= new Date(to).getTime())) { setError('Kiểm tra tiêu đề, liên kết nội bộ và khoảng thời gian.'); return; }
    const body: Record<string, string | null> = { title, subtitle: subtitle || null, link: link || null, description: String(values.get('description') ?? '').trim() || null, terms: String(values.get('terms') ?? '').trim() || null, voucherId: String(values.get('voucherId') ?? '') || null };
    if (from !== localDateTime(promotion.startsAt)) body.startsAt = from ? new Date(from).toISOString() : null;
    if (to !== localDateTime(promotion.endsAt)) body.endsAt = to ? new Date(to).toISOString() : null;
    lock.current = true; setSaving(true); setError('');
    try { await api(`/admin/promotions/${encodeURIComponent(promotion.id)}`, { method: 'PATCH', body: JSON.stringify(body) }); await onSaved(); }
    catch (err: unknown) { setError(errText(err)); }
    finally { lock.current = false; setSaving(false); }
  }
  return <details className="mt-2"><summary className="cursor-pointer font-semibold">Sửa khuyến mãi</summary><form onSubmit={event => { void save(event); }} className="mt-3 grid gap-3 sm:grid-cols-2">
    <label className="grid gap-1">Tiêu đề<input name="title" className="admin-input !w-full" defaultValue={promotion.title} maxLength={120} required /></label><label className="grid gap-1">Mô tả ngắn<input name="subtitle" className="admin-input !w-full" defaultValue={promotion.subtitle ?? ''} maxLength={2000} /></label>
    <label className="grid gap-1">Liên kết sản phẩm của chương trình<input name="link" className="admin-input !w-full" defaultValue={promotion.link ?? ''} maxLength={2000} /></label><label className="grid gap-1">Bắt đầu<input name="startsAt" type="datetime-local" step="1" className="admin-input !w-full" defaultValue={localDateTime(promotion.startsAt)} /></label><label className="grid gap-1">Hết hạn<input name="endsAt" type="datetime-local" step="1" className="admin-input !w-full" defaultValue={localDateTime(promotion.endsAt)} /></label>
    <PromotionDetailsFields promotion={promotion} /><p className="text-sm sm:col-span-2">Để trống thời gian hoặc liên kết để bỏ giới hạn. Thời gian theo múi giờ trên máy.</p><button type="submit" className="admin-button" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu khuyến mãi'}</button>{error && <p role="alert" className="text-berry">{error}</p>}
  </form></details>;
}

/**
 * Quản lý các chương trình ưu đãi cùng trạng thái hiển thị.
 */
function Promotions() {
  const { data, error, loading, reload } = useLoad<PromotionItem[] | { items: PromotionItem[] }>('/admin/promotions');
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [formVersion, setFormVersion] = useState(0);
  const pending = useRef(false);
  const items = data ? (Array.isArray(data) ? data : data.items) : [];

  /**
   * Bật hoặc tắt chương trình ưu đãi đã chọn.
   */
  async function toggle(id: string, isActive: boolean) {
    if (pending.current) return;
    pending.current = true;
    setSending(true);
    setMsg('');
    setActionError('');
    try {
      await api(`/admin/promotions/${encodeURIComponent(id)}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      setMsg(isActive ? 'Đã bật khuyến mãi.' : 'Đã tắt khuyến mãi.');
      await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  /**
   * Gửi dữ liệu tạo chương trình sau khi kiểm tra các trường biểu mẫu.
   */
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const title = String(values.get('title') ?? '').trim();
    const subtitle = String(values.get('subtitle') ?? '').trim();
    const link = String(values.get('link') ?? '').trim();
    const startsAt = new Date();
    const endsAt = new Date(`${String(values.get('endsAt') ?? '')}T00:00:00`);
    setMsg('');
    setActionError('');
    if (title.length < 3 || title.length > 120) {
      setActionError('Tiêu đề cần từ 3 đến 120 ký tự.');
      return;
    }
    if (link && !validPromotionLink(link)) {
      setActionError('Liên kết phải bắt đầu bằng một dấu / và không chứa khoảng trắng, dấu gạch chéo ngược hoặc ký tự điều khiển.');
      return;
    }
    if (!Number.isFinite(endsAt.getTime()) || endsAt <= startsAt) {
      setActionError('Ngày hết hạn phải sau thời điểm hiện tại.');
      return;
    }
    pending.current = true;
    setSending(true);
    try {
      await api('/admin/promotions', {
        method: 'POST',
        body: JSON.stringify({ title, description: String(values.get('description') ?? '').trim() || null, terms: String(values.get('terms') ?? '').trim() || null, voucherId: String(values.get('voucherId') ?? '') || null, ...(subtitle ? { subtitle } : {}), ...(link ? { link } : {}), startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }),
      });
      form.reset();
      setFormVersion(value => value + 1);
      setMsg('Đã tạo khuyến mãi.');
      await reload();
    } catch (error: unknown) {
      setActionError(errText(error));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <div className="mt-4 space-y-4" aria-busy={loading || sending}>
      <form className="admin-form" onSubmit={event => { void create(event); }}>
        <fieldset disabled={loading || sending} className="grid min-w-0 gap-4 rounded-2xl border border-ink/20 p-4 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Tạo khuyến mãi</legend>
          <label className="grid gap-1">Tiêu đề<input name="title" required minLength={3} maxLength={120} className="admin-input !w-full" /></label>
          <label className="grid gap-1">Mô tả ngắn (tùy chọn)<input name="subtitle" maxLength={2000} className="admin-input !w-full" /></label>
          <label className="grid gap-1">Liên kết sản phẩm của chương trình (tùy chọn)<input name="link" pattern="/.*" maxLength={2000} placeholder="/san-pham" className="admin-input !w-full" /></label>
          <label className="grid gap-1">Ngày hết hạn<input name="endsAt" type="date" required aria-describedby="promotion-date-help" className="admin-input !w-full" /></label>
          <PromotionDetailsFields key={formVersion} /><p id="promotion-date-help" className="text-sm sm:col-span-2">Bắt đầu ngay; hết hạn lúc 00:00 ngày đã chọn theo múi giờ trên máy.</p>
          <button type="submit" className="admin-button sm:col-span-2">{sending ? 'Đang xử lý…' : 'Tạo khuyến mãi'}</button>
        </fieldset>
      </form>
      {msg && <p role="status">{msg}</p>}
      {actionError && <p role="alert" className="text-berry">{actionError}</p>}
      {loading && <p role="status">Đang tải…</p>}
      {error && <p role="alert" className="text-berry">{error}</p>}
      {data && (items.length === 0 ? <p>Chưa có khuyến mãi.</p> : (
        <div className="admin-table-wrap" tabIndex={0} role="region" aria-label="Danh sách khuyến mãi, cuộn ngang để xem thêm">
          <table className="admin-table admin-cards">
            <caption className="sr-only">Các chương trình khuyến mãi</caption>
            <thead><tr>{['Tiêu đề', 'Liên kết', 'Hết hạn', 'Bật/Tắt'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{items.map(promotion => (
              <Fragment key={promotion.id}><tr>
                <th scope="row" data-label="Tiêu đề"><Link to={`/uu-dai/${encodeURIComponent(promotion.id)}`} className="block font-semibold underline underline-offset-4">{promotion.title}</Link><span className="block text-sm font-normal">{promotion.subtitle}</span></th>
                <td data-label="Liên kết">{promotion.link ? validPromotionLink(promotion.link)
                  ? <Link to={promotion.link} className="break-all underline underline-offset-4">{promotion.link}</Link>
                  : 'Liên kết không hợp lệ' : 'Không có liên kết'}</td>
                <td data-label="Hết hạn">{promotion.endsAt ? <time dateTime={promotion.endsAt}>{new Date(promotion.endsAt).toLocaleDateString('vi-VN')}</time> : 'Không giới hạn'}</td>
                <td data-label="Bật/Tắt"><label className="inline-flex min-h-11 items-center gap-2"><span>{promotion.isActive ? 'Đang bật' : 'Đã tắt'}</span><input type="checkbox" checked={promotion.isActive} disabled={loading || sending} onChange={event => { void toggle(promotion.id, event.target.checked); }} aria-label={`Bật hoặc tắt khuyến mãi ${promotion.title}`} className="h-5 w-5 accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" /></label></td>
              </tr><tr className="admin-detail-row"><td colSpan={4} data-label="Chỉnh sửa"><PromotionEdit promotion={promotion} onSaved={async () => { await reload(); setMsg('Đã cập nhật khuyến mãi.'); }} /></td></tr></Fragment>
            ))}</tbody>
          </table>
        </div>
      ))}
      <button type="button" disabled={loading || sending} onClick={() => { void reload(); }} className="admin-button">{loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại'}</button>
    </div>
  );
}

type AdminOrder = {
  id: string;
  code: string;
  createdAt: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  user: { email: string };
  total: number;
  status: string;
  paymentStatus: string;
  shippingStatus: string;
};

const orderFilters: [string, string][] = [
  ['', 'Tất cả'],
  ['status=PENDING_PAYMENT', 'Chờ thanh toán'],
  ['status=CONFIRMED', 'Đã xác nhận'],
  ['shippingStatus=PREPARING', 'Đang chuẩn bị'],
  ['shippingStatus=SHIPPING', 'Đang giao'],
  ['status=COMPLETED', 'Hoàn tất'],
  ['status=CANCELLED', 'Đã hủy'],
];

const orderStatusLabel: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán', CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn tất', CANCELLED: 'Đã hủy',
};
const paymentLabel: Record<string, string> = {
  UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán',
  FAILED: 'Thanh toán thất bại', EXPIRED: 'Hết hạn thanh toán',
};
const shippingLabel: Record<string, string> = {
  NOT_SHIPPED: 'Chưa giao', PREPARING: 'Đang chuẩn bị', SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao', RETURNED: 'Đã hoàn hàng',
};

type OrderDetail = Omit<AdminOrder, 'user'> & {
  user?: { email: string; fullName?: string };
  subtotal: number;
  discount: number;
  shippingFee: number;
  voucherCode: string | null;
  items: {
    id: string; productName: string; skuCode: string; color: string;
    quantity: number; unitPrice: number; lineTotal: number;
  }[];
  statusLogs: {
    id: string; field: string; fromValue: string; toValue: string;
    note: string | null; createdAt: string;
  }[];
  payments: { id: string; createdAt: string; amount: number; status: string; referenceCode: string }[];
};

const historyFields: Record<string, { label: string; values: Record<string, string> }> = {
  status: { label: 'Đơn hàng', values: orderStatusLabel },
  paymentStatus: { label: 'Thanh toán', values: paymentLabel },
  shippingStatus: { label: 'Giao hàng', values: shippingLabel },
};

type OrderAction = ['status' | 'shippingStatus', string, string];

/**
 * Chọn các bước trạng thái được phép hiển thị cho đơn đang xử lý.
 */
function nextSteps(order: Pick<AdminOrder, 'status' | 'paymentStatus' | 'shippingStatus'>): OrderAction[] {
  const steps: OrderAction[] = [];
  if (order.status === 'PENDING_PAYMENT' && order.paymentStatus === 'PAID') {
    steps.push(['status', 'CONFIRMED', 'Xác nhận đơn']);
  }
  if (order.status === 'CONFIRMED') {
    if (order.shippingStatus === 'NOT_SHIPPED') steps.push(['shippingStatus', 'PREPARING', 'Bắt đầu chuẩn bị']);
    if (order.shippingStatus === 'PREPARING') steps.push(['shippingStatus', 'SHIPPING', 'Giao cho vận chuyển']);
    if (order.shippingStatus === 'SHIPPING') {
      steps.push(['shippingStatus', 'DELIVERED', 'Đã giao'], ['shippingStatus', 'RETURNED', 'Hoàn hàng']);
    }
  }
  const canCancel = (order.status === 'PENDING_PAYMENT' && ['UNPAID', 'PAID'].includes(order.paymentStatus))
    || (order.status === 'CONFIRMED' && order.paymentStatus === 'PAID'
      && ['NOT_SHIPPED', 'PREPARING'].includes(order.shippingStatus));
  if (canCancel) steps.push(['status', 'CANCELLED', 'Hủy đơn']);
  return steps;
}

/**
 * Hiển thị dòng hàng, thanh toán và thao tác cập nhật trạng thái đơn.
 */
function OrderDetailPanel({ id, onChanged }: { id: string; onChanged: () => Promise<void> }) {
  // Khởi tạo riêng theo ID: phản hồi của đơn đã đóng không thể ghi đè đơn mới.
  const { data: detail, error, loading, reload } = useLoad<OrderDetail>(`/admin/orders/${encodeURIComponent(id)}`);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState('');
  const locked = useRef(false);

  /**
   * Gửi trạng thái đích cùng trạng thái kỳ vọng để máy chủ phát hiện cập nhật đồng thời.
   */
  async function move(field: OrderAction[0], to: string) {
    if (locked.current || !detail) return;
    if (to === 'CANCELLED' && !window.confirm(detail.paymentStatus === 'PAID'
      ? 'Hủy đơn này? Đơn đã thanh toán, cần xử lý hoàn tiền thủ công.' : 'Hủy đơn này?')) return;
    locked.current = true;
    setSending(true);
    setActionError('');
    try {
      await api(`/admin/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH', body: JSON.stringify({ field, to }),
      });
    } catch (error: unknown) {
      setActionError(errText(error));
      // Lấy trạng thái mới nếu đơn đã bị người khác cập nhật (409/422).
      await reload();
      locked.current = false;
      setSending(false);
      return;
    }
    await reload();
    await onChanged();
    locked.current = false;
    setSending(false);
  }

  if (loading) return <p role="status">Đang tải chi tiết…</p>;
  if (error) return <div><p role="alert" className="mb-3 text-red-700">{error}</p><button type="button" className="admin-button" onClick={() => { void reload(); }}>Thử lại chi tiết</button></div>;
  if (!detail) return null;

  return (
    <div className="admin-detail grid w-[min(100%,calc(100vw-5rem))] gap-6 break-words lg:w-full lg:grid-cols-3" aria-label={`Chi tiết đơn ${detail.code}`}>
      <section className="min-w-0 space-y-2">
        <h2 className="text-lg font-bold">Giao đến</h2>
        <p className="font-semibold">{detail.recipientName}</p>
        <a className="inline-flex min-h-11 items-center underline" href={`tel:${detail.recipientPhone}`}>{detail.recipientPhone}</a>
        <p className="whitespace-pre-wrap">{detail.address}</p>
        <h3 className="pt-3 font-bold">Thao tác</h3>
        {actionError && <p role="alert" className="text-red-700">{actionError}</p>}
        <div className="admin-actions flex flex-wrap gap-2" aria-busy={sending}>
          {nextSteps(detail).map(([field, to, label]) => (
            <button key={`${field}-${to}`} type="button" className="admin-button" disabled={sending}
              onClick={() => { void move(field, to); }}>{label}</button>
          ))}
        </div>
        {sending && <p role="status">Đang cập nhật…</p>}
        {nextSteps(detail).length === 0 && <p>Không có thao tác chuyển trạng thái phù hợp.</p>}
      </section>
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-bold">Món hàng</h2>
        {detail.items.length === 0 ? <p>Không có món hàng.</p> : (
          <ul className="space-y-3">{detail.items.map(item => (
            <li key={item.id} className="border-b border-leaf pb-3">
              <p className="font-semibold">{item.productName}</p>
              <p>Mã SKU: {item.skuCode}</p>
              <p>Màu: {item.color || 'Không có thông tin màu'}</p>
              <p>{item.quantity} × {formatPrice(item.unitPrice)}</p>
              <p>Thành tiền: {formatPrice(item.lineTotal)}</p>
            </li>
          ))}</ul>
        )}
        <dl className="space-y-2">
          <div className="flex flex-wrap justify-between gap-2"><dt>Tạm tính</dt><dd>{formatPrice(detail.subtotal)}</dd></div>
          {detail.discount > 0 && <div className="flex flex-wrap justify-between gap-2"><dt>Giảm giá{detail.voucherCode ? ` (${detail.voucherCode})` : ''}</dt><dd>−{formatPrice(detail.discount)}</dd></div>}
          <div className="flex flex-wrap justify-between gap-2"><dt>Phí giao hàng</dt><dd>{formatPrice(detail.shippingFee)}</dd></div>
          <div className="flex flex-wrap justify-between gap-2 font-bold"><dt>Tổng thanh toán</dt><dd>{formatPrice(detail.total)}</dd></div>
        </dl>
      </section>
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-bold">Lịch sử trạng thái</h2>
        {detail.statusLogs.length === 0 ? <p>Chưa có lịch sử thay đổi trạng thái.</p> : (
          <ol className="space-y-4">{detail.statusLogs.map(log => {
            const field = historyFields[log.field];
            return (
              <li key={log.id} className="border-b border-leaf pb-3">
                <p className="font-semibold">{field?.label ?? 'Trạng thái'}: {field?.values[log.fromValue] ?? 'Chưa xác định'} → {field?.values[log.toValue] ?? 'Chưa xác định'}</p>
                <time className="block text-sm" dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString('vi-VN')}</time>
                {log.note && <p className="mt-1 whitespace-pre-wrap">{log.note === 'migrated:legacy' ? 'Lịch sử được chuyển đổi từ dữ liệu cũ.' : log.note}</p>}
              </li>
            );
          })}</ol>
        )}
      </section>
      <section className="min-w-0 space-y-3 lg:col-span-3">
        <h2 className="text-lg font-bold">Giao dịch thanh toán</h2>
        {detail.payments.length === 0 ? <p>Chưa có giao dịch thanh toán.</p> : <div className="admin-table-wrap"><table className="admin-table admin-cards"><caption className="sr-only">Giao dịch thanh toán của đơn {detail.code}</caption><thead><tr><th scope="col">Thời điểm</th><th scope="col">Số tiền</th><th scope="col">Trạng thái</th><th scope="col">Mã tham chiếu</th></tr></thead><tbody>{detail.payments.map(payment => <tr key={payment.id}><td data-label="Thời điểm"><time dateTime={payment.createdAt}>{new Date(payment.createdAt).toLocaleString('vi-VN')}</time></td><td data-label="Số tiền">{formatPrice(payment.amount)}</td><td data-label="Trạng thái">{paymentLabel[payment.status] ?? payment.status}</td><td data-label="Mã tham chiếu" className="break-all">{payment.referenceCode}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}

/**
 * Hiển thị điều hướng trang theo tổng số bản ghi.
 */
function Pager({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (page: number) => void }) {
  const last = Math.max(1, Math.ceil(total / size));
  if (last === 1) return null;

  return (
    <nav className="admin-pager flex flex-wrap items-center gap-3" aria-label="Phân trang">
      <button type="button" className="admin-button" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹ Trước</button>
      <span>Trang {page}/{last} · {total} mục</span>
      <button type="button" className="admin-button" disabled={page >= last} onClick={() => onPage(page + 1)}>Sau ›</button>
    </nav>
  );
}

/**
 * Quản lý nội dung ô tìm kiếm và thao tác xác nhận bộ lọc.
 */
function SearchBox({ label, placeholder, maxLength, onSearch }: { label: string; placeholder: string; maxLength: number; onSearch: (value: string) => void }) {
  const [value, setValue] = useState('');

  /**
   * Áp dụng từ khóa đang nhập vào danh sách quản trị.
   */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(value);
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <label className="grid min-w-0 flex-1 gap-2">
        <span className="font-semibold">{label}</span>
        <input type="search" value={value} className="admin-input !w-full" maxLength={maxLength}
          placeholder={placeholder} onChange={event => setValue(event.target.value)} />
      </label>
      <button type="submit" className="admin-button">Tìm</button>
    </form>
  );
}

/**
 * Kết hợp bộ lọc, phân trang và vùng chi tiết khi quản lý đơn.
 */
function Orders() {
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [dates, setDates] = useState({ from: '', to: '' });
  const [dateError, setDateError] = useState('');
  const query = new URLSearchParams(filter);
  if (q.trim()) query.set('q', q.trim());
  if (dates.from) query.set('from', `${dates.from}T00:00:00+07:00`);
  if (dates.to) query.set('to', `${dates.to}T23:59:59.999+07:00`);
  if (page > 1) query.set('page', String(page));
  const { data, loading, error, reload } = useLoad<{
    items: AdminOrder[]; total: number; page: number; pageSize: number; totalPages: number;
  }>(`/admin/orders?${query}`);

  return (
    <div className="mt-6 space-y-4" aria-busy={loading}>
      <div className="chips admin-chips flex flex-wrap gap-2" aria-label="Lọc đơn hàng">
        {orderFilters.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value}
            className="admin-button"
            style={filter === value ? { background: 'var(--color-ink)', color: 'var(--color-paper)' } : undefined}
            onClick={() => { setFilter(value); setPage(1); setOpenedId(null); }}>
            {label}
          </button>
        ))}
      </div>
      <SearchBox label="Tìm theo mã đơn, tên người nhận hoặc email" placeholder="Mã đơn, tên người nhận, email" maxLength={200} onSearch={value => {
        setQ(value.trim().replace(/^#/, ''));
        setPage(1);
        setOpenedId(null);
      }} />
      <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const from = String(values.get('from') ?? '');
        const to = String(values.get('to') ?? '');
        if (from && to && from > to) { setDateError('Ngày bắt đầu không được sau ngày kết thúc.'); return; }
        setDateError('');
        setDates({ from, to });
        setPage(1);
        setOpenedId(null);
      }}>
        <label className="grid max-w-full gap-2 font-semibold">Từ ngày<input className="admin-input !w-44 max-w-full" type="date" name="from" /></label>
        <label className="grid max-w-full gap-2 font-semibold">Đến ngày<input className="admin-input !w-44 max-w-full" type="date" name="to" /></label>
        <button type="submit" className="admin-button">Lọc ngày</button>
        {dateError && <p role="alert" className="w-full text-berry">{dateError}</p>}
      </form>
      {loading && <p role="status">Đang tải đơn hàng…</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!loading && !error && data && (
        <>
          <p role="status">Tổng số: {data.total} đơn hàng. Trang {data.page}{data.totalPages > 0 ? ` / ${data.totalPages}` : ''}.</p>
          {data.items.length === 0 ? <p className="shop-muted">Không có đơn phù hợp.</p> : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-cards">
                <caption className="sr-only">Danh sách đơn hàng</caption>
                <thead><tr>{['Mã đơn', 'Khách hàng', 'Tổng tiền', 'Trạng thái đơn', 'Thanh toán', 'Giao hàng', 'Thao tác'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
                <tbody>{data.items.map(order => (
                  <Fragment key={order.id}>
                    <tr>
                      <th scope="row" data-label="Mã đơn"><span className="block" title={order.code}>#{order.code.slice(0, 8)}</span><time className="block text-sm font-normal" dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString('vi-VN')}</time></th>
                      <td data-label="Khách hàng"><span><span className="block">{order.recipientName}</span><span className="block break-all">{order.user.email}</span></span></td>
                      <td data-label="Tổng tiền">{formatPrice(order.total)}</td>
                      <td data-label="Trạng thái đơn">{orderStatusLabel[order.status] ?? 'Chưa xác định'}</td>
                      <td data-label="Thanh toán">{paymentLabel[order.paymentStatus] ?? 'Chưa xác định'}</td>
                      <td data-label="Giao hàng">{shippingLabel[order.shippingStatus] ?? 'Chưa xác định'}</td>
                      <td data-label="Thao tác"><button type="button" className="admin-button" aria-expanded={openedId === order.id} aria-controls={`order-${order.id}`} aria-label={`${openedId === order.id ? 'Đóng' : 'Xử lý'} đơn ${order.code}`} onClick={() => setOpenedId(openedId === order.id ? null : order.id)}>{openedId === order.id ? 'Đóng' : 'Xử lý'}</button></td>
                    </tr>
                    {openedId === order.id && <tr id={`order-${order.id}`} className="admin-detail-row"><td data-label="Chi tiết đơn hàng" colSpan={7}><OrderDetailPanel key={order.id} id={order.id} onChanged={async () => { setMessage('Đã cập nhật trạng thái đơn hàng.'); await reload(); }} /></td></tr>}
                  </Fragment>
                ))}</tbody>
              </table>
            </div>
          )}
          <Pager page={data.page} total={data.total} size={10} onPage={nextPage => { setPage(nextPage); setOpenedId(null); }} />
        </>
      )}
      <button type="button" className="admin-button" disabled={loading} onClick={() => { void reload(); }}>{loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại'}</button>
    </div>
  );
}

type Rule = {
  scenario: string;
  useType: string;
  essential: boolean;
  mode: 'shared' | 'per_person';
  perPerson: number;
  unit: string;
};

type RuleSetHeader = {
  id: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  note: string | null;
  ruleCount: number;
  publishedAt: string | null;
};

const ruleSetStatus = { DRAFT: 'Nháp', PUBLISHED: 'Đang dùng', ARCHIVED: 'Lưu trữ' };
const ruleScenarios: Record<string, string> = { PICNIC: 'Dã ngoại', DATE: 'Hẹn hò', BEACH: 'Đi biển' };

/**
 * Hiển thị chi tiết phiên bản quy tắc, sửa bản nháp và phát hành khi được phép.
 */
function RuleSetDetail({ id, onPublished }: { id: string; onPublished: () => Promise<void> }) {
  const { data: current, loading, error, reload } = useLoad<RuleSetHeader & { rules: Rule[]; logs: { id: string; actorId: string; action: string; diff: unknown; createdAt: string }[] }>(
    `/admin/rulesets/${encodeURIComponent(id)}`,
  );
  const [editedRules, setEditedRules] = useState<Rule[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const saveLock = useRef(false);
  const rules = editedRules ?? current?.rules ?? [];

  /**
   * Chuyển quy tắc sang dạng có thể chỉnh trong biểu mẫu bản nháp.
   */
  function edit(index: number, patch: Partial<Rule>) {
    if (current?.status !== 'DRAFT' || saveLock.current) return;
    setEditedRules(previous => (previous ?? current.rules).map((rule, i) => i === index ? { ...rule, ...patch } : rule));
    setDirty(true);
    setMessage('');
    setSaveError('');
  }

  /**
   * Kiểm tra dữ liệu quy tắc rồi gửi cập nhật kèm thông tin phiên bản kỳ vọng.
   */
  async function save() {
    if (current?.status !== 'DRAFT' || saveLock.current) return;
    if (rules.some(rule => !Number.isInteger(rule.perPerson) || rule.perPerson < 1)) {
      setSaveError('Định mức phải là số nguyên lớn hơn hoặc bằng 1.');
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setMessage('');
    setSaveError('');
    try {
      await api(`/admin/rulesets/${encodeURIComponent(id)}`, {
        method: 'PATCH', body: JSON.stringify({ rules }),
      });
      setMessage('Đã lưu bản nháp.');
      setDirty(false);
      setEditedRules(null);
      await reload();
    } catch (error: unknown) {
      const body = (error as { body?: { errors?: { path: string; message: string }[] } } | null)?.body;
      setSaveError([errText(error), ...(Array.isArray(body?.errors) ? body.errors.map(item => `${item.path}: ${item.message}`) : [])].join('\n'));
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  /**
   * Gửi yêu cầu phát hành bản nháp và tải lại trạng thái phiên bản.
   */
  async function publish() {
    if (current?.status !== 'DRAFT' || saveLock.current || dirty) return;
    if (!window.confirm(`Phát hành phiên bản ${current.version}? Lượt tạo bộ tiếp theo sẽ dùng bản này.`)) return;
    saveLock.current = true;
    setPublishing(true);
    setMessage('');
    setSaveError('');
    try {
      await api(`/admin/rulesets/${encodeURIComponent(id)}/publish`, { method: 'POST' });
    } catch (error: unknown) {
      const body = (error as { body?: { errors?: { path: string; message: string }[] } } | null)?.body;
      setSaveError([errText(error), ...(Array.isArray(body?.errors) ? body.errors.map(item => `${item.path}: ${item.message}`) : [])].join('\n'));
      saveLock.current = false;
      setPublishing(false);
      return;
    }
    // Tải lại cả chi tiết và nhãn để nhận trạng thái do máy chủ quyết định.
    await reload();
    await onPublished();
    saveLock.current = false;
    setPublishing(false);
  }

  if (loading) return <p role="status">Đang tải chi tiết phiên bản…</p>;
  if (error) return <div><p role="alert" className="text-red-700">{error}</p><button type="button" className="admin-button" onClick={() => { void reload(); }}>Thử lại chi tiết</button></div>;
  if (!current) return null;

  return (
    <section className="space-y-3" aria-label={`Chi tiết quy tắc phiên bản ${current.version}`}>
      <h2 className="text-lg font-bold">Phiên bản v{current.version} · {ruleSetStatus[current.status]}{current.status !== 'DRAFT' && ' (chỉ xem)'}</h2>
      {current.note && <p className="whitespace-pre-wrap">{current.note}</p>}
      <p>{current.ruleCount} quy tắc{current.publishedAt && ` · Phát hành: ${new Date(current.publishedAt).toLocaleString('vi-VN')}`}</p>
      {message && <p role="status">{message}</p>}
      {saveError && <p role="alert" className="whitespace-pre-wrap text-red-700">{saveError}</p>}
      {rules.length === 0 ? <p>Phiên bản này chưa có quy tắc.</p> : (
        <div className="admin-table-wrap">
          <table className="admin-table admin-cards">
            <caption className="sr-only">Định mức của phiên bản v{current.version}</caption>
            <thead><tr>{['Chuyến đi', 'Hạng mục', 'Cách tính', 'Định mức / người', 'Thiết yếu'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{rules.map((rule, index) => (
              <tr key={`${rule.scenario}-${rule.useType}-${index}`}>
                <td data-label="Chuyến đi">{ruleScenarios[rule.scenario] ?? rule.scenario}</td>
                <th scope="row" data-label="Hạng mục">{rule.useType}{rule.unit && ` (${rule.unit})`}</th>
                <td data-label="Cách tính">{rule.mode === 'shared' ? 'Dùng chung' : 'Cá nhân'}</td>
                <td data-label="Định mức / người"><input type="number" className="admin-input" min={1} step={1}
                  aria-label={`Định mức dòng ${index + 1}: ${rule.useType}`}
                  value={rule.perPerson} disabled={current.status !== 'DRAFT' || saving || publishing}
                  onChange={event => edit(index, { perPerson: Number(event.target.value) })} /></td>
                <td data-label="Thiết yếu"><label className="inline-flex min-h-11 items-center gap-2">
                  <input type="checkbox" checked={rule.essential} disabled={current.status !== 'DRAFT' || saving || publishing}
                    aria-label={`Thiết yếu dòng ${index + 1}: ${rule.useType}`}
                    onChange={event => edit(index, { essential: event.target.checked })} />
                  {rule.essential ? 'Thiết yếu' : 'Tùy chọn'}
                </label></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {current.status === 'DRAFT' && <>
        {dirty && <p id={`save-before-publish-${id}`}>Bạn có thay đổi chưa lưu. Hãy lưu nháp trước khi phát hành.</p>}
        <div className="admin-actions flex flex-wrap gap-3">
          <button type="button" className="admin-button" disabled={saving || publishing}
            onClick={() => { void save(); }}>{saving ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <button type="button" className="catalog-button cta-glow" disabled={saving || publishing || dirty}
            aria-describedby={dirty ? `save-before-publish-${id}` : undefined}
            onClick={() => { void publish(); }}>{publishing ? 'Đang phát hành…' : 'Phát hành'}</button>
        </div>
      </>}
      <section aria-labelledby={`rule-logs-${id}`} className="space-y-3 border-t border-leaf pt-4">
        <h3 id={`rule-logs-${id}`} className="text-lg font-bold">Nhật ký thay đổi</h3>
        {current.logs.length === 0 ? <p>Chưa có lịch sử thay đổi.</p> : <ol className="space-y-4">{current.logs.map(log => <li key={log.id} className="border-b border-leaf pb-3"><p className="font-semibold">{{ CREATE_DRAFT: 'Tạo bản nháp', UPDATE: 'Cập nhật quy tắc', PUBLISH: 'Phát hành' }[log.action] ?? log.action}</p><p>Người thực hiện (ID): <span className="break-all">{log.actorId}</span></p><time dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString('vi-VN')}</time>{log.diff != null && <details className="mt-2"><summary className="cursor-pointer font-semibold">Xem nội dung thay đổi</summary><pre className="mt-2 max-w-full overflow-x-auto whitespace-pre-wrap break-words text-sm">{JSON.stringify(log.diff, null, 2)}</pre></details>}</li>)}</ol>}
      </section>
    </section>
  );
}

/**
 * Liệt kê các phiên bản quy tắc và điều phối tạo bản nháp mới.
 */
function RuleSets() {
  const { data, error, loading, reload } = useLoad<RuleSetHeader[]>('/admin/rulesets');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [publishMessage, setPublishMessage] = useState('');
  const createLock = useRef(false);

  /**
   * Tạo bản nháp từ nội dung được chọn để phát triển phiên bản kế tiếp.
   */
  async function newDraft() {
    if (createLock.current) return;
    createLock.current = true;
    setCreating(true);
    setCreateError('');
    try {
      const draft = await api<{ id: string }>('/admin/rulesets', {
        method: 'POST', body: JSON.stringify({ note: 'Bản nháp mới' }),
      });
      setSelectedId(draft.id);
      await reload();
    } catch (error: unknown) {
      setCreateError(errText(error));
    } finally {
      createLock.current = false;
      setCreating(false);
    }
  }

  return (
    <div className="mt-6 space-y-4" aria-busy={loading}>
      <div className="admin-actions">
        <button type="button" className="admin-button" disabled={creating || loading || !data?.some(ruleSet => ruleSet.status === 'PUBLISHED')}
          onClick={() => { void newDraft(); }}>{creating ? 'Đang tạo bản nháp…' : 'Tạo bản nháp từ bản đang dùng'}</button>
      </div>
      {createError && <p role="alert" className="text-red-700">{createError}</p>}
      {publishMessage && <p role="status">{publishMessage}</p>}
      {loading && <p role="status">Đang tải phiên bản quy tắc…</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!loading && !error && data && (data.length === 0 ? <p>Chưa có phiên bản quy tắc.</p> : (
        <>
          <div className="chips admin-chips flex flex-wrap gap-2" aria-label="Chọn phiên bản quy tắc">
            {data.map(ruleSet => (
              <button key={ruleSet.id} type="button" className="admin-button"
                aria-pressed={selectedId === ruleSet.id}
                style={selectedId === ruleSet.id ? { background: 'var(--color-ink)', color: 'var(--color-paper)' } : undefined}
                onClick={() => { setSelectedId(ruleSet.id); setPublishMessage(''); }}>
                v{ruleSet.version} · {ruleSetStatus[ruleSet.status]}
              </button>
            ))}
          </div>
          {selectedId && data.some(ruleSet => ruleSet.id === selectedId)
            ? <RuleSetDetail key={selectedId} id={selectedId} onPublished={async () => {
              setPublishMessage('Đã phát hành.');
              await reload();
            }} />
            : <p>Chọn một phiên bản để xem chi tiết quy tắc.</p>}
        </>
      ))}
      <button type="button" className="admin-button" disabled={loading} onClick={() => { void reload(); }}>
        {loading ? 'Đang tải…' : error ? 'Thử lại' : 'Tải lại danh sách'}
      </button>
    </div>
  );
}

type AdminReview = { id: string; productId: string; rating: number; comment: string | null; createdAt: string; user: { fullName: string } };

/**
 * Tải và hiển thị đánh giá sản phẩm cho quản trị viên.
 */
function Reviews() {
  const { data, error, loading, reload } = useLoad<AdminReview[]>('/admin/reviews');
  const { data: products } = useLoad<AdminProduct[]>('/admin/products');
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const locked = useRef(false);

  /**
   * Xác nhận và gửi yêu cầu xóa đánh giá, sau đó làm mới danh sách.
   */
  async function remove(review: AdminReview) {
    if (locked.current || !window.confirm('Xóa đánh giá này? Thao tác không thể hoàn tác.')) return;
    locked.current = true; setDeleting(true); setMessage(''); setActionError('');
    try {
      await api(`/admin/reviews/${encodeURIComponent(review.id)}`, { method: 'DELETE' });
      await reload();
      setMessage('Đã xóa đánh giá.');
    } catch (err: unknown) { setActionError(errText(err)); }
    finally { locked.current = false; setDeleting(false); }
  }

  return <div className="mt-6 space-y-4" aria-busy={loading || deleting}>
    {loading && <p role="status">Đang tải đánh giá…</p>}{error && <p role="alert" className="text-berry">{error}</p>}{actionError && <p role="alert" className="text-berry">{actionError}</p>}{message && <p role="status">{message}</p>}
    {data && (data.length === 0 ? <p>Chưa có đánh giá.</p> : <div className="admin-table-wrap"><table className="admin-table admin-cards"><caption className="sr-only">Đánh giá mới nhất</caption><thead><tr>{['Sản phẩm', 'Số sao', 'Nội dung', 'Người viết', 'Ngày', 'Thao tác'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{data.map(review => <tr key={review.id}><th scope="row" data-label="Sản phẩm">{products?.find(product => product.id === review.productId)?.name ?? `Mã sản phẩm: ${review.productId}`}</th><td data-label="Số sao">{review.rating}/5</td><td data-label="Nội dung" className="whitespace-pre-wrap break-words">{review.comment || 'Không có nội dung'}</td><td data-label="Người viết">{review.user?.fullName || 'Chưa có thông tin'}</td><td data-label="Ngày"><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleString('vi-VN')}</time></td><td data-label="Thao tác"><button className="admin-button" type="button" disabled={deleting} onClick={() => { void remove(review); }} aria-label={`Xóa đánh giá ${review.id}`}>Xóa</button></td></tr>)}</tbody></table></div>)}
    <button type="button" className="admin-button" disabled={loading || deleting} onClick={() => { void reload(); }}>{error ? 'Thử lại' : 'Tải lại'}</button>
  </div>;
}

/**
 * Kiểm tra vai trò quản trị và chọn vùng nội dung theo điều hướng.
 */
export default function AdminPage() {
  const { user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const [section, title] = sections.find(([key]) => key === params.get('muc')) ?? sections[0];

  if (loading) {
    return (
      <main className="admin-page">
        <h1 className="text-3xl font-extrabold">Quản trị</h1>
        <p role="status" className="mt-4">Đang tải…</p>
      </main>
    );
  }

  // Chỉ khởi tạo nội dung quản trị sau khi xác nhận quyền.
  if (user?.role !== 'ADMIN') {
    return (
      <main className="admin-page">
        <h1 className="text-3xl font-extrabold">Khu quản trị</h1>
        <p className="my-6">Chỉ tài khoản quản trị mới truy cập được trang này.</p>
        <Link className="catalog-button inline-flex min-h-11 items-center rounded-full bg-berry px-6 py-3 font-semibold text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" to="/dang-nhap?next=%2Fadmin">
          Đăng nhập
        </Link>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-layout">
        <nav className="admin-nav" aria-label="Mục quản trị">
          {sections.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={section === key ? 'page' : undefined}
              onClick={() => setParams({ muc: key })}
              className="admin-nav-button"
            >
              {label}
            </button>
          ))}
        </nav>
        <section className="admin-main" aria-labelledby="admin-section-title">
          <h1 id="admin-section-title" className="text-3xl font-extrabold">{title}</h1>
          {section === 'lich-su-ai' ? <AiHistoryPanel admin /> : section === 'don-hang'
            ? <Orders />
            : section === 'san-pham'
            ? <Products />
            : section === 'tai-khoan'
              ? <Users />
              : section === 'voucher'
                ? <Vouchers />
                : section === 'khuyen-mai'
                  ? <Promotions />
                  : section === 'danh-gia'
                    ? <Reviews />
                  : section === 'quy-tac'
                    ? <RuleSets />
                    : <Dashboard />}
        </section>
      </div>
    </main>
  );
}

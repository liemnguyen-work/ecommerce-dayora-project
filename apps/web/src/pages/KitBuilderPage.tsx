import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import './kit-builder.css';
import { api } from '../lib/api';
import KitAiPrompt, { type AiParse } from '../components/KitAiPrompt';

interface KitLine { essential: boolean; ruleId: string; useType: string; reason: string; quantity: number; lineTotal: number; sku: { id: string; code: string; product?: { name: string } } | null }
interface Kit { complete: boolean; ruleSetVersion: number; lines: KitLine[]; subtotal: number; shippingFee: number; total: number; overBudget: boolean; overBy: number; warnings: string[] }
interface KitOption { id: string; code: string; name: string; price: number; capacityPeople: number | null; unit: string; unitQty: number; availableStock: number }

type Scenario = 'PICNIC' | 'DATE' | 'BEACH';
const scenarios: [Scenario, string, string][] = [
  ['PICNIC', 'Picnic ăn nhẹ', '/home/trip-picnic.jpg'],
  ['DATE', 'Hẹn hò buổi chiều', '/home/trip-date.jpg'],
  ['BEACH', 'Đi biển trong ngày', '/home/trip-beach.jpg'],
];
const ownedOptions = [
  { name: 'Thảm picnic', icon: '▦', detail: 'Chỗ ngồi cho cả nhóm' },
  { name: 'Bình nước', icon: '◒', detail: 'Nước uống cá nhân' },
  { name: 'Hộp đựng thức ăn', icon: '▣', detail: 'Đựng đồ ăn mang theo' },
  { name: 'Ly hoặc cốc', icon: '◡', detail: 'Dùng cho đồ uống' },
  { name: 'Dụng cụ ăn uống', icon: '✳', detail: 'Muỗng, nĩa hoặc đũa' },
];
const ownedTypes: Record<string, string> = { 'Thảm picnic': 'seating', 'Bình nước': 'drink_personal', 'Hộp đựng thức ăn': 'food_container', 'Ly hoặc cốc': 'drink_cup', 'Dụng cụ ăn uống': 'utensils' };
const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const PENDING_KIT = 'dayora:pending-kit';

export default function KitBuilderPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useAuth();
  const initialPeople = Number(params.get('people'));
  const initialBudget = params.get('budget') ?? '';
  const [scenario, setScenario] = useState<Scenario>(scenarios.find(([id]) => id === params.get('scenario'))?.[0] ?? 'PICNIC');
  const [people, setPeople] = useState(Number.isInteger(initialPeople) && initialPeople >= 1 && initialPeople <= 8 ? initialPeople : 2);
  const [peopleDraft, setPeopleDraft] = useState(String(Number.isInteger(initialPeople) && initialPeople >= 1 && initialPeople <= 8 ? initialPeople : 2));
  const [budget, setBudget] = useState(/^\d+$/.test(initialBudget) ? initialBudget : '');
  const initialSeatingCapacity = Number(params.get('ownedSeatingCapacity'));
  const [owned, setOwned] = useState<string[]>(Number.isInteger(initialSeatingCapacity) && initialSeatingCapacity >= 1 && initialSeatingCapacity <= 99 ? ['Thảm picnic'] : []);
  const [ownedQuantities, setOwnedQuantities] = useState<Record<string, string>>({ 'Thảm picnic': '1' });
  const [seatingCapacity, setSeatingCapacity] = useState(Number.isInteger(initialSeatingCapacity) && initialSeatingCapacity >= 1 && initialSeatingCapacity <= 99 ? String(initialSeatingCapacity) : '');
  const [kit, setKit] = useState<Kit | null>(null);
  const [buildError, setBuildError] = useState('');
  const [building, setBuilding] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const pendingStarted = useRef(false);
  const [pendingMessage, setPendingMessage] = useState('');
  const [pendingRetry, setPendingRetry] = useState(0);
  useEffect(() => {
    if (loading || !user || pendingStarted.current) return;
    let raw: string | null;
    try { raw = sessionStorage.getItem(PENDING_KIT); }
    catch { queueMicrotask(() => setPendingMessage('Không thể đọc bộ đã lưu trên trình duyệt.')); return; }
    if (!raw) return;
    let payload: { items: { skuId: string; quantity: number }[]; ruleSetVersion?: number };
    try {
      payload = JSON.parse(raw);
      if (!Array.isArray(payload.items) || !payload.items.length || (payload.ruleSetVersion !== undefined && !Number.isInteger(payload.ruleSetVersion)) ||
          !payload.items.every((item) => typeof item.skuId === 'string' && item.skuId && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99)) throw new Error();
    } catch { queueMicrotask(() => setPendingMessage('Bộ đã lưu không hợp lệ. Vui lòng tạo lại bộ.')); return; }
    pendingStarted.current = true;
    api('/cart/items/bulk', { method: 'POST', body: JSON.stringify(payload) }).then(() => {
      sessionStorage.removeItem(PENDING_KIT);
      navigate('/gio-hang', { replace: true });
    }).catch((error: unknown) => {
      pendingStarted.current = false;
      setPendingMessage(error instanceof Error ? error.message : 'Không thể thêm bộ vào giỏ. Vui lòng thử lại.');
    });
  }, [loading, user, navigate, pendingRetry]);
  const [actionError, setActionError] = useState('');
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});
  const [pendingRaise, setPendingRaise] = useState<{ ruleId: string; change: { ruleId: string; skuId?: string; quantity?: number }; overBy: number; kit: Kit } | null>(null);
  function clearLineError(ruleId: string) {
    setLineErrors((previous) => { const next = { ...previous }; delete next[ruleId]; return next; });
  }
  function showAdjustmentError(error: unknown, fallback: string, targetRuleId: string) {
    const message = error instanceof Error ? error.message : fallback;
    const body = typeof error === 'object' && error !== null && 'body' in error ? error.body : null;
    const ruleId = typeof body === 'object' && body !== null && 'ruleId' in body && typeof body.ruleId === 'string' ? body.ruleId : targetRuleId;
    setLineErrors((previous) => ({ ...previous, [ruleId]: message }));
  }
  function snapshotLines(lines: KitLine[]) {
    return lines.map((item) => ({ ruleId: item.ruleId, selected: Boolean(item.sku), ...(item.sku ? { skuId: item.sku.id, quantity: item.quantity } : {}) }));
  }
  const [options, setOptions] = useState<Record<string, KitOption[]>>({});
  const [loadingOptions, setLoadingOptions] = useState<string | null>(null);
  async function loadOptions(line: KitLine) {
    if (!kitInput) return;
    setActionError('');
    setLoadingOptions(line.ruleId);
    try {
      const query = new URLSearchParams({ scenario: kitInput.scenario, ruleId: line.ruleId });
      const result = await api<KitOption[] | { items: KitOption[] }>('/kits/options?' + query.toString());
      setOptions({ [line.ruleId]: Array.isArray(result) ? result : result.items });
    } catch (error) { setActionError(error instanceof Error ? error.message : 'Không thể tải lựa chọn.'); }
    finally { setLoadingOptions(null); }
  }
  async function chooseSku(line: KitLine, skuId: string) {
    if (!kit || !kitInput || adjusting) return;
    setAdjusting(true);
    setPendingRaise(null);
    setActionError('');
    try {
      const lines = snapshotLines(kit.lines);
      setKit(await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify({ ...kitInput, lines, change: { ruleId: line.ruleId, skuId } }) }));
      clearLineError(line.ruleId);
      setOptions((previous) => { const next = { ...previous }; delete next[line.ruleId]; return next; });
    } catch (error) { showAdjustmentError(error, 'Kh\u00f4ng th\u1ec3 \u0111\u1ed5i m\u00f3n.', line.ruleId); rememberRaise(error, line.ruleId, { ruleId: line.ruleId, skuId }, kit); }
    finally { setAdjusting(false); }
  }
  const [kitInput, setKitInput] = useState<{ scenario: Scenario; people: number; budget?: number; owned: { useType: string; quantity: number; capacityPeople?: number }[] } | null>(null);
  async function adjustLine(target: KitLine, selected: boolean, quantity: number) {
    if (!kit || !kitInput || adjusting) return;
    setAdjusting(true);
    setPendingRaise(null);
    setActionError('');
    try {
      const lines = snapshotLines(kit.lines);
      const body = selected
        ? { ...kitInput, lines, change: { ruleId: target.ruleId, quantity } }
        : { ...kitInput, lines: lines.map((line) => line.ruleId === target.ruleId ? { ...line, selected: false } : line) };
      setKit(await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify(body) }));
      clearLineError(target.ruleId);
    } catch (error) {
      showAdjustmentError(error, 'Kh\u00f4ng th\u1ec3 c\u1eadp nh\u1eadt b\u1ed9.', target.ruleId);
      if (selected) rememberRaise(error, target.ruleId, { ruleId: target.ruleId, quantity }, kit);
    } finally {
      setAdjusting(false);
    }
  }
  function rememberRaise(error: unknown, ruleId: string, change: { ruleId: string; skuId?: string; quantity?: number }, snapshot: Kit) {
    const body = typeof error === 'object' && error !== null && 'body' in error ? error.body : null;
    if (typeof body === 'object' && body !== null && 'overBy' in body && typeof body.overBy === 'number' && Number.isSafeInteger(body.overBy) && body.overBy > 0 && kitInput?.budget !== undefined) {
      setPendingRaise({ ruleId, change, overBy: body.overBy, kit: snapshot });
    }
  }
  async function raiseBudget() {
    if (!pendingRaise || !kitInput || kitInput.budget === undefined || adjusting || kit !== pendingRaise.kit) return;
    const nextBudget = kitInput.budget + Math.ceil(pendingRaise.overBy / 10000) * 10000;
    if (!Number.isSafeInteger(nextBudget)) { setActionError('Ngân sách mới không hợp lệ.'); return; }
    const nextInput = { ...kitInput, budget: nextBudget };
    setAdjusting(true);
    try {
      const result = await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify({ ...nextInput, lines: snapshotLines(pendingRaise.kit.lines), change: pendingRaise.change }) });
      setKit(result); setKitInput(nextInput); setBudget(String(nextBudget)); clearLineError(pendingRaise.ruleId);
      setOptions((previous) => { const next = { ...previous }; delete next[pendingRaise.ruleId]; return next; });
      setPendingRaise(null); setActionError('');
    } catch (error) {
      showAdjustmentError(error, 'Không thể cập nhật bộ. Vui lòng thử lại.', pendingRaise.ruleId);
      setPendingRaise(null);
    } finally { setAdjusting(false); }
  }
  async function addKit() {
    if (!kit || adjusting) return;
    const items = kit.lines.filter((line) => line.sku && line.quantity > 0).map((line) => ({ skuId: line.sku!.id, quantity: line.quantity }));
    if (!items.length) { setActionError('Hãy chọn ít nhất một món.'); return; }
    if (kit.complete && !kitInput) { setActionError('Thông tin bộ chưa sẵn sàng. Vui lòng tạo lại bộ.'); return; }
    const payload = kit.complete ? { items, ruleSetVersion: kit.ruleSetVersion, kitSnapshot: kitInput } : { items };
    if (!user) {
      try {
        sessionStorage.setItem(PENDING_KIT, JSON.stringify(payload));
        navigate('/dang-nhap?next=' + encodeURIComponent(location.pathname + location.search));
      } catch { setActionError('Không thể lưu bộ trên trình duyệt. Vui lòng thử lại.'); }
      return;
    }
    setAdjusting(true);
    setActionError('');
    try {
      await api('/cart/items/bulk', { method: 'POST', body: JSON.stringify(payload) });
      navigate('/gio-hang');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể thêm bộ vào giỏ.');
    } finally {
      setAdjusting(false);
    }
  }
  async function handleAiParsed(data: AiParse) {
    setLineErrors({});
    setPendingRaise(null);
    const names: Record<string, string> = { seating: 'Thảm picnic', drink_personal: 'Bình nước', food_container: 'Hộp đựng thức ăn', drink_cup: 'Ly hoặc cốc', utensils: 'Dụng cụ ăn uống' };
    setScenario(data.scenario);
    setPeople(data.people);
    setPeopleDraft(String(data.people));
    setBudget(data.budget === null ? '' : String(data.budget));
    setKit(null);
    setBuildError('');
    const supported = data.owned.every((item) => item && typeof item.useType === 'string' && names[item.useType] && (item.quantity === undefined || (Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 20)));
    if (!supported || new Set(data.owned.map((item) => item.useType)).size !== data.owned.length) {
      setOwned([]);
      setBuildError('Một số đồ có sẵn chưa thể điền tự động. Hãy kiểm tra và chọn lại trong form.');
      return;
    }
    const seating = data.owned.find((item) => item.useType === 'seating');
    setOwned(data.owned.map((item) => names[item.useType]));
    setOwnedQuantities(Object.fromEntries(data.owned.map((item) => [names[item.useType], String(item.quantity ?? 1)])));
    setSeatingCapacity(seating?.capacityPeople ? String(seating.capacityPeople) : '');
    if (seating && (!Number.isInteger(seating.capacityPeople) || seating.capacityPeople! < 1 || seating.capacityPeople! > 99)) {
      setBuildError('Hãy nhập sức chứa thảm trước khi tạo bộ.');
      return;
    }
    const input = { scenario: data.scenario, people: data.people, ...(data.budget !== null ? { budget: data.budget } : {}), owned: data.owned.map((item) => ({ useType: item.useType, quantity: item.quantity ?? 1, ...(item.useType === 'seating' ? { capacityPeople: item.capacityPeople } : {}) })) };
    setBuilding(true);
    try {
      const result = await api<Kit>('/kits/build', { method: 'POST', body: JSON.stringify(input) });
      setKitInput(input);
      setKit(result);
    } catch (error) {
      setBuildError(error instanceof Error ? error.message : 'Không thể tạo bộ. Vui lòng thử lại.');
    } finally { setBuilding(false); }
  }
  async function buildKit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLineErrors({});
    setPendingRaise(null);
    setBuilding(true);
    setBuildError('');
    setKit(null);
    try {
      if (owned.some((name) => !Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > 20)) throw new Error('Số lượng đồ mang sẵn phải từ 1 đến 20.');
      if (budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1)) throw new Error('Ngân sách phải là số nguyên lớn hơn 0.');
      const unmapped = owned.filter((name) => !ownedTypes[name]);
      if (unmapped.length) throw new Error('Chưa thể tính món mang sẵn: ' + unmapped.join(', ') + '. Hãy bỏ chọn món này để tiếp tục.');
      if (owned.includes('Thảm picnic') && (!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99)) throw new Error('Vui lòng nhập sức chứa của thảm từ 1 đến 99 người.');
      const input = { scenario, people, ...(budget !== '' ? { budget: Number(budget) } : {}), owned: owned.map((name) => ({ useType: ownedTypes[name], quantity: Number(ownedQuantities[name]), ...(name === "Thảm picnic" ? { capacityPeople: Number(seatingCapacity) } : {}) })) };
      const result = await api<Kit>('/kits/build', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setKitInput(input);
      setKit(result);
    } catch (error) {
      setBuildError(error instanceof Error ? error.message : 'Không thể tạo bộ. Vui lòng thử lại.');
    } finally {
      setBuilding(false);
    }
  }
  return <main className="kit-page">
    <header className="kit-heading"><p>BẮT ĐẦU CHUYẾN ĐI</p><h1>Tạo bộ đồ của bạn</h1><span>Chia sẻ kế hoạch, DAYORA sẽ giúp bạn chuẩn bị thật nhẹ nhàng.</span></header>
    <KitAiPrompt initialText={params.get('mo-ta') ?? ''} onParsed={handleAiParsed} />
    {pendingMessage && <div role="alert"><p>{pendingMessage}</p><button type="button" onClick={() => { setPendingMessage(''); setPendingRetry((value) => value + 1); }}>Thử lại</button></div>}
    <form className="kit-form" onChange={() => { setKit(null); setPendingRaise(null); setBuildError(""); }} onSubmit={buildKit}>
      <section><h2>1. Bạn muốn đi đâu?</h2><p>Chọn một chuyến đi phù hợp với bạn.</p><div className="kit-scenarios">{scenarios.map(([value, name, image]) => <button className={scenario === value ? 'kit-scenario selected' : 'kit-scenario'} type="button" key={value} aria-pressed={scenario === value} onClick={() => { setScenario(value); }}><img src={image} alt="" /><strong>{name}</strong></button>)}</div></section>
      <section><h2>2. Chuyến đi có bao nhiêu người?</h2><p>Chọn hoặc nhập từ 1 đến 8 người.</p><div className="kit-counter"><button type="button" aria-label="Giảm số người" disabled={people <= 1} onClick={() => { setPeople(people - 1); setPeopleDraft(String(people - 1)); }}>−</button><input aria-label="Số người" type="number" min="1" max="8" step="1" inputMode="numeric" value={peopleDraft} onChange={(event) => { const value = event.target.value; setPeopleDraft(value); const number = Number(value); if (value && Number.isInteger(number) && number >= 1 && number <= 8) setPeople(number); }} onBlur={() => setPeopleDraft(String(people))} /><button type="button" aria-label="Tăng số người" disabled={people >= 8} onClick={() => { setPeople(people + 1); setPeopleDraft(String(people + 1)); }}>+</button></div></section>
      <section><h2>3. Ngân sách dự kiến</h2><p>Để trống nếu bạn chưa giới hạn ngân sách.</p><label htmlFor="kit-budget">Ngân sách (đồng)</label><input id="kit-budget" type="number" min="1" step="1" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="Ví dụ: 500000" aria-invalid={budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1)} aria-describedby={budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1) ? 'kit-budget-error' : undefined} />{budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1) && <p id="kit-budget-error" className="kit-field-error" role="alert">Ngân sách phải là số nguyên lớn hơn 0.</p>}</section>
      <section><h2>4. Bạn đã có sẵn những gì?</h2><p>Chọn những món bạn dự định tự mang theo. Bạn có thể chọn nhiều món hoặc bỏ qua.</p><div className="kit-owned">{ownedOptions.map((item) => <label className="kit-owned-card" key={item.name}><input type="checkbox" checked={owned.includes(item.name)} onChange={(event) => { const checked = event.target.checked; setOwned(checked ? [...owned, item.name] : owned.filter((value) => value !== item.name)); if (checked) setOwnedQuantities((previous) => ({ ...previous, [item.name]: previous[item.name] || '1' })); }} /><span className="kit-owned-icon" aria-hidden="true">{item.icon}</span><span className="kit-owned-copy"><strong>{item.name}</strong><small>{item.detail}</small></span><span className="kit-owned-check" aria-hidden="true">✓</span></label>)}</div>{owned.map((name) => <div className="kit-owned-quantity" key={name}><label htmlFor={`owned-${ownedTypes[name]}`}>Số lượng {name.toLocaleLowerCase('vi')} đã có</label><input id={`owned-${ownedTypes[name]}`} type="number" inputMode="numeric" min="1" max="20" step="1" required value={ownedQuantities[name] ?? ''} onChange={(event) => setOwnedQuantities((previous) => ({ ...previous, [name]: event.target.value }))} aria-invalid={!Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > 20} />{(!Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > 20) && <p className="kit-field-error" role="alert">Nhập số lượng từ 1 đến 20.</p>}</div>)}{owned.includes("Thảm picnic") && <div className="kit-owned-capacity"><label htmlFor="kit-seating-capacity">Mỗi thảm đủ chỗ cho bao nhiêu người?</label><input id="kit-seating-capacity" type="number" min="1" max="99" step="1" required value={seatingCapacity} aria-describedby={(!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99) ? 'kit-seating-hint' : undefined} onChange={(event) => setSeatingCapacity(event.target.value)} />{(!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99) && <p id="kit-seating-hint" role="status">Nhập sức chứa thảm từ 1 đến 99 người để tính bộ.</p>}</div>}<p className="kit-owned-count" aria-live="polite">{owned.length ? `Đã chọn ${owned.length} món mang sẵn` : 'Chưa chọn món mang sẵn'}</p></section>
      <button className="kit-submit" type="submit" disabled={building}>{building ? "Đang tạo bộ…" : "Tạo bộ đồ dùng cho chuyến đi →"}</button>
    </form>
    {buildError && <p role="alert">{buildError}</p>}
    {kit && <section className="kit-results" aria-labelledby="kit-results-title">
      <h2 id="kit-results-title">Gợi ý cho chuyến đi</h2>
      {kit.warnings.map((warning) => <p className="kit-result-warning" role="alert" key={warning}><span aria-hidden="true">!</span>{warning}</p>)}
      <div className="kit-result-layout">
        <div className="kit-result-lines">{kit.lines.map((line) => <article className="kit-result-card" key={line.ruleId}>
          {line.sku && <img className="kit-result-image" src={`/products/${encodeURIComponent(line.sku.code)}.jpg`} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}<div className="kit-result-info"><span className={line.essential ? "kit-badge" : "kit-badge optional"}>{line.essential ? "Món thiết yếu" : "Tùy chọn"}</span><h3>{line.sku?.product?.name ?? line.useType}</h3><p>{line.reason}</p><p>Số lượng: {line.quantity}</p>
            {line.sku && <div className="kit-demo-quantity">
              <button type="button" aria-label={"Giảm " + (line.sku.product?.name ?? line.useType)} disabled={adjusting || line.quantity <= 1} onClick={() => void adjustLine(line, true, line.quantity - 1)}>−</button>
              <input key={line.ruleId + ":" + line.quantity} type="number" min="1" max="99" step="1" defaultValue={line.quantity} aria-label={"Số lượng " + (line.sku.product?.name ?? line.useType)} disabled={adjusting} onBlur={(event) => { const value = event.currentTarget.valueAsNumber; if (!Number.isInteger(value) || value < 1 || value > 99) { event.currentTarget.value = String(line.quantity); setActionError("Vui lòng nhập số lượng từ 1 đến 99."); return; } event.currentTarget.value = String(line.quantity); if (value !== line.quantity) void adjustLine(line, true, value); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
              <button type="button" aria-label={"Tăng " + (line.sku.product?.name ?? line.useType)} disabled={adjusting || line.quantity >= 99} onClick={() => void adjustLine(line, true, line.quantity + 1)}>+</button>
            </div>}
            <div className="kit-line-actions"><button type="button" className="kit-line-choice" disabled={adjusting || loadingOptions !== null} onClick={() => void loadOptions(line)}>{loadingOptions === line.ruleId ? 'Đang tải…' : 'Chọn món'}</button>
            {options[line.ruleId] && options[line.ruleId].length === 0 && <p role="status">Chưa có sản phẩm phù hợp cho mục này.</p>}
            {options[line.ruleId]?.map((option) => <button type="button" className="kit-line-option" key={option.id} disabled={adjusting} onClick={() => void chooseSku(line, option.id)}><strong>{option.name}</strong> · {money(option.price)}<small>Mã {option.code} · {option.capacityPeople ? `Đủ chỗ ${option.capacityPeople} người · ` : ''}Còn {option.availableStock} {option.unit}</small></button>)}
            {lineErrors[line.ruleId] && <p className="kit-item-warning" role="alert">{lineErrors[line.ruleId]}</p>}
            {pendingRaise?.ruleId === line.ruleId && <button type="button" className="kit-raise-budget" disabled={adjusting} onClick={() => void raiseBudget()}>Nâng ngân sách thêm {money(Math.ceil(pendingRaise.overBy / 10000) * 10000)} và giữ món này</button>}
            {line.sku && <button type="button" className="kit-line-remove" disabled={adjusting} onClick={() => void adjustLine(line, false, 0)}>Bỏ món</button>}</div>
          </div>
          <strong>{money(line.lineTotal)}</strong>
        </article>)}</div>
        <aside className="kit-summary"><h3>Chi phí dự kiến</h3>
          <p className={`kit-summary-status${kit.overBudget || !kit.complete ? ' kit-summary-status--attention' : ''}`}>{kit.overBudget ? `Vượt ngân sách ${money(kit.overBy)}` : kit.complete ? 'Đủ món thiết yếu' : 'Chưa đủ món thiết yếu'}</p>
          <p><span>Tạm tính đồ dùng</span><strong>{money(kit.subtotal)}</strong></p>
          <p><span>Phí giao ước tính</span><strong>{money(kit.shippingFee)}</strong></p>
          <p className="kit-summary-total"><span>Tổng chi phí</span><strong>{money(kit.total)}</strong></p>
          {kit.overBudget && <p className="kit-budget-warning" role="alert"><span aria-hidden="true">!</span><span>Bộ đang vượt ngân sách <strong>{money(kit.overBy)}</strong>.</span></p>}
          {actionError && <p role="alert">{actionError}</p>}
          <button className="kit-submit" type="button" disabled={adjusting || !kit.lines.some((line) => line.sku && line.quantity > 0)} onClick={() => void addKit()}>{adjusting ? "Đang xử lý…" : kit.complete ? "Đưa cả bộ vào giỏ hàng" : "Đưa các món đã chọn vào giỏ"}</button>
          <small className="kit-summary-version">Quy tắc phiên bản {kit.ruleSetVersion}</small>
        </aside>
      </div>
    </section>}

  </main>;
}

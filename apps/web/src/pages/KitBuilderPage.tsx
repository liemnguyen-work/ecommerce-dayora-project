import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import './kit-builder.css';
import { api } from '../lib/api';
import { notifyCartChanged } from '../lib/cart';
import KitAiPrompt, { type AiParse } from '../components/KitAiPrompt';

interface KitLine { essential: boolean; kind?: 'ESSENTIAL' | 'OPTIONAL'; label?: string; ruleId: string; useType: string; reason: string; quantity: number; lineTotal: number; sku: { id: string; code: string; product?: { name: string } } | null }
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
  { name: 'Khăn giấy', icon: '✧', detail: 'Số tờ mang theo' },
  { name: 'Hộp đựng thức ăn', icon: '▣', detail: 'Đựng đồ ăn mang theo' },
  { name: 'Ly hoặc cốc', icon: '◡', detail: 'Dùng cho đồ uống' },
  { name: 'Dụng cụ ăn uống', icon: '✳', detail: 'Muỗng, nĩa hoặc đũa' },
];
const ownedTypes: Record<string, string> = { 'Thảm picnic': 'seating', 'Bình nước': 'drink_personal', 'Khăn giấy': 'tissue', 'Hộp đựng thức ăn': 'food_container', 'Ly hoặc cốc': 'drink_cup', 'Dụng cụ ăn uống': 'utensils' };
const ownedLimit = (name: string) => name === 'Khăn giấy' ? 10000 : 20;
const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
const PENDING_KIT = 'dayora:pending-kit';
const useTypeLabels: Record<string, string> = { seating: 'Thảm / chỗ ngồi', drink_personal: 'Bình nước', food_container: 'Hộp đựng thức ăn', drink_cup: 'Ly uống nước', utensils: 'Dụng cụ ăn uống', tissue: 'Khăn giấy', trash_bag: 'Túi thu gom rác', bag: 'Túi đựng đồ' };
const lineLabel = (line: KitLine) => line.label || useTypeLabels[line.useType] || 'Đồ dùng';
const readableText = (text: string) => text.replace(/\b(seating|drink_personal|food_container|drink_cup|utensils|tissue|trash_bag)\b/g, (type) => useTypeLabels[type] ?? 'đồ dùng');
const isEssential = (line: KitLine) => line.kind ? line.kind === 'ESSENTIAL' : line.essential;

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
  const inputRevision = useRef(0);
  const buildController = useRef<AbortController | null>(null);
  const skipAutomaticBuild = useRef(false);
  const [kitStale, setKitStale] = useState(false);
  const [aiErrorVersion, setAiErrorVersion] = useState(0);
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
      notifyCartChanged();
      navigate('/gio-hang', { replace: true });
    }).catch((error: unknown) => {
      pendingStarted.current = false;
      setPendingMessage(error instanceof Error ? error.message : 'Không thể thêm bộ vào giỏ. Vui lòng thử lại.');
    });
  }, [loading, user, navigate, pendingRetry]);
  const [actionError, setActionError] = useState('');
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});
  const [pendingRaise, setPendingRaise] = useState<{ ruleId: string; change: { ruleId: string; skuId?: string; quantity?: number }; overBy: number; kit: Kit } | null>(null);
  function invalidateKit() {
    setAiErrorVersion((version) => version + 1);
    inputRevision.current += 1;
    buildController.current?.abort();
    setKitStale(true);
    setKitInput(null);
    setPendingRaise(null);
    setOptions({});
    setLineErrors({});
    setActionError('');
    setBuildError('');
    setBuilding(false);
  }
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
    const revision = inputRevision.current;
    setActionError('');
    setLoadingOptions(line.ruleId);
    try {
      const query = new URLSearchParams({ scenario: kitInput.scenario, ruleId: line.ruleId });
      const result = await api<KitOption[] | { items: KitOption[] }>('/kits/options?' + query.toString());
      if (revision !== inputRevision.current) return;
      setOptions({ [line.ruleId]: Array.isArray(result) ? result : result.items });
    } catch (error) { if (revision === inputRevision.current) setActionError(error instanceof Error ? error.message : 'Không thể tải lựa chọn.'); }
    finally { setLoadingOptions(null); }
  }
  async function chooseSku(line: KitLine, skuId: string) {
    if (!kit || !kitInput || adjusting) return;
    const revision = inputRevision.current;
    setAdjusting(true);
    setPendingRaise(null);
    setActionError('');
    try {
      const lines = snapshotLines(kit.lines);
      const result = await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify({ ...kitInput, lines, change: { ruleId: line.ruleId, skuId } }) });
      if (revision !== inputRevision.current) return;
      setKit(result);
      clearLineError(line.ruleId);
      setOptions((previous) => { const next = { ...previous }; delete next[line.ruleId]; return next; });
    } catch (error) { if (revision === inputRevision.current) { showAdjustmentError(error, 'Kh\u00f4ng th\u1ec3 \u0111\u1ed5i m\u00f3n.', line.ruleId); rememberRaise(error, line.ruleId, { ruleId: line.ruleId, skuId }, kit); } }
    finally { setAdjusting(false); }
  }
  const [kitInput, setKitInput] = useState<{ scenario: Scenario; people: number; budget?: number; owned: { useType: string; quantity: number; capacityPeople?: number }[] } | null>(null);
  async function adjustLine(target: KitLine, selected: boolean, quantity: number) {
    if (!kit || !kitInput || adjusting) return;
    const revision = inputRevision.current;
    setAdjusting(true);
    setPendingRaise(null);
    setActionError('');
    try {
      const lines = snapshotLines(kit.lines);
      const body = selected
        ? { ...kitInput, lines, change: { ruleId: target.ruleId, quantity } }
        : { ...kitInput, lines: lines.map((line) => line.ruleId === target.ruleId ? { ...line, selected: false } : line) };
      const result = await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify(body) });
      if (revision !== inputRevision.current) return;
      setKit(result);
      clearLineError(target.ruleId);
    } catch (error) {
      if (revision !== inputRevision.current) return;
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
    const revision = inputRevision.current;
    const nextBudget = kitInput.budget + Math.ceil(pendingRaise.overBy / 10000) * 10000;
    if (!Number.isSafeInteger(nextBudget)) { setActionError('Ngân sách mới không hợp lệ.'); return; }
    const nextInput = { ...kitInput, budget: nextBudget };
    setAdjusting(true);
    try {
      const result = await api<Kit>('/kits/adjust', { method: 'POST', body: JSON.stringify({ ...nextInput, lines: snapshotLines(pendingRaise.kit.lines), change: pendingRaise.change }) });
      if (revision !== inputRevision.current) return;
      skipAutomaticBuild.current = true;
      setKit(result); setKitInput(nextInput); setBudget(String(nextBudget)); clearLineError(pendingRaise.ruleId);
      setOptions((previous) => { const next = { ...previous }; delete next[pendingRaise.ruleId]; return next; });
      setPendingRaise(null); setActionError('');
    } catch (error) {
      if (revision !== inputRevision.current) return;
      showAdjustmentError(error, 'Không thể cập nhật bộ. Vui lòng thử lại.', pendingRaise.ruleId);
      setPendingRaise(null);
    } finally { setAdjusting(false); }
  }
  async function addKit() {
    if (!kit || kitStale || adjusting) return;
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
      notifyCartChanged();
      navigate('/gio-hang');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể thêm bộ vào giỏ.');
    } finally {
      setAdjusting(false);
    }
  }
  async function handleAiParsed(data: AiParse) {
    invalidateKit();
    setLineErrors({});
    setPendingRaise(null);
    const names: Record<string, string> = { seating: 'Thảm picnic', drink_personal: 'Bình nước', tissue: 'Khăn giấy', food_container: 'Hộp đựng thức ăn', drink_cup: 'Ly hoặc cốc', utensils: 'Dụng cụ ăn uống' };
    setScenario(data.scenario);
    if (data.people !== null) setPeople(data.people);
    else setKit(null);
    setPeopleDraft(data.people === null ? '' : String(data.people));
    setBudget(data.budget === null ? '' : String(data.budget));
    setBuildError('');
    const supported = data.owned.every((item) => item && typeof item.useType === 'string' && names[item.useType] && (item.quantity === undefined || (Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= ownedLimit(names[item.useType]))));
    if (!supported || new Set(data.owned.map((item) => item.useType)).size !== data.owned.length) {
      setOwned([]);
      setBuildError('Một số đồ có sẵn chưa thể điền tự động. Hãy kiểm tra và chọn lại trong form.');
      return;
    }
    const seating = data.owned.find((item) => item.useType === 'seating');
    setOwned(data.owned.map((item) => names[item.useType]));
    setOwnedQuantities(Object.fromEntries(data.owned.map((item) => [names[item.useType], String(item.quantity ?? 1)])));
    setSeatingCapacity(seating?.capacityPeople ? String(seating.capacityPeople) : '');
    if (data.people === null) setBuildError('Bạn hãy chọn số người từ 1 đến 8 trước khi tạo bộ.');
    if (seating && (!Number.isInteger(seating.capacityPeople) || seating.capacityPeople! < 1 || seating.capacityPeople! > 99)) {
      setBuildError('Hãy nhập sức chứa thảm trước khi tạo bộ.');
      return;
    }
  }
  async function buildKit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    buildController.current?.abort();
    const revision = ++inputRevision.current;
    setLineErrors({});
    setPendingRaise(null);
    setBuilding(true);
    setBuildError('');
    setKitStale(true);
    try {
      const unmapped = owned.filter((name) => !ownedTypes[name]);
      if (unmapped.length) throw new Error('Chưa thể tính món mang sẵn: ' + unmapped.join(', ') + '. Hãy bỏ chọn món này để tiếp tục.');
      if (budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1)) throw new Error('Ngân sách phải là số nguyên lớn hơn 0.');
      if (!peopleDraft || Number(peopleDraft) !== people || people < 1 || people > 8) throw new Error('Bạn hãy chọn số người từ 1 đến 8 trước khi tạo bộ.');
      if (owned.some((name) => !Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > ownedLimit(name))) throw new Error('Vui lòng kiểm tra số lượng đồ mang sẵn.');
      if (owned.includes('Thảm picnic') && (!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99)) throw new Error('Vui lòng nhập sức chứa của thảm từ 1 đến 99 người.');
      const input = { scenario, people, ...(budget !== '' ? { budget: Number(budget) } : {}), owned: owned.map((name) => ({ useType: ownedTypes[name], quantity: Number(ownedQuantities[name]), ...(name === "Thảm picnic" ? { capacityPeople: Number(seatingCapacity) } : {}) })) };
      const result = await api<Kit>('/kits/build', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (revision !== inputRevision.current) return;
      setKitInput(input);
      setKit(result);
      setKitStale(false);
      setAiErrorVersion((version) => version + 1);
    } catch (error) {
      if (revision === inputRevision.current) setBuildError(error instanceof Error ? error.message : 'Không thể tạo bộ. Vui lòng thử lại.');
    } finally {
      setBuilding(false);
    }
  }
  useEffect(() => {
    if (skipAutomaticBuild.current) { skipAutomaticBuild.current = false; return; }
    const count = Number(peopleDraft);
    const capacity = Number(seatingCapacity);
    if (!peopleDraft || !Number.isInteger(count) || count !== people || people < 1 || people > 8) return;
    if (budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1)) return;
    if (owned.includes('Thảm picnic') && (!Number.isInteger(capacity) || capacity < 1 || capacity > 99)) return;
    if (owned.some((name) => !ownedTypes[name])) return;
    if (owned.some((name) => !Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > ownedLimit(name))) return;
    const revision = inputRevision.current;
    let active = true;
    const controller = new AbortController();
    buildController.current = controller;
    const timer = window.setTimeout(() => {
      if (revision !== inputRevision.current) return;
      const input = { scenario, people, ...(budget !== '' ? { budget: Number(budget) } : {}), owned: owned.map((name) => ({ useType: ownedTypes[name], quantity: Number(ownedQuantities[name]), ...(name === 'Thảm picnic' ? { capacityPeople: capacity } : {}) })) };
      setBuilding(true);
      setBuildError('');
      void api<Kit>('/kits/build', { method: 'POST', signal: controller.signal, body: JSON.stringify(input) }).then((result) => {
        if (!active || revision !== inputRevision.current) return;
        setKitInput(input);
        setKit(result);
        setKitStale(false);
        setAiErrorVersion((version) => version + 1);
      }).catch((error: unknown) => {
        if (active && revision === inputRevision.current) setBuildError(error instanceof Error ? error.message : 'Không thể tạo bộ. Vui lòng thử lại.');
      }).finally(() => { if (active) setBuilding(false); });
    }, 400);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [scenario, people, peopleDraft, budget, owned, ownedQuantities, seatingCapacity]);
  return <main className="kit-page">
    <header className="kit-heading"><p>BẮT ĐẦU CHUYẾN ĐI</p><h1>Tạo bộ đồ của bạn</h1><span>Chia sẻ kế hoạch, DAYORA sẽ giúp bạn chuẩn bị thật nhẹ nhàng.</span></header>
    <div className="kit-builder-grid">
    <div className="kit-input-column">
    <KitAiPrompt initialText={params.get('mo-ta') ?? ''} resetErrorVersion={aiErrorVersion} onParsed={handleAiParsed} />
    {pendingMessage && <div role="alert"><p>{pendingMessage}</p><button type="button" onClick={() => { setPendingMessage(''); setPendingRetry((value) => value + 1); }}>Thử lại</button></div>}
    <form className="kit-form" onChange={invalidateKit} onSubmit={buildKit}>
      <section><h2>1. Bạn muốn đi đâu?</h2><p>Chọn một chuyến đi phù hợp với bạn.</p><div className="kit-scenarios">{scenarios.map(([value, name, image]) => <button className={scenario === value ? 'kit-scenario selected' : 'kit-scenario'} type="button" key={value} aria-pressed={scenario === value} onClick={() => { if (value !== scenario) { invalidateKit(); setScenario(value); } }}><img src={image} alt="" /><strong>{name}</strong></button>)}</div></section>
      <section><h2>2. Chuyến đi có bao nhiêu người?</h2><p>Chọn hoặc nhập từ 1 đến 8 người.</p><div className="kit-counter"><button type="button" aria-label="Giảm số người" disabled={!peopleDraft || people <= 1} onClick={() => { invalidateKit(); setPeople(people - 1); setPeopleDraft(String(people - 1)); }}>−</button><input aria-label="Số người" type="number" min="1" max="8" step="1" inputMode="numeric" value={peopleDraft} onChange={(event) => { const value = event.target.value; setPeopleDraft(value); const number = Number(value); if (value && Number.isInteger(number) && number >= 1 && number <= 8) setPeople(number); }} onBlur={() => { if (peopleDraft) setPeopleDraft(String(people)); }} /><button type="button" aria-label="Tăng số người" disabled={!!peopleDraft && people >= 8} onClick={() => { invalidateKit(); const next = peopleDraft ? people + 1 : 1; setPeople(next); setPeopleDraft(String(next)); }}>+</button></div></section>
      <section><h2>3. Ngân sách dự kiến</h2><p>Để trống nếu bạn chưa giới hạn ngân sách.</p><label htmlFor="kit-budget">Ngân sách (đồng)</label><input id="kit-budget" type="number" min="1" step="1" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="Ví dụ: 500000" aria-invalid={budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1)} aria-describedby={budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1) ? 'kit-budget-error' : undefined} />{budget !== '' && (!Number.isSafeInteger(Number(budget)) || Number(budget) < 1) && <p id="kit-budget-error" className="kit-field-error" role="alert">Ngân sách phải là số nguyên lớn hơn 0.</p>}</section>
      <section><h2>4. Bạn đã có sẵn những gì?</h2><p>Chọn những món bạn dự định tự mang theo. Bạn có thể chọn nhiều món hoặc bỏ qua.</p><div className="kit-owned">{ownedOptions.map((item) => <label className="kit-owned-card" key={item.name}><input type="checkbox" checked={owned.includes(item.name)} onChange={(event) => { const checked = event.target.checked; setOwned(checked ? [...owned, item.name] : owned.filter((value) => value !== item.name)); if (checked) setOwnedQuantities((previous) => ({ ...previous, [item.name]: previous[item.name] || '1' })); }} /><span className="kit-owned-icon" aria-hidden="true">{item.icon}</span><span className="kit-owned-copy"><strong>{item.name}</strong><small>{item.detail}</small></span><span className="kit-owned-check" aria-hidden="true">✓</span></label>)}</div>{owned.map((name) => <div className="kit-owned-quantity" key={name}><label htmlFor={`owned-${ownedTypes[name]}`}>Số lượng {name.toLocaleLowerCase('vi')} đã có</label><input id={`owned-${ownedTypes[name]}`} type="number" inputMode="numeric" min="1" max={ownedLimit(name)} step="1" required value={ownedQuantities[name] ?? ''} onChange={(event) => setOwnedQuantities((previous) => ({ ...previous, [name]: event.target.value }))} aria-invalid={!Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > ownedLimit(name)} />{(!Number.isInteger(Number(ownedQuantities[name])) || Number(ownedQuantities[name]) < 1 || Number(ownedQuantities[name]) > ownedLimit(name)) && <p className="kit-field-error" role="alert">Nhập số lượng từ 1 đến {ownedLimit(name)}.</p>}</div>)}{owned.includes("Thảm picnic") && <div className="kit-owned-capacity"><label htmlFor="kit-seating-capacity">Mỗi thảm đủ chỗ cho bao nhiêu người?</label><input id="kit-seating-capacity" type="number" min="1" max="99" step="1" required value={seatingCapacity} aria-describedby={(!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99) ? 'kit-seating-hint' : undefined} onChange={(event) => setSeatingCapacity(event.target.value)} />{(!Number.isInteger(Number(seatingCapacity)) || Number(seatingCapacity) < 1 || Number(seatingCapacity) > 99) && <p id="kit-seating-hint" role="status">Nhập sức chứa thảm từ 1 đến 99 người để tính bộ.</p>}</div>}<p className="kit-owned-count" aria-live="polite">{owned.length ? `Đã chọn ${owned.length} món mang sẵn` : 'Chưa chọn món mang sẵn'}</p></section>
      <button className="kit-submit" type="submit" disabled={building}>{building ? "Đang tạo bộ…" : "Tạo bộ đồ dùng cho chuyến đi →"}</button>
    </form>
    {buildError && <p role="alert">{buildError}</p>}
    </div>
    {!kit && <div className="kit-results-empty" role="status"><span className="kit-results-empty__icon" aria-hidden="true">✦</span><p className="kit-results-empty__eyebrow">CHUYẾN ĐI CỦA BẠN</p><h2>{building ? 'Đang chuẩn bị bộ đồ…' : 'Một chuyến đi hay bắt đầu từ đây.'}</h2><p>Chọn thông tin chuyến đi để DAYORA tự gợi ý bộ đồ phù hợp nhé.</p></div>}
    {kit && <section className="kit-results" aria-labelledby="kit-results-title" aria-busy={building || kitStale}>
      <div className={kitStale ? 'kit-results-main kit-results-main--stale' : 'kit-results-main'}>
      {kitStale && <p className="kit-stale-notice" role="status">Thông tin chuyến đi đã thay đổi. Bộ đang chờ tính lại.</p>}
      <h2 id="kit-results-title">Gợi ý cho chuyến đi</h2>
      {kit.warnings.map((warning) => <p className="kit-result-warning" role="alert" key={warning}><span aria-hidden="true">!</span>{readableText(warning)}</p>)}
        <fieldset className="kit-result-lines" disabled={kitStale}>{([true, false] as const).map((essential) => <section className="kit-result-group" key={String(essential)} aria-label={essential ? 'Thiết yếu' : 'Thêm nếu cần'}><h3>{essential ? 'Thiết yếu' : 'Thêm nếu cần'}</h3>{kit.lines.filter((line) => isEssential(line) === essential).map((line) => <article className="kit-result-card" key={line.ruleId}>
          {line.sku && <img className="kit-result-image" src={`/products/${encodeURIComponent(line.sku.code)}.jpg`} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}<div className="kit-result-info"><span className={isEssential(line) ? "kit-badge" : "kit-badge optional"}>{lineLabel(line)}</span><h3>{line.sku?.product?.name ?? 'Chưa thêm món'}</h3><p>{readableText(line.reason)}</p>{line.sku && <p>Số lượng: {line.quantity}</p>}
            {line.sku && <div className="kit-demo-quantity">
              <button type="button" aria-label={"Giảm " + (line.sku.product?.name ?? lineLabel(line))} disabled={adjusting || line.quantity <= 1} onClick={() => void adjustLine(line, true, line.quantity - 1)}>−</button>
              <input key={line.ruleId + ":" + line.quantity} type="number" min="1" max="99" step="1" defaultValue={line.quantity} aria-label={"Số lượng " + (line.sku.product?.name ?? lineLabel(line))} disabled={adjusting} onBlur={(event) => { const value = event.currentTarget.valueAsNumber; if (!Number.isInteger(value) || value < 1 || value > 99) { event.currentTarget.value = String(line.quantity); setActionError("Vui lòng nhập số lượng từ 1 đến 99."); return; } event.currentTarget.value = String(line.quantity); if (value !== line.quantity) void adjustLine(line, true, value); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
              <button type="button" aria-label={"Tăng " + (line.sku.product?.name ?? lineLabel(line))} disabled={adjusting || line.quantity >= 99} onClick={() => void adjustLine(line, true, line.quantity + 1)}>+</button>
            </div>}
            <div className="kit-line-actions"><button type="button" className="kit-line-choice" disabled={adjusting || loadingOptions !== null} onClick={() => void loadOptions(line)}>{loadingOptions === line.ruleId ? 'Đang tải…' : line.sku ? 'Đổi món khác' : 'Chọn món'}</button>
            {options[line.ruleId] && options[line.ruleId].length === 0 && <p role="status">Chưa có sản phẩm phù hợp cho mục này.</p>}
            {options[line.ruleId]?.map((option) => <button type="button" className="kit-line-option" key={option.id} disabled={adjusting} onClick={() => void chooseSku(line, option.id)}><strong>{option.name}</strong> · {money(option.price)}<small>Mã {option.code} · {option.capacityPeople ? `Đủ chỗ ${option.capacityPeople} người · ` : ''}Còn {option.availableStock} {option.unit}</small></button>)}
            {lineErrors[line.ruleId] && <p className="kit-item-warning" role="alert">{lineErrors[line.ruleId]}</p>}
            {pendingRaise?.ruleId === line.ruleId && <button type="button" className="kit-raise-budget" disabled={adjusting} onClick={() => void raiseBudget()}>Nâng ngân sách thêm {money(Math.ceil(pendingRaise.overBy / 10000) * 10000)} và giữ món này</button>}
            {line.sku && <button type="button" className="kit-line-remove" disabled={adjusting} onClick={() => void adjustLine(line, false, 0)}>Bỏ món</button>}</div>
          </div>
          {line.sku && <strong>{money(line.lineTotal)}</strong>}
        </article>)}</section>)}</fieldset>
        </div>
        <aside className="kit-summary"><h3>Bộ của bạn</h3>
          <p className={`kit-summary-status${kit.overBudget || !kit.complete ? ' kit-summary-status--attention' : ''}`}>{kit.overBudget ? `Vượt ngân sách ${money(kit.overBy)}` : kit.complete ? 'Đủ món thiết yếu' : 'Chưa đủ món thiết yếu'}</p>
          <p><span>Tạm tính đồ dùng</span><strong>{money(kit.subtotal)}</strong></p>
          <p><span>Phí giao ước tính</span><strong>{money(kit.shippingFee)}</strong></p>
          <p className="kit-summary-total"><span>Tổng chi phí</span><strong>{money(kit.total)}</strong></p>
          {kit.overBudget && <p className="kit-budget-warning" role="alert"><span aria-hidden="true">!</span><span>Bộ đang vượt ngân sách <strong>{money(kit.overBy)}</strong>.</span></p>}
          {actionError && <p role="alert">{actionError}</p>}
          <button className="kit-submit" type="button" disabled={kitStale || adjusting || !kit.lines.some((line) => line.sku && line.quantity > 0)} onClick={() => void addKit()}>{adjusting ? "Đang xử lý…" : kit.complete ? "Đưa cả bộ vào giỏ hàng" : "Đưa các món đã chọn vào giỏ"}</button>
          <small className="kit-summary-version">Quy tắc phiên bản {kit.ruleSetVersion}</small>
          <Link className="kit-summary-catalog" to="/san-pham">Hoặc tự chọn từng món →</Link>
        </aside>
    </section>}
    </div>

  </main>;
}

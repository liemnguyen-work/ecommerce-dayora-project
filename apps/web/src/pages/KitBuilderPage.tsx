import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import './kit-builder.css';
import { api } from '../lib/api';

interface KitLine { essential: boolean; ruleId: string; useType: string; reason: string; quantity: number; lineTotal: number; sku: { code: string; product?: { name: string } } | null }
interface Kit { lines: KitLine[]; subtotal: number; shippingFee: number; total: number; overBudget: boolean; overBy: number; warnings: string[] }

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
  { name: 'Túi đựng đồ', icon: '◇', detail: 'Sắp xếp đồ gọn gàng' },
];
const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

export default function KitBuilderPage() {
  const [params] = useSearchParams();
  const initialPeople = Number(params.get('people'));
  const initialBudget = params.get('budget') ?? '';
  const [scenario, setScenario] = useState<Scenario>(scenarios.find(([id]) => id === params.get('scenario'))?.[0] ?? 'PICNIC');
  const [people, setPeople] = useState(Number.isInteger(initialPeople) && initialPeople >= 1 && initialPeople <= 8 ? initialPeople : 2);
  const [budget, setBudget] = useState(/^\d+$/.test(initialBudget) ? initialBudget : '');
  const [owned, setOwned] = useState<string[]>([]);
  const [kit, setKit] = useState<Kit | null>(null);
  const [buildError, setBuildError] = useState('');
  const [building, setBuilding] = useState(false);
  async function buildKit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBuilding(true);
    setBuildError('');
    setKit(null);
    try {
      const ownedTypes: Record<string, string> = {
        'Thảm picnic': 'seating', 'Bình nước': 'drink_personal',
        'Hộp đựng thức ăn': 'food_container', 'Ly hoặc cốc': 'drink_cup',
        'Dụng cụ ăn uống': 'utensils',
      };
      const unmapped = owned.filter((name) => !ownedTypes[name]);
      if (unmapped.length) throw new Error('Chưa thể tính món mang sẵn: ' + unmapped.join(', ') + '. Hãy bỏ chọn món này để tiếp tục.');
      if (owned.includes('Thảm picnic')) throw new Error('Hãy bỏ chọn thảm mang sẵn trong lúc nhóm bổ sung thông tin sức chứa.');
      const result = await api<Kit>('/kits/build', {
        method: 'POST',
        body: JSON.stringify({ scenario, people, ...(budget !== '' ? { budget: Number(budget) } : {}), owned: owned.map((name) => ({ useType: ownedTypes[name], quantity: 1 })) }),
      });
      setKit(result);
    } catch (error) {
      setBuildError(error instanceof Error ? error.message : 'Không thể tạo bộ. Vui lòng thử lại.');
    } finally {
      setBuilding(false);
    }
  }
  return <main className="kit-page">
    <header className="kit-heading"><p>BẮT ĐẦU CHUYẾN ĐI</p><h1>Tạo bộ đồ của bạn</h1><span>Chia sẻ kế hoạch, DAYORA sẽ giúp bạn chuẩn bị thật nhẹ nhàng.</span></header>
    <form className="kit-form" onChange={() => { setKit(null); setBuildError(""); }} onSubmit={buildKit}>
      <section><h2>1. Bạn muốn đi đâu?</h2><p>Chọn một chuyến đi phù hợp với bạn.</p><div className="kit-scenarios">{scenarios.map(([value, name, image]) => <button className={scenario === value ? 'kit-scenario selected' : 'kit-scenario'} type="button" key={value} aria-pressed={scenario === value} onClick={() => { setScenario(value); }}><img src={image} alt="" /><strong>{name}</strong></button>)}</div></section>
      <section><h2>2. Chuyến đi có bao nhiêu người?</h2><p>Chọn từ 1 đến 8 người.</p><div className="kit-counter"><button type="button" aria-label="Giảm số người" disabled={people <= 1} onClick={() => setPeople(people - 1)}>−</button><output aria-live="polite">{people}</output><button type="button" aria-label="Tăng số người" disabled={people >= 8} onClick={() => setPeople(people + 1)}>+</button></div></section>
      <section><h2>3. Ngân sách dự kiến</h2><p>Để trống nếu bạn chưa giới hạn ngân sách.</p><label htmlFor="kit-budget">Ngân sách (đồng)</label><input id="kit-budget" type="number" min="0" step="1" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="Ví dụ: 500000" /></section>
      <section><h2>4. Bạn đã có sẵn những gì?</h2><p>Chọn những món bạn dự định tự mang theo. Bạn có thể chọn nhiều món hoặc bỏ qua.</p><div className="kit-owned">{ownedOptions.map((item) => <label className="kit-owned-card" key={item.name}><input type="checkbox" checked={owned.includes(item.name)} onChange={(event) => setOwned(event.target.checked ? [...owned, item.name] : owned.filter((value) => value !== item.name))} /><span className="kit-owned-icon" aria-hidden="true">{item.icon}</span><span className="kit-owned-copy"><strong>{item.name}</strong><small>{item.detail}</small></span><span className="kit-owned-check" aria-hidden="true">✓</span></label>)}</div><p className="kit-owned-count" aria-live="polite">{owned.length ? `Đã chọn ${owned.length} món mang sẵn` : 'Chưa chọn món mang sẵn'}</p></section>
      <button className="kit-submit" type="submit" disabled={building}>{building ? "Đang tạo bộ…" : "Tạo bộ đồ dùng cho chuyến đi →"}</button>
    </form>
    {buildError && <p role="alert">{buildError}</p>}
    {kit && <section className="kit-results" aria-labelledby="kit-results-title">
      <h2 id="kit-results-title">Gợi ý cho chuyến đi</h2>
      {kit.warnings.map((warning) => <p role="alert" key={warning}>{warning}</p>)}
      <div className="kit-result-layout">
        <div className="kit-result-lines">{kit.lines.map((line) => <article className="kit-result-card" key={line.ruleId}>
          <div className="kit-result-info"><span className={line.essential ? "kit-badge" : "kit-badge optional"}>{line.essential ? "Món thiết yếu" : "Tùy chọn"}</span><h3>{line.sku?.product?.name ?? line.useType}</h3><p>{line.reason}</p><p>Số lượng: {line.quantity}</p></div>
          <strong>{money(line.lineTotal)}</strong>
        </article>)}</div>
        <aside className="kit-summary"><h3>Chi phí dự kiến</h3>
          <p><span>Tạm tính đồ dùng</span><strong>{money(kit.subtotal)}</strong></p>
          <p><span>Phí giao ước tính</span><strong>{money(kit.shippingFee)}</strong></p>
          <p className="kit-summary-total"><span>Tổng chi phí</span><strong>{money(kit.total)}</strong></p>
          {kit.overBudget && <p role="alert">Bộ đang vượt ngân sách {money(kit.overBy)}.</p>}
        </aside>
      </div>
    </section>}

  </main>;
}

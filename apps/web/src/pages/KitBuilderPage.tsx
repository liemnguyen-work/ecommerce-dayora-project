import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import './kit-builder.css';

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

export default function KitBuilderPage() {
  const [params] = useSearchParams();
  const initialPeople = Number(params.get('people'));
  const initialBudget = params.get('budget') ?? '';
  const [scenario, setScenario] = useState<Scenario>(scenarios.find(([id]) => id === params.get('scenario'))?.[0] ?? 'PICNIC');
  const [people, setPeople] = useState(Number.isInteger(initialPeople) && initialPeople >= 1 && initialPeople <= 8 ? initialPeople : 2);
  const [budget, setBudget] = useState(/^\d+$/.test(initialBudget) ? initialBudget : '');
  const [owned, setOwned] = useState<string[]>([]);
  const [notice, setNotice] = useState(false);

  return <main className="kit-page">
    <header className="kit-heading"><p>BẮT ĐẦU CHUYẾN ĐI</p><h1>Tạo bộ đồ của bạn</h1><span>Chia sẻ kế hoạch, DAYORA sẽ giúp bạn chuẩn bị thật nhẹ nhàng.</span></header>
    <form className="kit-form" onSubmit={(event) => { event.preventDefault(); setNotice(true); }}>
      <section><h2>1. Bạn muốn đi đâu?</h2><p>Chọn một chuyến đi phù hợp với bạn.</p><div className="kit-scenarios">{scenarios.map(([value, name, image]) => <button className={scenario === value ? 'kit-scenario selected' : 'kit-scenario'} type="button" key={value} aria-pressed={scenario === value} onClick={() => { setScenario(value); setNotice(false); }}><img src={image} alt="" /><strong>{name}</strong></button>)}</div></section>
      <section><h2>2. Chuyến đi có bao nhiêu người?</h2><p>Chọn từ 1 đến 8 người.</p><div className="kit-counter"><button type="button" aria-label="Giảm số người" disabled={people <= 1} onClick={() => setPeople(people - 1)}>−</button><output aria-live="polite">{people}</output><button type="button" aria-label="Tăng số người" disabled={people >= 8} onClick={() => setPeople(people + 1)}>+</button></div></section>
      <section><h2>3. Ngân sách dự kiến</h2><p>Để trống nếu bạn chưa giới hạn ngân sách.</p><label htmlFor="kit-budget">Ngân sách (đồng)</label><input id="kit-budget" type="number" min="0" step="1" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="Ví dụ: 500000" /></section>
      <section><h2>4. Bạn đã có sẵn những gì?</h2><p>Chọn những món bạn dự định tự mang theo. Bạn có thể chọn nhiều món hoặc bỏ qua.</p><div className="kit-owned">{ownedOptions.map((item) => <label className="kit-owned-card" key={item.name}><input type="checkbox" checked={owned.includes(item.name)} onChange={(event) => setOwned(event.target.checked ? [...owned, item.name] : owned.filter((value) => value !== item.name))} /><span className="kit-owned-icon" aria-hidden="true">{item.icon}</span><span className="kit-owned-copy"><strong>{item.name}</strong><small>{item.detail}</small></span><span className="kit-owned-check" aria-hidden="true">✓</span></label>)}</div><p className="kit-owned-count" aria-live="polite">{owned.length ? `Đã chọn ${owned.length} món mang sẵn` : 'Chưa chọn món mang sẵn'}</p></section>
      <button className="kit-submit" type="submit">Tạo bộ đồ dùng cho chuyến đi →</button>
    </form>
    {notice && <p role="status">Thông tin chuyến đi đã sẵn sàng. Tính năng gợi ý đang được chuẩn bị.</p>}
  </main>;
}

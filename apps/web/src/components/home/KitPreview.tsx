import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import './kit-preview.css';

type Scenario = 'PICNIC' | 'DATE' | 'BEACH';
interface Demo { text: string; scenario: Scenario; label: string; people: number; budget: number | null; owned: string | null }
const demos: Demo[] = [
  { text: '5 người đi biển Chủ nhật, tầm 900k, đã có 1 thảm 4 người', scenario: 'BEACH', label: 'Đi biển trong ngày', people: 5, budget: 900000, owned: '1 thảm 4 người' },
  { text: 'Hẹn hò 2 người buổi chiều, khoảng 500 nghìn', scenario: 'DATE', label: 'Hẹn hò buổi chiều', people: 2, budget: 500000, owned: null },
  { text: 'Picnic cả nhà 4 người cuối tuần', scenario: 'PICNIC', label: 'Picnic ăn nhẹ', people: 4, budget: null, owned: null },
];
const STEP_MS = 900;
const snapshots: Record<Scenario, { total: number; lines: { name: string; quantity: number; reason: string; price: number }[] }> = {
  "DATE": {
    "total": 939000,
    "lines": [
      {
        "price": 149000,
        "quantity": 1,
        "name": "Thảm picnic gấp gọn 2 người",
        "reason": "Công dụng seating: cần 2, đã có 0; còn thiếu 2."
      },
      {
        "price": 318000,
        "quantity": 2,
        "name": "Bình nước cá nhân 750 ml",
        "reason": "Công dụng drink_personal: cần 2, đã có 0; còn thiếu 2."
      },
      {
        "price": 118000,
        "quantity": 2,
        "name": "Hộp đựng thực phẩm 600 ml",
        "reason": "Công dụng food_container: cần 2, đã có 0; còn thiếu 2."
      },
      {
        "price": 118000,
        "quantity": 2,
        "name": "Bộ muỗng nĩa đũa cá nhân",
        "reason": "Công dụng utensils: cần 2, đã có 0; còn thiếu 2."
      },
      {
        "price": 158000,
        "quantity": 2,
        "name": "Ly picnic có nắp 350 ml",
        "reason": "Công dụng drink_cup: cần 2, đã có 0; còn thiếu 2."
      },
      {
        "price": 19000,
        "quantity": 1,
        "name": "Khăn giấy khô gói 100 tờ",
        "reason": "Công dụng tissue: cần 10, đã có 0; còn thiếu 10."
      },
      {
        "price": 29000,
        "quantity": 1,
        "name": "Túi thu gom rác 20 lít cuộn 20 túi",
        "reason": "Công dụng trash_bag: cần 2, đã có 0; còn thiếu 2."
      }
    ]
  },
  "PICNIC": {
    "total": 1731000,
    "lines": [
      {
        "price": 229000,
        "quantity": 1,
        "name": "Thảm picnic gấp gọn 4 người",
        "reason": "Công dụng seating: cần 4, đã có 0; còn thiếu 4."
      },
      {
        "price": 636000,
        "quantity": 4,
        "name": "Bình nước cá nhân 750 ml",
        "reason": "Công dụng drink_personal: cần 4, đã có 0; còn thiếu 4."
      },
      {
        "price": 236000,
        "quantity": 4,
        "name": "Hộp đựng thực phẩm 600 ml",
        "reason": "Công dụng food_container: cần 4, đã có 0; còn thiếu 4."
      },
      {
        "price": 236000,
        "quantity": 4,
        "name": "Bộ muỗng nĩa đũa cá nhân",
        "reason": "Công dụng utensils: cần 4, đã có 0; còn thiếu 4."
      },
      {
        "price": 316000,
        "quantity": 4,
        "name": "Ly picnic có nắp 350 ml",
        "reason": "Công dụng drink_cup: cần 4, đã có 0; còn thiếu 4."
      },
      {
        "price": 19000,
        "quantity": 1,
        "name": "Khăn giấy khô gói 100 tờ",
        "reason": "Công dụng tissue: cần 20, đã có 0; còn thiếu 20."
      },
      {
        "price": 29000,
        "quantity": 1,
        "name": "Túi thu gom rác 20 lít cuộn 20 túi",
        "reason": "Công dụng trash_bag: cần 4, đã có 0; còn thiếu 4."
      }
    ]
  },
  "BEACH": {
    "total": 1507000,
    "lines": [
      {
        "price": 89000,
        "quantity": 1,
        "name": "Thảm picnic cá nhân",
        "reason": "Công dụng seating: cần 5, đã có 4; còn thiếu 1."
      },
      {
        "price": 745000,
        "quantity": 5,
        "name": "Bình nước cá nhân 500 ml",
        "reason": "Công dụng drink_personal: cần 5, đã có 0; còn thiếu 5."
      },
      {
        "price": 595000,
        "quantity": 5,
        "name": "Hộp đựng thực phẩm 1.500 ml",
        "reason": "Công dụng food_container: cần 5, đã có 0; còn thiếu 5."
      },
      {
        "price": 0,
        "quantity": 0,
        "name": "Chưa có sản phẩm phù hợp",
        "reason": "Công dụng utensils: cần 5, đã có 0; còn thiếu 5."
      },
      {
        "price": 0,
        "quantity": 0,
        "name": "Chưa có sản phẩm phù hợp",
        "reason": "Công dụng drink_cup: cần 5, đã có 0; còn thiếu 5."
      },
      {
        "price": 19000,
        "quantity": 1,
        "name": "Khăn giấy khô gói 100 tờ",
        "reason": "Công dụng tissue: cần 50, đã có 0; còn thiếu 50."
      },
      {
        "price": 29000,
        "quantity": 1,
        "name": "Túi thu gom rác 20 lít cuộn 20 túi",
        "reason": "Công dụng trash_bag: cần 5, đã có 0; còn thiếu 5."
      }
    ]
  }
};
const tripImages: Record<Scenario, string> = { BEACH: '/home/trip-beach.jpg', DATE: '/home/trip-date.jpg', PICNIC: '/home/trip-picnic.jpg' };

function Simulation({ demo, active, reduced }: { demo: Demo; active: boolean; reduced: boolean }) {
  const [shown, setShown] = useState(0);
  const [characters, setCharacters] = useState(0);
  useEffect(() => {
    if (!active || reduced) return;
    const typing = window.setInterval(() => setCharacters((current) => Math.min(current + 1, demo.text.length)), 28);
    const timers = snapshots[demo.scenario].lines.map((_, i) => window.setTimeout(() => setShown(i + 1), demo.text.length * 28 + (i + 1) * STEP_MS));
    return () => { window.clearInterval(typing); timers.forEach(window.clearTimeout); };
  }, [active, reduced, demo]);
  const visible = reduced ? snapshots[demo.scenario].lines.length : shown;
  const snapshot = snapshots[demo.scenario];
  const overBudget = demo.budget === null ? 0 : Math.max(0, snapshot.total - demo.budget);
  const missing = snapshot.lines.filter((line) => line.quantity === 0).length;
  return <div className="kit-simulation"><p className="kit-simulation-title">✦ &nbsp; HÀNH TRÌNH MINH HỌA</p><p className="kit-simulation-quote" aria-label={demo.text}>{reduced ? demo.text : active ? demo.text.slice(0, characters) : ''}{!reduced && <span className="kit-cursor" aria-hidden="true">|</span>}</p><ol>{snapshot.lines.slice(0, visible).map((item, i) => <li key={item.name + i}><span className="kit-step-icon" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span>{item.name}{item.quantity > 0 ? ' · ' + item.quantity : ''}<small>{item.reason.replace('Công dụng seating:', 'Chỗ ngồi:').replace('Công dụng drink_personal:', 'Bình nước:').replace('Công dụng food_container:', 'Hộp đựng thức ăn:').replace('Công dụng utensils:', 'Dụng cụ ăn uống:').replace('Công dụng drink_cup:', 'Ly uống nước:').replace('Công dụng tissue:', 'Khăn giấy:').replace('Công dụng trash_bag:', 'Túi rác:')}</small></span><b aria-hidden="true">{item.quantity > 0 ? "✓" : "!"}</b></li>)}</ol><p className="kit-simulation-note">Bộ mẫu từ Kit Engine · phí giao ước tính. Giá có thể thay đổi khi tạo bộ.</p>{visible === snapshot.lines.length && <><p className="kit-simulation-total">Tổng mẫu: <strong>{snapshot.total.toLocaleString("vi-VN")} ₫</strong></p>{overBudget > 0 && <p className="kit-preview-warning">Bộ mẫu vượt ngân sách {overBudget.toLocaleString('vi-VN')} ₫.</p>}{missing > 0 && <p className="kit-preview-warning">Còn {missing} mục chưa có sản phẩm phù hợp; tổng mẫu chưa bao gồm các mục này.</p>}</>}</div>;
}

export default function KitPreview() {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, { once: true, amount: 0.15 });
  const reduced = useReducedMotion() ?? false;
  const demo = demos[index];
  return <section ref={root} className="home-section kit-preview" aria-labelledby="kit-preview-title">
    <p className="home-kicker">LỘ TRÌNH CHỌN ĐỒ</p><h2 id="kit-preview-title">Một chuyến đi, một bộ đồ thật vừa vặn.</h2>
    <p className="kit-preview-intro">Chọn một câu chuyện mẫu để khám phá cách bắt đầu chuẩn bị cho chuyến đi.</p>
    <div className="kit-preview-layout"><div className="kit-preview-choices" aria-label="Chọn chuyến đi mẫu">{demos.map((item, i) => <button type="button" key={item.scenario} aria-pressed={index === i} onClick={() => setIndex(i)}><span>0{i + 1}</span>{item.text}</button>)}</div>
      <div className="kit-preview-card"><div className="kit-preview-banner"><img src={tripImages[demo.scenario]} alt="" /><div><p>CHUYẾN ĐI MẪU</p><h3>{demo.label}</h3></div><span aria-hidden="true">✳</span></div><dl><div><dt>Số người</dt><dd>{demo.people} người</dd></div><div><dt>Ngân sách</dt><dd>{demo.budget === null ? 'Không giới hạn' : `${demo.budget.toLocaleString('vi-VN')} ₫`}</dd></div><div><dt>Đã có</dt><dd>{demo.owned ?? 'Chưa có đồ mang sẵn'}</dd></div></dl><Simulation key={demo.scenario} demo={demo} active={inView} reduced={reduced} /><Link className="kit-preview-open" to={`/tao-bo?${new URLSearchParams({ scenario: demo.scenario, people: String(demo.people), ...(demo.budget === null ? {} : { budget: String(demo.budget) }), ...(demo.owned ? { ownedSeatingCapacity: "4" } : {}) }).toString()}`}>Mở bộ này trong Kit Builder <span aria-hidden="true">→</span></Link></div></div>
  </section>;
}

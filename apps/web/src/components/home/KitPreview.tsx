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
const productImages: Record<string, string> = {
  'Thảm picnic gấp gọn 2 người': 'DAY-TM-001', 'Thảm picnic gấp gọn 4 người': 'DAY-TM-002', 'Thảm picnic cá nhân': 'DAY-TM-004',
  'Bình nước cá nhân 750 ml': 'DAY-BL-001', 'Bình nước cá nhân 500 ml': 'DAY-BL-003', 'Hộp đựng thực phẩm 600 ml': 'DAY-HD-002', 'Hộp đựng thực phẩm 1.500 ml': 'DAY-HD-003',
  'Bộ muỗng nĩa đũa cá nhân': 'DAY-PK-002', 'Ly picnic có nắp 350 ml': 'DAY-BL-002', 'Khăn giấy khô gói 100 tờ': 'DAY-VS-002', 'Túi thu gom rác 20 lít cuộn 20 túi': 'DAY-VS-001',
};
function KitDemo({ demo, active, reduced, selected, choose }: { demo: Demo; active: boolean; reduced: boolean; selected: number; choose: (index: number) => void }) {
  const [shown, setShown] = useState(0); const [characters, setCharacters] = useState(0);
  const snapshot = snapshots[demo.scenario];
  useEffect(() => {
    if (!active || reduced) return;
    let count = 0;
    const typing = window.setInterval(() => { count = Math.min(count + 1, demo.text.length); setCharacters(count); if (count === demo.text.length) window.clearInterval(typing); }, 28);
    const timers = snapshot.lines.map((_,index) => window.setTimeout(() => setShown(index + 1), demo.text.length * 28 + (index + 1) * STEP_MS));
    return () => { window.clearInterval(typing); timers.forEach(window.clearTimeout); };
  }, [active, reduced, demo, snapshot]);
  const visible = reduced ? snapshot.lines.length : shown;
  const overBudget = demo.budget === null ? 0 : Math.max(0, snapshot.total - demo.budget);
  const missing = snapshot.lines.filter(line => line.quantity === 0).length;
  const subtotal = snapshot.lines.slice(0,visible).reduce((sum,line) => sum + line.price,0);
  return <div className="kit-showcase"><div className="kit-controls"><div className="kit-ask"><p className="kit-ask-title"><span aria-hidden="true">✦</span>Khách kể chuyến đi bằng một câu</p><p className="kit-ask-quote" aria-label={demo.text}>“{reduced ? demo.text : active ? demo.text.slice(0,characters) : ''}”{!reduced && <span className="kit-cursor" aria-hidden="true">|</span>}</p>
    <div className="kit-preview-choices" role="group" aria-label="Câu mẫu">{demos.map((item,index) => <button type="button" key={item.scenario} aria-pressed={selected === index} onClick={() => choose(index)}>{item.text}</button>)}</div>
    <small>Ví dụ minh họa từ quy tắc DAYORA, giá theo thời điểm soạn. AI chỉ đọc nhu cầu, món và giá do quy tắc chọn.</small></div><Link className="kit-try" to="/tao-bo">Tự kể chuyến đi của bạn <span aria-hidden="true">→</span></Link></div>
    <div className="kit-route"><div className="kit-route-head"><h3>Lộ trình chọn đồ</h3><span role="status">{visible === snapshot.lines.length ? 'Đã minh họa' : active ? 'Đang gợi ý…' : 'Ví dụ'}</span></div>
      <ol className="kit-route-list"><li className="kit-route-step"><span className="kit-route-dot" aria-hidden="true">1</span><div><h4>Hiểu nhu cầu</h4><dl className="kit-route-facts"><div><dt>Chuyến đi</dt><dd>{demo.label}</dd></div><div><dt>Số người</dt><dd>{demo.people} người</dd></div><div><dt>Ngân sách</dt><dd>{demo.budget === null ? 'Không giới hạn' : demo.budget.toLocaleString('vi-VN') + ' ₫'}</dd></div><div><dt>Đã có</dt><dd>{demo.owned ?? 'Chưa có đồ mang sẵn'}</dd></div></dl></div></li>
      <li className="kit-route-step"><span className="kit-route-dot" aria-hidden="true">2</span><div><h4>Áp quy tắc DAYORA</h4><p>Định mức theo người, sức chứa thảm, trừ đồ đã có và giữ món thiết yếu.</p></div></li>
      {snapshot.lines.map((item,index) => <li key={item.name + index} className="kit-route-step kit-route-pick" data-shown={index < visible} aria-hidden={index >= visible}><span className="kit-route-dot" aria-hidden="true">{index + 3}</span><div className="kit-pick-card">{productImages[item.name] ? <img src={'/products/' + productImages[item.name] + '.jpg'} alt="" loading="lazy" /> : <span className="kit-pick-missing" aria-hidden="true">!</span>}<div><h4>{item.name}{item.quantity > 0 && <b> × {item.quantity}</b>}</h4><p>{item.reason.replace('Công dụng seating:', 'Chỗ ngồi:').replace('Công dụng drink_personal:', 'Bình nước:').replace('Công dụng food_container:', 'Hộp đựng thức ăn:').replace('Công dụng utensils:', 'Dụng cụ ăn uống:').replace('Công dụng drink_cup:', 'Ly uống nước:').replace('Công dụng tissue:', 'Khăn giấy:').replace('Công dụng trash_bag:', 'Túi rác:')}</p></div><strong>{item.quantity > 0 ? item.price.toLocaleString('vi-VN') + ' ₫' : 'Chưa đủ'}</strong></div></li>)}</ol>
      <p className="kit-route-total">Tiền hàng đã chọn<strong>{subtotal.toLocaleString('vi-VN')} ₫</strong></p>
      <div className="kit-route-summary" aria-live="polite">{visible === snapshot.lines.length && <><p>Tổng mẫu: <strong>{snapshot.total.toLocaleString('vi-VN')} ₫</strong>, gồm phí giao ước tính.</p>{overBudget > 0 && <p className="kit-preview-warning">Bộ mẫu vượt ngân sách {overBudget.toLocaleString('vi-VN')} ₫.</p>}{missing > 0 && <p className="kit-preview-warning">Còn {missing} mục chưa có sản phẩm phù hợp. Tổng mẫu chưa bao gồm các mục này.</p>}</>}</div>
      <Link className="kit-preview-open" to={'/tao-bo?' + new URLSearchParams({ scenario: demo.scenario, people: String(demo.people), ...(demo.budget === null ? {} : { budget: String(demo.budget) }), ...(demo.owned ? { ownedSeatingCapacity: '4' } : {}) }).toString()}>Mở bộ này trong Kit Builder <span aria-hidden="true">→</span></Link>
    </div>
  </div>;
}
export default function KitPreview() {
  const [index,setIndex] = useState(0); const [replay,setReplay] = useState(0);
  const root = useRef<HTMLElement>(null); const inView = useInView(root,{ once:true, amount:.15 }); const reduced = useReducedMotion() ?? false;
  return <section ref={root} className="kit-preview" aria-label="Minh họa tạo bộ theo chuyến đi"><KitDemo key={demos[index].scenario + '-' + replay} demo={demos[index]} active={inView} reduced={reduced} selected={index} choose={value => {setIndex(value);setReplay(current => current + 1);}} /></section>;
}

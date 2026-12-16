/**
 * Bộ minh họa theo tình huống ở trang chủ, dẫn sang Kit Builder để tính theo dữ liệu thực.
 */

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import './kit-preview.css';

import { kitDemos as demos, demoTotals, type KitDemoData } from './kit-demo-data';

const STEP_MS = 900;
/**
 * Trình bày nhu cầu, các món minh họa và tổng tiền của một tình huống mẫu.
 */
function KitDemo({ demo, active, reduced, selected, choose }: { demo: KitDemoData; active: boolean; reduced: boolean; selected: number; choose: (index: number) => void }) {
  const [shown, setShown] = useState(0); const [characters, setCharacters] = useState(0);
  const totals = demoTotals(demo.items);
  useEffect(() => {
    if (!active || reduced) return;
    let count = 0;
    const typing = window.setInterval(() => { count = Math.min(count + 1, demo.text.length); setCharacters(count); if (count === demo.text.length) window.clearInterval(typing); }, 28);
    const timers = demo.items.map((_,index) => window.setTimeout(() => setShown(index + 1), demo.text.length * 28 + (index + 1) * STEP_MS));
    return () => { window.clearInterval(typing); timers.forEach(window.clearTimeout); };
  }, [active, reduced, demo]);
  const visible = reduced ? demo.items.length : shown;
  const overBudget = demo.budget === null ? 0 : Math.max(0, totals.total - demo.budget);
  const subtotal = demo.items.slice(0,visible).reduce((sum,line) => sum + line.unitPrice * line.quantity,0);
  return <div className="kit-showcase"><div className="kit-controls"><div className="kit-ask"><p className="kit-ask-title"><span aria-hidden="true">✦</span>Khách kể chuyến đi bằng một câu</p><p className="kit-ask-quote" aria-label={demo.text}>“{reduced ? demo.text : active ? demo.text.slice(0,characters) : ''}”{!reduced && <span className="kit-cursor" aria-hidden="true">|</span>}</p>
    <div className="kit-preview-choices" role="group" aria-label="Câu mẫu">{demos.map((item,index) => <button type="button" key={item.scenario} aria-pressed={selected === index} onClick={() => choose(index)}>{item.text}</button>)}</div>
    <small>Ví dụ minh họa các món thiết yếu, giá theo thời điểm soạn. Khi mở Tạo bộ, giá và hàng được kiểm tra lại theo dữ liệu hiện hành.</small></div><Link className="kit-try" to="/tao-bo">Tự kể chuyến đi của bạn <span aria-hidden="true">→</span></Link></div>
    <div className="kit-route"><div className="kit-route-head"><h3>Lộ trình chọn đồ</h3><span role="status">{visible === demo.items.length ? 'Xong' : active ? 'Đang gợi ý…' : 'Ví dụ'}</span></div>
      <ol className="kit-route-list"><li className="kit-route-step"><span className="kit-route-dot" aria-hidden="true">1</span><div><h4>Hiểu nhu cầu</h4><dl className="kit-route-facts"><div><dt>Chuyến đi</dt><dd>{demo.label}</dd></div><div><dt>Số người</dt><dd>{demo.people} người</dd></div><div><dt>Ngân sách</dt><dd>{demo.budget === null ? 'Không giới hạn' : demo.budget.toLocaleString('vi-VN') + ' ₫'}</dd></div><div><dt>Đã có</dt><dd>{demo.owned ?? 'Chưa có đồ mang sẵn'}</dd></div></dl></div></li>
      <li className="kit-route-step"><span className="kit-route-dot" aria-hidden="true">2</span><div><h4>Áp quy tắc DAYORA</h4><p>Định mức theo người, sức chứa thảm, trừ đồ đã có và giữ món thiết yếu.</p></div></li>
      {demo.items.map((item,index) => <li key={item.skuCode} className="kit-route-step kit-route-pick" data-shown={index < visible} aria-hidden={index >= visible}><span className="kit-route-dot" aria-hidden="true">{index + 3}</span><div className="kit-pick-card"><img src={'/products/' + item.skuCode + '.jpg'} alt="" loading="lazy" /><div><span className="kit-pick-label">{item.label}</span><h4>{item.name}<b> × {item.quantity}</b></h4><p>{item.reason}</p></div><strong>{(item.unitPrice * item.quantity).toLocaleString('vi-VN')} ₫</strong></div></li>)}</ol>
      <p className="kit-route-total">Tiền hàng đã chọn<strong>{subtotal.toLocaleString('vi-VN')} ₫</strong></p>
      <div className="kit-route-summary" aria-live="polite">{visible === demo.items.length && <><p>Đủ món thiết yếu · tổng tạm tính <strong>{totals.total.toLocaleString('vi-VN')} ₫</strong> (gồm {totals.shipping.toLocaleString('vi-VN')} ₫ phí giao){demo.budget !== null && overBudget === 0 ? ', trong ngân sách' : ''}.</p>{overBudget > 0 && <p className="kit-preview-warning">Bộ mẫu vượt ngân sách {overBudget.toLocaleString('vi-VN')} ₫.</p>}</>}</div>
      <Link className="kit-preview-open" to={'/tao-bo?' + new URLSearchParams({ scenario: demo.scenario, people: String(demo.people), ...(demo.budget === null ? {} : { budget: String(demo.budget) }), ...(demo.owned ? { ownedSeatingCapacity: '4' } : {}) }).toString()}>Mở bộ này để đặt <span aria-hidden="true">→</span></Link>
    </div>
  </div>;
}
/**
 * Chọn tình huống minh họa và cung cấp liên kết sang trang tạo bộ.
 */
export default function KitPreview() {
  const [index,setIndex] = useState(0); const [replay,setReplay] = useState(0);
  const root = useRef<HTMLElement>(null); const inView = useInView(root,{ once:true, amount:.15 }); const reduced = useReducedMotion() ?? false;
  return <section ref={root} className="kit-preview" aria-label="Minh họa tạo bộ theo chuyến đi"><KitDemo key={demos[index].scenario + '-' + replay} demo={demos[index]} active={inView} reduced={reduced} selected={index} choose={value => {setIndex(value);setReplay(current => current + 1);}} /></section>;
}

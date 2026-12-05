import { useState } from 'react';
import './kit-preview.css';

type Scenario = 'PICNIC' | 'DATE' | 'BEACH';
interface Demo { text: string; scenario: Scenario; label: string; people: number; budget: number | null; owned: string | null }
const demos: Demo[] = [
  { text: '5 người đi biển Chủ nhật, tầm 900k, đã có 1 thảm 4 người', scenario: 'BEACH', label: 'Đi biển trong ngày', people: 5, budget: 900000, owned: '1 thảm 4 người' },
  { text: 'Hẹn hò 2 người buổi chiều, khoảng 500 nghìn', scenario: 'DATE', label: 'Hẹn hò buổi chiều', people: 2, budget: 500000, owned: null },
  { text: 'Picnic cả nhà 4 người cuối tuần', scenario: 'PICNIC', label: 'Picnic ăn nhẹ', people: 4, budget: null, owned: null },
];
const tripImages: Record<Scenario, string> = { BEACH: '/home/trip-beach.jpg', DATE: '/home/trip-date.jpg', PICNIC: '/home/trip-picnic.jpg' };

export default function KitPreview() {
  const [index, setIndex] = useState(0);
  const demo = demos[index];
  return <section className="home-section kit-preview" aria-labelledby="kit-preview-title">
    <p className="home-kicker">LỘ TRÌNH CHỌN ĐỒ</p><h2 id="kit-preview-title">Một chuyến đi, một bộ đồ thật vừa vặn.</h2>
    <p className="kit-preview-intro">Chọn một câu chuyện mẫu để khám phá cách bắt đầu chuẩn bị cho chuyến đi.</p>
    <div className="kit-preview-layout"><div className="kit-preview-choices" aria-label="Chọn chuyến đi mẫu">{demos.map((item, i) => <button type="button" key={item.scenario} aria-pressed={index === i} onClick={() => setIndex(i)}><span>0{i + 1}</span>{item.text}</button>)}</div>
      <div className="kit-preview-card"><div className="kit-preview-banner"><img src={tripImages[demo.scenario]} alt="" /><div><p>CHUYẾN ĐI MẪU</p><h3>{demo.label}</h3></div><span aria-hidden="true">✳</span></div><dl><div><dt>Số người</dt><dd>{demo.people} người</dd></div><div><dt>Ngân sách</dt><dd>{demo.budget === null ? 'Không giới hạn' : `${demo.budget.toLocaleString('vi-VN')} ₫`}</dd></div><div><dt>Đã có</dt><dd>{demo.owned ?? 'Chưa có đồ mang sẵn'}</dd></div></dl>{demo.owned && <small>Hãy chọn lại đồ đã có trong trang tạo bộ.</small>}</div></div>
  </section>;
}

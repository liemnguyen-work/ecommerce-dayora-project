/**
 * Trang giới thiệu DAYORA và các câu hỏi thường gặp.
 */

import { Link } from 'react-router-dom';
import { Rise } from '../components/home/HomeMotion';
import AboutFaqItem from '../components/home/AboutFaqItem';
import { aboutFaqs } from '../components/home/about-faqs';
import '../about.css';

const promises = [
  { title: 'Vừa đủ cho chuyến đi', text: 'Chuẩn bị theo chuyến đi và số người. Đồ cá nhân tính theo từng người, đồ dùng chung tính cho cả nhóm và trừ những món bạn đã có.' },
  { title: 'Giá minh bạch', text: 'Giá sản phẩm, voucher và phí giao được tính lại trước khi đặt hàng. Bạn xem tổng tiền và các thay đổi trước khi xác nhận.' },
  { title: 'Tự do đổi món', text: 'Gợi ý là điểm bắt đầu. Bạn có thể đổi mẫu, chọn màu và điều chỉnh số lượng để bộ đồ phù hợp hơn với nhu cầu.' },
];
const team = [
  ['Liêm', 'Trưởng nhóm, phân tích yêu cầu'], ['Đạt', 'Thiết kế sản phẩm UI/UX'],
  ['Thành', 'Frontend khách hàng'], ['Phúc', 'Frontend quản trị'],
  ['Hoàn', 'Backend giao dịch'], ['Châu', 'Backend dữ liệu và quản trị'],
  ['Ngọc', 'Kiểm thử chất lượng'], ['Kiệt', 'DevOps và triển khai'],
];
/**
 * Ghép nội dung giới thiệu, hình ảnh và vùng hỏi đáp tương tác.
 */
export default function AboutPage() {
  return <main className="about-page" aria-label="Về chúng tôi">
    <Rise><section className="about-hero" aria-labelledby="about-title">
      <div><p className="about-eyebrow">Về DAYORA</p><h1 id="about-title">Gói gọn đồ dùng,<br />mở trọn <span className="about-mark">cuộc vui.</span></h1>
        <p className="about-intro">DAYORA bắt đầu từ câu hỏi quen thuộc trước mỗi chuyến đi trong ngày: mang gì cho đủ? Chúng tôi giúp bạn chuẩn bị thảm, bình nước, hộp đựng và những món nhỏ cần thiết theo chuyến đi và số người, để có thêm thời gian dành cho nhau.</p></div>
      <img src="/brand/logo-badge-480.png" alt="Logo DAYORA" className="about-logo" width="480" height="480" />
    </section></Rise>
    <Rise><section className="about-split" aria-labelledby="about-trips-title">
      <div className="about-story-image"><img src="/home/story-3.jpg" alt="Bộ đồ picnic cho bốn người xếp ngay ngắn trên thảm" loading="lazy" width="1130" height="636" /></div>
      <div className="about-story-content"><p className="about-eyebrow">Ba chuyến đi</p><h2 id="about-trips-title">Picnic, hẹn hò, đi biển</h2>
        <p>Mỗi chuyến đi cần một bộ đồ khác nhau. Picnic cần chỗ ngồi và hộp đựng cho cả nhà. Buổi hẹn có thể gọn hơn với hai chiếc ly. Một ngày bên biển cần chú ý giữ mát và chuẩn bị đồ vệ sinh. DAYORA giúp bạn phân biệt món thiết yếu, món tùy chọn và phần còn thiếu.</p>
        <Link to="/tao-bo" className="about-action">Tạo bộ cho chuyến đi <span aria-hidden="true">→</span></Link>
      </div>
    </section></Rise>
    <section className="about-promises" aria-labelledby="about-promises-title"><h2 id="about-promises-title">Điều chúng tôi giữ</h2>
      <div className="promise-grid">{promises.map(promise => <Rise key={promise.title}><article className="promise-card"><h3>{promise.title}</h3><p>{promise.text}</p></article></Rise>)}</div>
    </section>
    <section className="about-team" aria-labelledby="about-team-title"><div className="about-section-intro"><h2 id="about-team-title">Đội ngũ</h2><p>Tám thành viên, mỗi người một vai, cùng xây dựng DAYORA trong đồ án môn học.</p></div>
      <div className="team-grid">{team.map(([name, role]) => <Rise key={name}><article className="team-card"><div className="team-avatar" aria-hidden="true">{name.charAt(0)}</div><h3>{name}</h3><p>{role}</p></article></Rise>)}</div>
    </section>
    <section className="about-faq" aria-labelledby="about-faq-title"><div><p className="about-eyebrow">Hỏi đáp</p><h2 id="about-faq-title">Giải đáp nhanh</h2></div><div className="about-faq-list">{aboutFaqs.map(faq => <AboutFaqItem key={faq.question} {...faq} />)}</div></section>
  </main>;
}

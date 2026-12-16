/**
 * Mục hỏi đáp mở rộng tại trang giới thiệu.
 */

import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
/**
 * Cho phép mở hoặc thu gọn câu trả lời bằng thao tác nhấn.
 */
export default function AboutFaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false); const id = useId(); const reduced = useReducedMotion();
  return <div className="about-faq-item" data-open={open}>
    <button type="button" id={id + '-question'} aria-expanded={open} aria-controls={id + '-answer'} onClick={() => setOpen(value => !value)}>{question}<span className="about-faq-plus" aria-hidden="true">+</span></button>
    <motion.div id={id + '-answer'} role="region" aria-labelledby={id + '-question'} aria-hidden={!open} inert={!open} className="about-faq-answer" initial={false} animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }} transition={{ duration: reduced ? 0 : .24 }}><p>{answer}</p></motion.div>
  </div>;
}

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
export default function BackToTop() {
  const [progress, setProgress] = useState(0); const reduced = useReducedMotion();
  useEffect(() => {
    let frame = 0;
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { const distance = document.documentElement.scrollHeight - innerHeight; setProgress(distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0); }); };
    window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); update();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return progress > .06 ? <button type="button" className="storefront-back-top" aria-label="Về đầu trang" onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })}><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" pathLength="100" /><circle cx="24" cy="24" r="21" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progress * 100} /></svg><span aria-hidden="true">↑</span></button> : null;
}

// İçerik ilk görünüşünde bir kez belirir; sayılar bir kez sayar.
import { animate, still, profile } from './motion.js';
export function mountReveal() {
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  if (still) return;
  const count = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      count.unobserve(e.target);
      const to = +e.target.dataset.count, t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 900); e.target.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-count]').forEach((el) => count.observe(el));

  // illüstrasyonların çok hafif dikey kayması
  if (profile === 'high') document.querySelectorAll('.art[data-parallax]').forEach((el) => {
    const img = el.querySelector('img'), k = +el.dataset.parallax || 0.04;
    let top = 0, h = 0, cur = null;
    const measure = () => { const r = el.getBoundingClientRect(); top = r.top + scrollY; h = r.height; };
    measure(); new ResizeObserver(measure).observe(document.body);
    animate(el, () => {
      const to = Math.max(-0.038 * h, Math.min(0.038 * h, (scrollY + innerHeight / 2 - top - h / 2) * k));
      cur = cur === null ? to : cur + (to - cur) * 0.12;
      img.style.transform = `translate3d(0,${cur.toFixed(2)}px,0)`;
    });
  });
}

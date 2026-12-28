// Bütün sürekli animasyonlar tek requestAnimationFrame döngüsünde. Görünmeyen öğe ve arka plandaki sekme durur.
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = matchMedia('(max-width: 700px), (pointer: coarse)').matches;

const items = new Set();
let raf = 0, last = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  let any = false;
  for (const it of items) if (it.on) { any = true; it.fn(now / 1000, dt); }
  raf = any && !document.hidden ? requestAnimationFrame(tick) : 0;
}
const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
document.addEventListener('visibilitychange', wake);

const io = new IntersectionObserver((es) => {
  for (const e of es) for (const it of items) if (it.el === e.target) it.on = e.isIntersecting;
  wake();
}, { rootMargin: '80px' });

export function animate(el, fn) {
  items.add({ el, fn, on: false });
  io.observe(el);
}

// Hareket tercihleri, performans profili ve tek ortak animasyon döngüsü.
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
const c = navigator.connection || {};
const weak = (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || c.saveData;
// high: bütün katmanlar · medium: daha az yıldız, parallax yok · low: hareketsiz bulut, canvas'sız araç
export const profile = still || weak ? 'low' : small || (navigator.hardwareConcurrency || 8) <= 4 ? 'medium' : 'high';
document.documentElement.dataset.profil = profile;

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

// Öğe ekrandayken her karede çalışır; ekran dışında ve arka plan sekmesinde durur.
export function animate(el, fn) {
  const it = { el, fn, on: false };
  items.add(it); io.observe(el);
  return () => { items.delete(it); io.unobserve(el); };
}
// Gerektiğinde uyanan görev: fn false dönünce uyur, wake() ile yeniden başlar.
export function task(fn) {
  const it = { fn: (t, dt) => { if (fn(t, dt) === false) it.on = false; }, on: false };
  items.add(it);
  return () => { it.on = true; wake(); };
}
export const debounce = (fn, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };
export const idle = (fn) => {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 150));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
};

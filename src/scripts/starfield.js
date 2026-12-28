// Yıldızlar: tohumlu dağılım, her açılışta aynı yerde. Saat ilerledikçe birer birer görünür.
import { animate, small, still, profile, debounce } from './motion.js';
import { visibleStars } from './twilight.js';

function seeded(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function mountStars(cv, twilight) {
  const c = cv.getContext('2d'), max = small ? 19 : 40, r = seeded(1973), dpr = Math.min(small ? 1.5 : 2, devicePixelRatio || 1);
  // ilk yıldız ana görseldeki tek yıldızın yerinde
  const S = [{ hero: true, b: 1.15, o: 0.9, p: 0, s: 9 }];
  while (S.length < max) {
    const s = { x: 0.03 + 0.94 * r(), y: 0.04 + 0.7 * Math.pow(r(), 1.25) };
    const near = S.some((q) => !q.hero && Math.hypot((q.x - s.x) * 1.6, q.y - s.y) < 0.075);
    if (near && r() > 0.12) continue;
    const k = r();
    s.b = (k < 0.7 ? 0.6 + 0.5 * r() : k < 0.95 ? 1.1 + 0.5 * r() : 1.6 + 0.6 * r()) / 2;
    s.o = 0.62 + 0.38 * r(); s.p = r() < 0.22 ? 6.28 * r() : 0; s.s = 6 + 8 * r(); s.w = r() < 0.18;
    S.push(s);
  }
  let W = 0, H = 0, t = twilight.time, drawn = -9;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); draw(0); };
  function draw(time) {
    drawn = time;
    c.clearRect(0, 0, W, H);
    const n = visibleStars(t, max), portrait = W < H;
    const w = portrait ? Math.min(1.5 * H, 2.3 * W) : Math.max(W, 1.5 * H), h = w * 0.5628;
    S.forEach((s, i) => {
      const a = Math.min(1, Math.max(0, n - i));
      if (!a) return;
      let x = s.x * W, y = s.y * H;
      if (s.hero) { x = W / 2 + (portrait ? 0.62 - 0.5 : 0.78 - 0.5) * w; y = (portrait ? 0.57 : 0.53) * H - 0.52 * h + (portrait ? 0.05 : 0.184) * h; y += t * H * 0.06; }
      const tw = s.p && !still ? 1 + 0.1 * Math.sin((time * 6.283) / s.s + s.p) : 1;
      c.globalAlpha = a * s.o * tw; c.fillStyle = s.w ? '#ffe2cc' : '#dce6f4';
      c.beginPath(); c.arc(x, y, Math.max(s.b, dpr < 1.5 ? 0.62 : 0.4), 0, 7); c.fill();
      if (s.b > 0.75) { c.globalAlpha *= 0.12; c.beginPath(); c.arc(x, y, s.b * 3.2, 0, 7); c.fill(); }
    });
    c.globalAlpha = 1;
  }
  size();
  new ResizeObserver(debounce(size, 120)).observe(cv);
  twilight.on((v) => { t = v; draw(performance.now() / 1000); });
  if (!still && profile !== 'low') animate(cv, (time) => { if (time - drawn > 0.12) draw(time); });
}

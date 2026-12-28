import { animate, small, still } from './loop.js';

// ---------- menü
const nav = document.getElementById('nav');
if (nav) {
  const solid = () => nav.toggleAttribute('data-solid', scrollY > 24);
  solid();
  addEventListener('scroll', solid, { passive: true });
  const menu = document.getElementById('menu');
  document.getElementById('menu-ac').addEventListener('click', () => { menu.showModal(); lock(true); });
  document.getElementById('menu-kapat').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => lock(false));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });
  matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches && menu.open) menu.close(); });
}
export function lock(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; }

// ---------- ilk görünüşte bir kez beliren içerik
const reveal = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
document.querySelectorAll('[data-reveal]').forEach((el) => {
  if (el.dataset.reveal === 'mask') {
    const s = document.createElement('span');
    s.className = 'mask-in'; s.append(...el.childNodes); el.append(s); el.classList.add('is-ready');
  }
  reveal.observe(el);
});
window.__hazir = true;

// ---------- sayılar
const count = new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) {
    count.unobserve(e.target);
    const to = +e.target.dataset.count, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 800); e.target.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}, { threshold: 0.4 });
if (!still) document.querySelectorAll('[data-count]').forEach((el) => count.observe(el));

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// ---------- illüstrasyon parallax'ı
if (!still && !small) {
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    const img = el.querySelector('img'), k = +el.dataset.parallax || 0.06;
    let top = 0, h = 0, cur = null;
    const measure = () => { const r = el.getBoundingClientRect(); top = r.top + scrollY; h = r.height; };
    measure();
    new ResizeObserver(measure).observe(document.body);
    animate(el, () => {
      const to = Math.max(-0.055 * h, Math.min(0.055 * h, (scrollY + innerHeight / 2 - top - h / 2) * k));
      cur = cur === null ? to : cur + (to - cur) * 0.14;
      img.style.transform = `translate3d(0,${cur.toFixed(2)}px,0)`;
    });
  });
}

// ---------- rüzgârın taşıdığı birkaç parçacık
if (!still) {
  document.querySelectorAll('canvas[data-dust]').forEach((cv) => {
    const c = cv.getContext('2d'), n = small ? 7 : +cv.dataset.dust || 16, dpr = Math.min(1.5, devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); new ResizeObserver(size).observe(cv);
    const P = Array.from({ length: n }, (_, i) => ({ x: Math.random(), y: 0.08 + 0.84 * ((i * 0.618) % 1), z: Math.random(), p: Math.random() * 6.28, warm: i % 4 === 0 }));
    animate(cv, (t, dt) => {
      c.clearRect(0, 0, W, H);
      const g = 0.5 + 0.5 * Math.sin(t * 0.4 + Math.sin(t * 0.17));
      for (const p of P) {
        p.x += dt * (0.008 + 0.03 * g) * (0.5 + p.z);
        if (p.x > 1.04) { p.x = -0.04; p.y = 0.08 + 0.84 * Math.random(); }
        const x = p.x * W, y = (p.y - p.x * 0.07) * H + Math.sin(t * 0.5 + p.p) * 9;
        c.globalAlpha = (0.18 + 0.42 * p.z) * Math.min(1, p.x * 8, (1.04 - p.x) * 8) * (0.45 + 0.55 * g);
        c.fillStyle = p.warm ? '#f6b497' : '#a9bccf';
        c.save(); c.translate(x, y); c.rotate(-0.4 + 0.5 * Math.sin(t * 0.6 + p.p));
        c.fillRect(-2.5 - p.z * 2, -0.8, 5 + p.z * 4, 1.4 + p.z); c.restore();
      }
    });
  });
}

// ---------- pencereler (yerel <dialog>: odak tuzağı, ESC ve odağın geri dönüşü tarayıcıdan)
export function openModal(d) {
  d.showModal(); d.scrollTop = 0; lock(true);
}
export function closeModal(d) {
  if (still) return d.close();
  d.classList.add('is-closing');
  setTimeout(() => { d.classList.remove('is-closing'); d.close(); }, 200);
}
document.querySelectorAll('dialog.modal').forEach((d) => {
  d.addEventListener('close', () => lock(false));
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(d); });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closeModal(d); });
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]');
  if (b) openModal(document.getElementById(b.dataset.open));
});

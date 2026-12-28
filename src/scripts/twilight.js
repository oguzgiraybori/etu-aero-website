// TwilightController: sayfadaki yer → günün saati (0 gün batımı, 1 zifir).
// Saat, bölümlerin data-time değerlerinden hesaplanır; araya yeni bölüm girse de geçiş bozulmaz.
import { task, still, small, profile, debounce, idle } from './motion.js';

// gökyüzü aşamalarının tam görüldüğü saatler
export const FAZ = [0.03, 0.24, 0.45, 0.66, 0.86, 1];
// saat → [ufkun batışı (svh), yıldız, sıcak ışık, sis, bulut, ön karartma]
const TABLO = [
  [0, 0, 0.55, 1, 0.10, 0.55, 0],
  [0.15, 33, 0.60, 0.78, 0.16, 0.62, 0.10],
  [0.35, 40, 0.78, 0.45, 0.24, 0.60, 0.24],
  [0.55, 42, 0.92, 0.26, 0.30, 0.46, 0.34],
  [0.78, 40, 1, 0.14, 0.20, 0.28, 0.44],
  [0.92, 40, 1, 0.05, 0.10, 0.14, 0.52],
  [1, 42, 1, 0, 0.05, 0.06, 0.6],
];
const ADLAR = ['--sink', '--star-opacity', '--warm-light-intensity', '--fog-opacity', '--cloud-opacity', '--foreground-darkness'];
export const visibleStars = (t, max) => {
  const k = [[0, 1], [0.15, 3], [0.35, 8], [0.55, 14], [0.78, 22], [0.92, 30], [1, 40]];
  let i = 1; while (i < k.length - 1 && t > k[i][0]) i++;
  const [a, x] = k[i - 1], [b, y] = k[i];
  return Math.min(max, (x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)))) * (max < 30 ? 0.5 : 1) + (max < 30 ? 0.5 : 0));
};
const row = (t) => {
  let i = 1; while (i < TABLO.length - 1 && t > TABLO[i][0]) i++;
  const a = TABLO[i - 1], b = TABLO[i], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
};

export function mountTwilight(sky) {
  const imgs = [...sky.querySelectorAll('[data-faz]')], subs = new Set();
  const start = +sky.dataset.start || 0;
  let points = [[0, start], [1, 1]], now = -1, goal = start;

  function measure() {
    const vh = innerHeight, max = Math.max(1, document.documentElement.scrollHeight - vh);
    const list = [[0, start]];
    for (const el of document.querySelectorAll('[data-time]')) {
      const r = el.getBoundingClientRect(), y = r.top + scrollY + Math.min(r.height, vh) / 2 - vh / 2;
      list.push([Math.max(0, y), +el.dataset.time]);
    }
    const foot = document.querySelector('.footer');
    if (foot) list.push([foot.getBoundingClientRect().top + scrollY - vh * 0.75, Math.max(start, 0.92)]);
    list.push([max, foot ? 1 : start]);
    list.sort((a, b) => a[0] - b[0]);
    // kısa sayfada konumlar çakışırsa saat yine geriye gitmez
    points = list.reduce((o, p) => { const q = o.at(-1); if (q && p[0] - q[0] < 1) q[1] = Math.max(q[1], p[1]); else o.push([p[0], Math.max(p[1], q ? q[1] : 0)]); return o; }, []);
    read();
  }
  function read() {
    const y = Math.max(0, scrollY);
    let i = 1; while (i < points.length - 1 && y > points[i][0]) i++;
    const [a, x] = points[i - 1], [b, z] = points[i] || points[i - 1];
    goal = x + (z - x) * Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
    wake();
  }
  function paint(t) {
    const v = row(t);
    sky.style.setProperty('--time-progress', t.toFixed(4));
    ADLAR.forEach((n, i) => sky.style.setProperty(n, v[i].toFixed(3)));
    let k = 0; while (k < FAZ.length - 2 && t > FAZ[k + 1]) k++;
    const f = Math.min(1, Math.max(0, (t - FAZ[k]) / (FAZ[k + 1] - FAZ[k])));
    // en çok iki aşama aynı anda çizilir: alttaki tam, üstteki saydam
    imgs.forEach((im, i) => {
      const hazir = im.complete && im.naturalWidth > 0;
      const o = i === k ? 1 : i === k + 1 ? f : 0;
      im.style.opacity = o; im.style.visibility = o > 0.002 && hazir ? 'visible' : 'hidden';
      if (o && !hazir) yukle(im);
    });
    // aşama görseli henüz inmediyse hazır olan en yakını görünür
    if (!(imgs[k].complete && imgs[k].naturalWidth)) {
      const yedek = imgs.filter((im) => im.complete && im.naturalWidth).sort((a, b) => Math.abs(imgs.indexOf(a) - k) - Math.abs(imgs.indexOf(b) - k))[0];
      if (yedek) { yedek.style.visibility = 'visible'; yedek.style.opacity = 1; }
    }
    subs.forEach((fn) => fn(t));
  }
  function yukle(im) {
    if (im.dataset.src) {
      const dar = matchMedia('(max-aspect-ratio: 1/1)').matches && im.dataset.dar;
      im.src = dar || im.dataset.src; delete im.dataset.src;
      im.addEventListener('load', () => paint(now < 0 ? goal : now), { once: true });
    }
  }
  const tau = still ? 0 : small ? 0.12 : 0.17;
  const wake = task((_, dt) => {
    now = now < 0 || !tau ? goal : now + (goal - now) * (1 - Math.exp(-dt / tau));
    if (Math.abs(goal - now) < 0.0004) now = goal;
    paint(now);
    return now !== goal;
  });

  imgs.forEach((im) => im.classList.remove('is-ilk'));
  measure(); now = goal; paint(now);
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', debounce(measure, 120));
  new ResizeObserver(debounce(measure, 120)).observe(document.body);
  idle(() => imgs.forEach(yukle));

  // fareyle çok hafif derinlik (en çok 2–6 px)
  if (profile === 'high' && matchMedia('(hover: hover)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0;
    const root = document.documentElement;
    const go = task((_, dt) => {
      const k = 1 - Math.exp(-dt / 0.55);
      x += (tx - x) * k; y += (ty - y) * k;
      sky.style.setProperty('--mx', x.toFixed(3)); sky.style.setProperty('--my', y.toFixed(3));
      const c = document.querySelector('.hero__craft');
      if (c && scrollY < innerHeight) { c.style.setProperty('--mx', x.toFixed(3)); c.style.setProperty('--my', y.toFixed(3)); }
      return Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
    });
    addEventListener('pointermove', (e) => { tx = 1 - (2 * e.clientX) / innerWidth; ty = 1 - (2 * e.clientY) / innerHeight; go(); }, { passive: true });
    root.addEventListener('pointerleave', () => { tx = ty = 0; go(); });
  }
  return { on: (fn) => { subs.add(fn); fn(now); }, get time() { return now; } };
}

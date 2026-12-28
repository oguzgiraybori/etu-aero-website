// Ateşten kopup rüzgârla savrulan korlar: aşağıdan ve soldan doğar, yükselirken turuncudan kızıla soğur,
// sönünce kısa süre gri kül olarak süzülür. hero.worker.js içinde, örtüyle aynı rüzgârla çalışır.
const HEAT = [[0, [104, 98, 108]], [0.16, [112, 52, 44]], [0.38, [206, 66, 30]], [0.7, [255, 132, 54]], [1, [255, 214, 150]]];
const mix = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => mix(a, b, Math.random());
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function tint(h) {
  let i = 1; while (i < HEAT.length - 1 && h > HEAT[i][0]) i++;
  const [a, A] = HEAT[i - 1], [b, B] = HEAT[i], k = Math.min(1, Math.max(0, (h - a) / (b - a)));
  return `rgb(${A.map((v, j) => Math.round(mix(v, B[j], k))).join()})`;
}

export function createEmbers(canvas, count) {
  const c = canvas.getContext('2d');
  if (!c) return null;
  // korun çevresindeki yumuşak ışık bir kez çizilir, sonra ölçeklenerek kullanılır
  const halo = new OffscreenCanvas(64, 64), h = halo.getContext('2d');
  const g = h.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgb(255 148 66 / .8)'); g.addColorStop(0.22, 'rgb(244 98 38 / .3)'); g.addColorStop(0.55, 'rgb(206 62 28 / .08)'); g.addColorStop(1, 'rgb(190 50 24 / 0)');
  h.fillStyle = g; h.fillRect(0, 0, 64, 64);

  let W = 1, H = 1, d = 1, born = 0;
  const list = [];
  function spawn(p, first) {
    p.z = Math.random() ** 1.7;                       // 0 uzak, 1 yakın
    p.size = mix(0.95, 3.5, p.z);
    p.life = rnd(5.5, 10.5); p.age = first ? Math.random() * p.life : 0;
    const side = Math.random() < 0.42;
    p.x = first ? rnd(-0.05, 1) * W : side ? -14 : rnd(-0.1, 0.8) * W;
    p.y = first ? rnd(0.25, 1) * H : side ? rnd(0.5, 1) * H : H + 10;
    p.vx = 20; p.vy = -20;
    p.lift = rnd(24, 58); p.s1 = rnd(0, 6.28); p.s2 = rnd(0.7, 1.5);
    p.spin = rnd(-2.4, 2.4); p.rot = rnd(0, 6.28); p.flat = rnd(0.42, 0.8);
    return p;
  }
  return {
    resize(w, hgt, dpr) {
      const first = !list.length;
      W = w; H = hgt; d = dpr;
      canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(hgt * d));
      if (first) for (let i = 0; i < count; i++) list.push(spawn({}, true));
    },
    frame(t, dt, gust) {
      born = Math.min(1, born + dt / 2.5);
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, W, H);
      for (const p of list) {
        p.age += dt;
        if (p.age > p.life || p.x > W + 24 || p.y < -24) spawn(p, false);
        const speed = mix(0.55, 1.35, p.z);
        // hava akımı: rüzgâr sağa iter, girdaplar korları savurur
        const swirl = Math.sin(p.y * 0.011 + t * 0.9 * p.s2 + p.s1), curl = Math.cos(p.x * 0.009 - t * 1.1 * p.s2 + p.s1);
        const ax = (34 + 118 * gust + 44 * swirl) * speed, ay = (-p.lift - 16 * gust + 38 * curl) * speed;
        const k = Math.min(1, dt * 1.9);
        p.vx += (ax - p.vx) * k; p.vy += (ay - p.vy) * k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt * (0.6 + gust);

        const q = p.age / p.life;
        // esinti koru canlandırır, yaş soğutur
        const flick = 0.84 + 0.16 * Math.sin(t * (6 + 5 * p.s2) + p.s1 * 3);
        const heat = Math.max(0, Math.min(1, (1.12 - q * 1.12) * flick + 0.16 * gust * (1 - q)));
        const a = born * smooth(0, 0.07, q) * (1 - smooth(0.8, 1, q)) * (1 - smooth(H - 70, H, p.y)) * mix(0.6, 1, p.z);
        if (a < 0.01) continue;
        const glow = smooth(0.2, 0.75, heat);
        if (glow > 0.02) {
          const r = p.size * mix(5, 8.5, glow);
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * glow;
          c.drawImage(halo, p.x - r, p.y - r, r * 2, r * 2);
        }
        // tane: savrulurken yönü boyunca uzar, sönünce döne döne düşen yassı bir kül pulu olur
        const v = Math.hypot(p.vx, p.vy), stretch = 1 + Math.min(1.7, v / 80) * glow;
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = a * mix(0.5, 1, glow);
        c.fillStyle = tint(heat);
        c.beginPath();
        c.ellipse(p.x, p.y, p.size * stretch, p.size * mix(p.flat, 0.62, glow), glow > 0.3 ? Math.atan2(p.vy, p.vx) : p.rot, 0, 6.2832);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  };
}

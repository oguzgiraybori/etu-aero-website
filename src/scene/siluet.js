// Açılış: zifiri karanlıkta örtülü İHA silueti. Örtü çok koyu bir perde; İHA içinden yumuşak bir gölge olarak seçilir.
// Birimler: x sağa, y yukarı; kanat ucu ±1.55. Biçim bilerek geneldir, Zifir'in gerçek ölçüleri değildir.

// Örtünün sağ yarısının dış çizgisi: kuyruk üstü, kanat, kanat ucu, sarkan kenar. Sol yarı aynasıdır.
const RIGHT = [
  [0, 0.432], [0.12, 0.434], [0.25, 0.446], [0.335, 0.452], [0.395, 0.425], [0.46, 0.366],
  [0.56, 0.302], [0.72, 0.25], [0.95, 0.214], [1.2, 0.195], [1.38, 0.188], [1.47, 0.172],
  [1.52, 0.12], [1.54, 0.02], [1.556, -0.14], [1.58, -0.3], [1.625, -0.48], [1.69, -0.67],
];
const REACH = 1.69;

// Örtünün altındaki gölge: önden görünüş. Bilerek geneldir.
function craftPaths() {
  const shape = (draw) => { const p = new Path2D(); draw(p); return p; };
  const poly = (pts) => shape((p) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y))); p.closePath(); });
  const out = [
    shape((p) => p.ellipse(0, 0.0, 0.198, 0.168, 0, 0, Math.PI * 2)),
    // alçak masa ve üstündeki takoz
    poly([[-0.13, -0.12], [0.13, -0.12], [0.2, -0.36], [-0.2, -0.36]]),
    poly([[-0.6, -0.36], [0.6, -0.36], [0.6, -1.2], [-0.6, -1.2]]),
  ];
  for (const m of [-1, 1]) {
    out.push(shape((p) => {
      p.moveTo(0, -0.11);
      p.quadraticCurveTo(0.26 * m, -0.1, 0.52 * m, -0.098);
      p.lineTo(1.42 * m, -0.122); p.lineTo(1.436 * m, -0.112); p.lineTo(1.42 * m, -0.1);
      p.lineTo(0.55 * m, -0.04);
      p.quadraticCurveTo(0.3 * m, -0.012, 0, 0.06);
      p.closePath();
    }));
    out.push(poly([[0.1 * m, 0.1], [0.3 * m, 0.396], [0.338 * m, 0.392], [0.185 * m, 0.06]]));
  }
  return out;
}

function spline(p, per) {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3)));
    }
  }
  o.push(p[p.length - 1]);
  return o;
}
const OUTLINE = spline([...RIGHT.slice(1).map(([x, y]) => [-x, y]).reverse(), ...RIGHT], 9);
const TOP = OUTLINE.filter(([x, y]) => Math.abs(x) < 1.5 && y > 0.1);
const crest = (x) => {
  let best = 0.15, d = 9;
  for (const p of TOP) { const e = Math.abs(p[0] - x); if (e < d) { d = e; best = p[1]; } }
  return best;
};
const hem = (x) => -0.62 - 0.045 * Math.cos(x * 6.3 + 0.6) - 0.022 * Math.cos(x * 14 + 2);
const BOTTOM = [];
for (let i = 1; i < 120; i++) { const x = REACH * (1 - i / 60); BOTTOM.push([x, hem(x) - 0.02]); }

// Kıvrımlar: [üst x, alt x, üstten pay, alt y, genişlik, güç]
const FOLDS = [
  [-1.44, -1.6, 0.06, 0.1, 1], [-1.2, -1.29, 0.16, 0.09, 0.5], [-0.93, -1.0, 0.1, 0.12, 0.7], [-0.62, -0.74, 0.06, 0.12, 0.8],
  [-0.34, -0.52, 0.04, 0.13, 1], [-0.2, -0.24, 0.5, 0.08, 0.5], [0.22, 0.27, 0.46, 0.08, 0.5], [0.34, 0.55, 0.04, 0.13, 1],
  [0.66, 0.79, 0.07, 0.12, 0.8], [0.96, 1.05, 0.12, 0.11, 0.6], [1.22, 1.33, 0.09, 0.1, 0.6], [1.45, 1.63, 0.06, 0.1, 1],
].map(([x0, x1, gap, w, k]) => [x0, x1, gap, -0.7, w, k, crest(x0)]);

export function mountSiluet(host, { still = false } = {}) {
  const glow = document.createElement('canvas');
  const fig = document.createElement('canvas');
  glow.className = 'isik'; fig.className = 'siluet';
  glow.setAttribute('aria-hidden', 'true'); fig.setAttribute('aria-hidden', 'true');
  host.append(glow, fig);
  const c = fig.getContext('2d');
  let W = 0, H = 0, S = 1, cx = 0, cy = 0, dpr = 1;

  function paintGlow() {
    // Çok koyu geçişler 8 bitte şerit şerit görünür; piksel başına gren bunu kırar.
    glow.width = Math.round(W); glow.height = Math.round(H);
    const g = glow.getContext('2d'), im = g.createImageData(glow.width, glow.height), d = im.data;
    const gy = cy - 0.08 * S;
    for (let y = 0, k = 0; y < glow.height; y++) {
      const v = (gy - y) / S;
      const fall = v > 0 ? 1 : Math.exp(-((v / 0.5) ** 2));
      for (let x = 0; x < glow.width; x++, k += 4) {
        const h = (x - cx) / S;
        const wide = Math.exp(-((h / 1.75) ** 2) - Math.max(v, 0) * 1.55) * fall;
        const core = Math.exp(-((h / 1.05) ** 2) - Math.max(v, 0) * 3.6) * fall;
        const n = Math.random() - 0.5;
        d[k] = 17 * wide + 30 * core + n;
        d[k + 1] = 7 * wide + 11 * core + n;
        d[k + 2] = 17 * wide + 8 * core + n;
        d[k + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
  }

  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    fig.width = Math.round(W * dpr); fig.height = Math.round(H * dpr);
    S = Math.min(W * (W < 700 ? 0.96 : 0.8) / 3.4, H * 0.56, 500);
    cx = W / 2; cy = H * (W < 700 ? 0.42 : 0.45);
    paintGlow();
  }

  // Rüzgâr soldan gelir; tutunan yerde sıfır, eteğe indikçe büyür. top: kumaşın o hizada tutunduğu yükseklik
  function sway(x, y, top, t) {
    const h = Math.min(1.25, Math.max(0, (top - y) / 0.75));
    const a = h ** 1.6;
    // esinti dalga dalga gelir, arada durulur
    const gust = 0.5 + 0.5 * Math.sin(t * 0.55 + Math.sin(t * 0.23) * 1.8);
    const p = 0.45 + 0.75 * gust, ph = x * 2.7 - t * 1.9;
    const dx = a * p * (0.085 + 0.075 * Math.sin(ph + h * 1.5) + 0.024 * Math.sin(ph * 2.3 + h * 3));
    const dy = a * p * (0.052 * Math.sin(ph * 1.7 + 1.1) + 0.018 * Math.sin(ph * 3.3) + 0.03 * gust);
    return [cx + (x + dx) * S, cy - (y + dy) * S];
  }
  const craft = craftPaths();
  const trace = (path, pts) => pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));

  function frame(t) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    const upper = OUTLINE.map(([x, y]) => sway(x, y, Math.abs(x) > 1.5 ? 0.15 : y, t));
    const lower = BOTTOM.map(([x, y]) => sway(x, y, 0.2, t));
    const shape = new Path2D();
    trace(shape, [...upper, ...lower]);
    shape.closePath();
    c.fillStyle = '#000';
    c.fill(shape);

    c.save();
    c.clip(shape);
    // arkadaki soluk şafak perdenin içinden süzülür
    c.save();
    c.translate(cx, cy - 0.16 * S); c.scale(1, 0.74);
    const veil = c.createRadialGradient(0, 0, 0, 0, 0, 1.62 * S);
    veil.addColorStop(0, 'rgb(104,40,30)'); veil.addColorStop(0.22, 'rgb(80,29,27)');
    veil.addColorStop(0.5, 'rgb(50,18,25)'); veil.addColorStop(0.8, 'rgb(27,10,19)'); veil.addColorStop(1, 'rgb(14,6,12)');
    c.fillStyle = veil; c.fillRect(-W, -2 * H, 2 * W, 4 * H);
    c.restore();

    // kıvrımlar: bir yanı biraz aydınlık, bir yanı koyu
    for (const [x0, x1, gap, y1, w, k, top] of FOLDS) {
      const y0 = top - gap, side = x1 >= 0 ? -1 : 1, A = [], B = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = x0 + (x1 - x0) * u ** 1.3, y = y0 + (y1 - y0) * u;
        A.push(sway(x, y, top, t));
        B.push(sway(x + side * w * Math.sin(Math.PI * (u * 0.7)) ** 1.2, y, top, t));
      }
      const g = c.createLinearGradient(A[14][0], 0, B[14][0], 0);
      g.addColorStop(0, `rgba(150,60,46,${0.17 * k})`);
      g.addColorStop(0.12, `rgba(0,0,0,${0.34 * k})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      const p = new Path2D(); trace(p, [...A, ...B.reverse()]);
      c.fill(p);
    }
    // İHA'nın gölgesi: örtü sallanır, o yerinde durur. Yumuşak kenar için yalnızca gölgesi çizilir.
    for (const [blur, al] of [[0.06, 0.8], [0.03, 0.55]]) {
      c.save();
      c.shadowColor = `rgba(0,0,0,${al})`; c.shadowBlur = blur * S * dpr; c.shadowOffsetX = 3 * W * dpr;
      c.translate(cx - 3 * W, cy); c.scale(S, S);
      c.fillStyle = '#000'; craft.forEach((p) => c.fill(p));
      c.restore();
    }

    // aşağı indikçe karanlığa gömülür
    const sink = c.createLinearGradient(0, cy + 0.12 * S, 0, cy + 0.86 * S);
    sink.addColorStop(0, 'rgba(0,0,0,0)'); sink.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = sink; c.fillRect(0, 0, W, H);

    // etek ucu: rüzgârın görüldüğü yer
    const edge = new Path2D(); trace(edge, lower);
    const eg = c.createLinearGradient(cx - REACH * S, 0, cx + REACH * S, 0);
    for (const [o, al] of [[0, 0.16], [0.22, 0.3], [0.5, 0.2], [0.78, 0.34], [1, 0.2]]) eg.addColorStop(o, `rgba(150,60,50,${al})`);
    c.strokeStyle = eg; c.lineWidth = Math.max(2, 0.009 * S); c.stroke(edge);

    // kenar ışığı: arkadaki şafak yukarı bakan kenarı yakalar, uçlara doğru söner
    const rim = new Path2D(); trace(rim, upper);
    c.lineJoin = 'round';
    for (const [lw, al] of [[0.07 * S, 0.06], [0.026 * S, 0.14], [Math.max(1.8, 0.008 * S), 0.9]]) {
      const g = c.createLinearGradient(cx - 1.68 * S, 0, cx + 1.68 * S, 0);
      for (let i = 0; i <= 12; i++) {
        const u = i / 6 - 1, m = Math.exp(-((u / 0.42) ** 2)), e = Math.max(0, 1 - Math.abs(u) ** 3);
        g.addColorStop(i / 12, `rgba(${140 + 92 * m | 0},${48 + 88 * m | 0},${54 + 34 * m | 0},${al * (0.28 * e + 0.72 * m)})`);
      }
      c.strokeStyle = g; c.lineWidth = lw; c.stroke(rim);
    }
    c.restore();
  }

  let raf = 0, visible = true;
  const loop = (now) => { frame(now / 1000); raf = requestAnimationFrame(loop); };
  const play = () => { if (!raf && !still && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  resize(); frame(3);
  new ResizeObserver(() => { resize(); frame(performance.now() / 1000); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : stop(); }).observe(host);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  play();
  return { frame };
}

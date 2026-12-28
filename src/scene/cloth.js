// Örtünün fiziği. Hem tarayıcıda hem de scripts/bake-cloth.mjs içinde çalışır.
// Ölçüler metre. Kamera +z tarafında, şafak -z tarafında.

export const TABLE = { hx: 1.56, hz: 0.6, top: 0.78, thick: 0.07 };

// Örtünün altındaki gövde bilerek geneldir: gerçek Zifir ölçüleri değildir.
export const CRAFT = {
  body: { y: 1.02, z0: -0.5, z1: 0.44, r: 0.15 },
  wing: { y: 1.075, hx: 1.34, z: -0.02, hz: 0.12, t: 0.02, dihedral: -0.085 },
  fin: { z: -0.36, y0: 1.0, y1: 1.44, hz: 0.11, r: 0.075 },
};

const SKIN = 0.018;

const ROUND = 0.1;

// Örtünün altındaki İHA'nın (x, z) noktasındaki yüksekliği; yoksa 0.
function craftHeight(x, z) {
  const { body, wing, fin } = CRAFT;
  const ax = Math.abs(x);
  let h = 0;
  const bz = z - Math.min(body.z1, Math.max(body.z0, z));
  const R = body.r * (1 - 0.45 * Math.min(1, Math.max(0, -(z + 0.1)) / 0.4)) + SKIN;
  const d2 = x * x + bz * bz;
  if (d2 < R * R) h = body.y + Math.sqrt(R * R - d2);
  // kanat kenarları dik değil, kısa bir rampa: kumaş üstüne tırmanabilsin
  const ez = Math.max(0, Math.abs(z - wing.z) - wing.hz), ex = Math.max(0, ax - wing.hx);
  const e = Math.max(ez, ex);
  if (e < 0.04) h = Math.max(h, wing.y + wing.t + ax * wing.dihedral + SKIN - 5 * e);
  if (ax < fin.r && Math.abs(z - fin.z) < fin.hz) h = Math.max(h, fin.y1 - fin.r + Math.sqrt(fin.r * fin.r - x * x) + SKIN);
  return h;
}

// Masa ve İHA bir yükseklik haritası gibi davranır; kumaş hep üstte kalır.
function collide(p, i) {
  let hit = false;
  const x = p[i], y = p[i + 1], z = p[i + 2];
  const ix = TABLE.hx + SKIN - Math.abs(x), iz = TABLE.hz + SKIN - Math.abs(z);
  const edge = Math.min(ix, iz);
  if (edge > 0) {
    let top = TABLE.top + SKIN;
    if (edge < ROUND) top -= ROUND - Math.sqrt(ROUND * ROUND - (ROUND - edge) * (ROUND - edge));
    if (y < top) {
      hit = true;
      if (edge < 0.16 && y < TABLE.top - 0.09) {
        // yandan sarkan kumaş masanın altına giremez
        if (ix < iz) p[i] += Math.sign(x) * ix; else p[i + 2] += Math.sign(z) * iz;
      } else p[i + 1] = top;
    }
    const h = craftHeight(x, z);
    if (p[i + 1] < h && p[i + 1] >= TABLE.top) { p[i + 1] = Math.min(h, p[i + 1] + 0.05); hit = true; }
  }
  return hit;
}

export class Cloth {
  constructor(nx, nz, width, depth) {
    this.nx = nx; this.nz = nz;
    const n = nx * nz;
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.prev = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.anchor = null;
    this.hold = null;
    this.time = 0;
    this.damp = 0.985;
    let k = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      // köşeler hafif yuvarlak: örtü el dikimi gibi dursun
      const u = i / (nx - 1) * 2 - 1, v = j / (nz - 1) * 2 - 1;
      const round = 1 - 0.045 * u * u * v * v;
      this.pos[k++] = u * width / 2 * round;
      this.pos[k++] = 1.62 + 0.004 * Math.sin(i * 1.7 + j * 2.3);
      this.pos[k++] = v * depth / 2 * round + 0.03;
    }
    this.prev.set(this.pos);
    const c = [];
    const add = (a, b, s) => {
      const A = a * 3, B = b * 3;
      const l = Math.hypot(this.pos[A] - this.pos[B], this.pos[A + 1] - this.pos[B + 1], this.pos[A + 2] - this.pos[B + 2]);
      c.push([A, B, l, s]);
    };
    const id = (i, j) => j * nx + i;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (i + 1 < nx) add(id(i, j), id(i + 1, j), 0.5);
      if (j + 1 < nz) add(id(i, j), id(i, j + 1), 0.5);
      if (i + 1 < nx && j + 1 < nz) { add(id(i, j), id(i + 1, j + 1), 0.16); add(id(i + 1, j), id(i, j + 1), 0.16); }
      if (i + 3 < nx) add(id(i, j), id(i + 3, j), 0.035);
      if (j + 3 < nz) add(id(i, j), id(i, j + 3), 0.035);
    }
    this.nc = c.length;
    this.ca = new Int32Array(c.map((x) => x[0]));
    this.cb = new Int32Array(c.map((x) => x[1]));
    this.cl = new Float32Array(c.map((x) => x[2]));
    this.cs = new Float32Array(c.map((x) => x[3]));
    // kumaşı baştan biraz büzüştür: artan pay, sarkan kısımda kıvrıma dönüşür
    for (let i = 0; i < n; i++) {
      const x = this.pos[i * 3];
      this.pos[i * 3] = x * 0.94;
      this.pos[i * 3 + 1] += 0.03 * Math.sin(x * 17 + this.pos[i * 3 + 2] * 2);
    }
    this.prev.set(this.pos);
    this.normals();
  }

  // Oturmuş hali yükler; masanın üstünde kalan kısım yerini korur, sarkan kısım serbesttir.
  settle(rest) {
    this.pos.set(rest); this.prev.set(rest);
    this.anchor = new Float32Array(rest);
    this.hold = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const x = Math.abs(rest[i * 3]) - TABLE.hx, z = Math.abs(rest[i * 3 + 2]) - TABLE.hz;
      const out = Math.max(x, z);
      this.hold[i] = 0.1 * Math.min(1, Math.max(0, -out / 0.09));
    }
    this.normals();
  }

  step(dt, wind, iterations) {
    const { pos: p, prev: q, nor: nn, n } = this;
    this.time += dt;
    const t = this.time, g = -9.8 * dt * dt, damp = this.damp;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      let vx = (p[k] - q[k]) * damp, vy = (p[k + 1] - q[k + 1]) * damp, vz = (p[k + 2] - q[k + 2]) * damp;
      let fx = 0, fy = 0, fz = 0;
      if (wind.speed > 0) {
        const x = p[k], y = p[k + 1], z = p[k + 2];
        const phase = x * 1.5 - t * 2.3;
        const gust = 0.55 + 0.45 * Math.sin(t * 0.47 + Math.sin(t * 0.21) * 2);
        const ripple = 0.5 * Math.sin(phase + z * 2.1) + 0.32 * Math.sin(phase * 2.35 + y * 4.0 + 1.3) + 0.2 * Math.sin(phase * 4.6 - y * 5.0);
        const s = wind.speed * (0.35 + 0.65 * gust);
        const ax = s * (wind.x + 0.35 * ripple) - vx / dt;
        const ay = s * 0.10 * ripple - vy / dt;
        const az = s * (wind.z + 1.0 * ripple) - vz / dt;
        const nd = (ax * nn[k] + ay * nn[k + 1] + az * nn[k + 2]) * wind.lift * dt * dt;
        fx = nn[k] * nd; fy = nn[k + 1] * nd; fz = nn[k + 2] * nd;
      }
      q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
      p[k] += vx + fx; p[k + 1] += vy + g + fy; p[k + 2] += vz + fz;
      if (this.hold) {
        const h = this.hold[i];
        if (h > 0) {
          p[k] += (this.anchor[k] - p[k]) * h;
          p[k + 1] += (this.anchor[k + 1] - p[k + 1]) * h;
          p[k + 2] += (this.anchor[k + 2] - p[k + 2]) * h;
        }
      }
    }
    const { ca, cb, cl, cs, nc } = this;
    for (let it = 0; it < iterations; it++) {
      for (let c = 0; c < nc; c++) {
        const a = ca[c], b = cb[c];
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const f = (d - cl[c]) / d * cs[c];
        p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f;
        p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
      }
      if (it === iterations - 1 || it % 2 === 1) {
        for (let i = 0, k = 0; i < n; i++, k += 3) {
          if (collide(p, k)) {
            const fr = 0.62;
            q[k] += (p[k] - q[k]) * fr; q[k + 1] += (p[k + 1] - q[k + 1]) * fr; q[k + 2] += (p[k + 2] - q[k + 2]) * fr;
          }
        }
      }
    }
    this.normals();
  }

  normals() {
    const { pos: p, nor: o, nx, nz } = this;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const l = (j * nx + Math.max(0, i - 1)) * 3, r = (j * nx + Math.min(nx - 1, i + 1)) * 3;
      const u = (Math.max(0, j - 1) * nx + i) * 3, d = (Math.min(nz - 1, j + 1) * nx + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2];
      const bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax;
      const m = 1 / (Math.sqrt(x * x + y * y + z * z) || 1e-9);
      const k = (j * nx + i) * 3;
      o[k] = x * m; o[k + 1] = y * m; o[k + 2] = z * m;
    }
  }
}

export const GRID = { nx: 104, nz: 74, width: 4.55, depth: 2.62 };
export const WIND = { x: 0.7, z: 0.3, speed: 3.7, lift: 5.6 };

// Örtüyü masaya düşürüp oturmuş halini public/scene/ortu.bin dosyasına yazar.
// Fizik ya da ölçüler değişirse: node scripts/bake-cloth.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { Cloth, GRID, WIND } from '../src/scene/cloth.js';

const cloth = new Cloth(GRID.nx, GRID.nz, GRID.width, GRID.depth);
cloth.damp = 0.93; // yavaşça insin, cisimlerin içinden geçmesin
const still = { ...WIND, speed: 0 };
const t0 = Date.now();
for (let i = 0; i < 520; i++) cloth.step(1 / 60, still, 14);
const out = new Int16Array(cloth.pos.length);
let min = Infinity, max = -Infinity;
cloth.pos.forEach((v, i) => {
  if (!Number.isFinite(v)) throw new Error('simülasyon patladı');
  out[i] = Math.round(v * 10000);
  if (i % 3 === 1) { min = Math.min(min, v); max = Math.max(max, v); }
});
mkdirSync('public/scene', { recursive: true });
writeFileSync('public/scene/ortu.bin', Buffer.from(out.buffer));
cloth.damp = 0.985;
cloth.settle(cloth.pos.slice());
const t1 = Date.now();
for (let i = 0; i < 120; i++) cloth.step(1 / 60, WIND, 6);
console.log(`y ${min.toFixed(3)}–${max.toFixed(3)}, ${out.byteLength} bayt, oturma ${t1 - t0} ms, canlı adım ${((Date.now() - t1) / 120).toFixed(2)} ms, bağ ${cloth.nc}`);

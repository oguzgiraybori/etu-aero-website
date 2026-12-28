// Örtülü araç: ana görselden ayrılmış saydam katman. Kumaşın hafif salınımı hero.worker.js içinde çizilir.
// OffscreenCanvas ya da WebGL2 yoksa, cihaz zayıfsa veya hareket azaltılmışsa aynı katmanın durağan görseli kalır.
import { small, profile } from './motion.js';

export async function mountHero(host) {
  if (profile === 'low' || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
  const box = host.querySelector('.hero__craft'), img = box.querySelector('img');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
  await img.decode();
  const bitmap = await createImageBitmap(img, { premultiplyAlpha: 'none' });
  const cv = document.createElement('canvas');
  cv.className = 'hero__gl'; cv.setAttribute('aria-hidden', 'true');
  const off = cv.transferControlToOffscreen();
  const worker = new Worker(new URL('./hero.worker.js', import.meta.url), { type: 'module' });

  const measure = () => ({ size: [box.clientWidth, box.clientHeight], dpr: Math.min(small ? 1.25 : 1.5, devicePixelRatio || 1) });
  const quit = () => { io.disconnect(); ro.disconnect(); worker.terminate(); box.classList.remove('is-gl'); cv.remove(); };
  let seen = true, first = true;
  const state = () => worker.postMessage({ on: seen && !document.hidden });
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; state(); }, { rootMargin: '80px' });
  const ro = new ResizeObserver(() => { if (first) first = false; else worker.postMessage(measure()); });
  worker.onmessage = ({ data }) => { if (data === 'hazir') box.classList.add('is-gl'); else quit(); };
  worker.onerror = quit;
  box.append(cv);
  worker.postMessage({ canvas: off, img: bitmap, crop: portrait ? [0.22, 0.56] : [0, 1], ...measure() }, [off, bitmap]);
  io.observe(box); ro.observe(box);
  document.addEventListener('visibilitychange', state);
}

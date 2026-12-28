// Ana sahne: gökyüzü ve örtülü araç iki ayrı katman. Bulutlar akar, kanat uçlarındaki serbest kumaş
// rüzgârda oynar; kanat ve gövde yerinden kıpırdamaz. WebGL2 yoksa altındaki durağan görsel kalır.
import { animate, small, still } from './loop.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uSky, uCraft;
uniform vec2 uRes, uMouse; uniform vec4 uBox, uCrop; uniform float uT, uGust, uScroll, uDpr, uTop, uBottom;

float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .6 + noise(p * 2.1 + 5.3) * .28 + noise(p * 4.3 + 9.7) * .12; }
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;

  // ---- gökyüzü: yakın bulutlar (yukarıda) uzaktakilerden hızlı akar, ufuk çizgisi sabit kalır
  vec2 s = (px + uMouse * .35 + vec2(0., -uScroll * .10) - uBox.xy) / uBox.zw;
  float up = 1. - smoothstep(-.05, .47, s.y);
  vec2 warp = vec2(fbm(s * vec2(2.2, 4.) + vec2(uT * .034, 0.)), fbm(s * vec2(2.6, 3.4) - vec2(uT * .028, 7.))) - .5;
  vec2 d = vec2(sin(uT * .115) * .015 + sin(uT * .041 + 1.3) * .010, sin(uT * .083) * .003);
  vec2 q = s - (d * mix(.45, 1.25, up) + warp * vec2(.052, .024)) * smoothstep(.50, .30, s.y);
  vec2 sq = vec2((q.x - .5) * .97 + .5, q.y);
  vec3 col = texture(uSky, vec2((sq.x - uCrop.x) / uCrop.y, (sq.y + uTop) / (1. + uTop))).rgb;

  // ufuktaki ışık ağır ağır nefes alır
  float glow = exp(-pow((s.y - .56) / .13, 2.)) * exp(-pow((s.x - .5) / .42, 2.));
  col += vec3(.105, .040, .026) * glow * (.5 + .5 * sin(uT * .42));
  // alçak sis
  float mist = fbm(vec2(s.x * 2.4 - uT * .035, s.y * 5. + uT * .008));
  col = mix(col, vec3(.40, .36, .46), smoothstep(.45, .85, mist) * .13 * band(s.y, .30, .92, .12));

  // ---- örtülü araç
  vec2 u = (px + uMouse + vec2(0., -uScroll * .035) - uBox.xy) / uBox.zw;
  float hang = smoothstep(.655, .90, u.y);
  float left = band(u.x, .022, .096, .012), right = band(u.x, .858, .972, .014);
  float free = hang * (left + right * 1.15);
  float ph = uT * 1.9 - u.x * 11.;
  float push = .40 + .85 * uGust;
  vec2 f = vec2(.42 + .60 * sin(ph + u.y * 8.) + .24 * sin(ph * 2.1 + u.y * 19.), .34 * sin(ph * 1.3 + 2.) - .30 * uGust);
  vec2 disp = f * vec2(.0165, .0150) * free * push;
  // gövdedeki kumaşın içinden geçen küçük dalga; sırt çizgisi ve kanatlar sabit
  float inner = band(u.x, .22, .74, .05) * smoothstep(.66, .84, u.y);
  float wave = sin(uT * 1.35 - u.x * 17. + u.y * 6.);
  disp.x += wave * .0021 * inner * push;
  // gövdeden sarkan etek: aşağı indikçe serbestleşir (telefonda kanat uçları kadraj dışında kalır)
  float skirt = band(u.x, .13, .82, .04) * smoothstep(.72, 1.02, u.y);
  disp += vec2(.6 * sin(uT * 1.05 - u.x * 6. + u.y * 5.) + .4 * sin(uT * 1.9 - u.x * 15.), .25 * sin(uT * 1.3 - u.x * 9.)) * .0105 * skirt * push;
  vec2 cu = u - disp;
  cu.y = min(cu.y, .997);
  vec4 c = texture(uCraft, vec2((cu.x - uCrop.x) / uCrop.y, cu.y));
  float inside = step(uCrop.x, cu.x) * step(cu.x, uCrop.x + uCrop.y) * step(.45, cu.y);
  c.a *= inside;
  // rüzgâr geçtikçe kıvrımlardaki ışık yer değiştirir
  float lum = dot(c.rgb, vec3(.3, .59, .11));
  float cloth = smoothstep(.62, .74, u.y);
  c.rgb *= 1. + (wave * .5 + .5 * sin(ph * .7 + u.y * 13.)) * .17 * push * cloth * smoothstep(.08, .30, lum);
  // sırttaki sıcak ışık ufukla birlikte canlanır
  c.rgb += vec3(.10, .045, .03) * smoothstep(.45, .8, c.r) * (.5 + .5 * sin(uT * .42));
  col = mix(col, c.rgb, c.a);

  col += (hash(gl_FragCoord.xy + fract(uT) * 61.) - .5) * .014;
  o = vec4(col, 1.);
}`;

const PV = `#version 300 es
in vec4 a; in vec4 b; uniform float uT, uTravel, uGust, uDpr; out float vA; out float vWarm; out vec2 vDir;
void main(){
  float near = a.z;
  float x = fract(a.x + uTravel * mix(.022, .060, near)) * 1.16 - .08;
  float y = a.y - (x - .5) * .16 + .022 * sin(uT * b.x + b.y) + .010 * sin(uT * b.x * 2.3 + b.y * 2.);
  gl_Position = vec4(x * 2. - 1., 1. - y * 2., 0., 1.);
  gl_PointSize = mix(8., 19., near * near) * uDpr;
  float ang = .46 + .30 * sin(uT * b.x * .8 + b.y);
  vDir = vec2(cos(ang), -sin(ang));
  float gate = smoothstep(b.z - .25, b.z + .15, uGust);
  vA = mix(.35, .80, near) * gate * smoothstep(-.06, .06, x) * (1. - smoothstep(.92, 1.06, x));
  vWarm = b.w;
}`;
const PF = `#version 300 es
precision mediump float; in float vA; in float vWarm; in vec2 vDir; out vec4 o;
void main(){
  vec2 c = (gl_PointCoord - .5) * 2.;
  vec2 e = vec2(dot(c, vDir), dot(c, vec2(-vDir.y, vDir.x)));
  // ince, uçları sivrilen fırça kırıntısı
  float w = .22 * (1. - .75 * e.x * e.x);
  float s = (1. - smoothstep(.70, .95, abs(e.x))) * (1. - smoothstep(w * .55, w * 1.35, abs(e.y - .10 * e.x * e.x)));
  o = vec4(mix(vec3(.62, .72, .84), vec3(.97, .72, .62), vWarm), 1.) * s * vA;
}`;

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const loc = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    loc[name] = gl.getUniformLocation(p, name);
  }
  return { p, loc };
}
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
const gustAt = (t) => { const s = 0.5 + 0.5 * Math.sin(t * 0.47 + Math.sin(t * 0.19) * 1.9); return s * s * (3 - 2 * s); };

export async function mountHero(host) {
  if (still) return;
  const art = host.querySelector('.hero__art');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
  const set = JSON.parse(host.dataset.gl)[portrait ? 'dar' : 'genis'];
  const canvas = document.createElement('canvas');
  canvas.className = 'hero__gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return; // ekran kartı yoksa durağan görsel kalır
  const [sky, craft] = await Promise.all([load(set.gok), load(set.arac)]);

  const scene = program(gl, VERT, FRAG), dust = program(gl, PV, PF);
  const tex = (unit, img, fmt) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  tex(0, sky, gl.RGB); tex(1, craft, gl.RGBA);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(scene.p, 'p');
  gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);

  const COUNT = small ? 10 : 24;
  const seeds = new Float32Array(COUNT * 8);
  for (let i = 0; i < COUNT; i++) {
    seeds.set([(i + Math.random()) / COUNT, 0.10 + ((i * 0.618) % 1) * 0.74, Math.random(), 0,
      0.35 + Math.random() * 0.6, Math.random() * 6.28, i % 3 ? 0.15 + Math.random() * 0.5 : -1, i % 3 === 1 ? 0.95 : 0.12], i * 8);
  }
  const pts = gl.createVertexArray();
  gl.bindVertexArray(pts);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  for (const [n, off] of [['a', 0], ['b', 16]]) {
    const l = gl.getAttribLocation(dust.p, n);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, off);
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let dpr = 1, quality = 1, W = 0, H = 0, box = [0, 0, 1, 1];
  const resize = () => {
    W = host.clientWidth; H = host.clientHeight;
    dpr = Math.min(small ? 1.25 : 1.5, devicePixelRatio || 1) * quality;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // görselin asıl kadrajı, CSS'teki durağan görselle birebir aynı yer
    const w = art.offsetWidth / set.w, h = w * 941 / 1672;
    box = [(W - w) / 2, art.offsetTop + set.ust * h, w, h];
  };

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!small) addEventListener('pointermove', (e) => { mouse.tx = (0.5 - e.clientX / innerWidth) * 12; mouse.ty = (0.5 - e.clientY / innerHeight) * 8; }, { passive: true });

  // kare süresi uzarsa önce çözünürlük düşer, yetmezse durağan görsele dönülür
  let prev = 0, sum = 0, n = 0, off = false;
  function pace() {
    const now = performance.now(), d = now - prev; prev = now;
    if (d > 250) { sum = n = 0; return; }
    sum += d;
    if (++n < 45) return;
    const avg = sum / n; sum = n = 0;
    if (avg < 37) return; // 30 karelik güç tasarrufu modu sorun sayılmaz
    if (quality > 0.5) { quality *= 0.75; resize(); } else if (avg > 50) { off = true; canvas.classList.remove('is-on'); setTimeout(() => canvas.remove(), 600); }
  }

  let travel = 0;
  function frame(t, dt = 0.016) {
    const g = gustAt(t);
    travel += dt * (0.5 + 1.7 * g);
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.2); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.2);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(scene.p); gl.bindVertexArray(quad);
    const u = scene.loc;
    gl.uniform1i(u.uSky, 0); gl.uniform1i(u.uCraft, 1);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uMouse, mouse.x, mouse.y);
    gl.uniform4f(u.uBox, ...box); gl.uniform4f(u.uCrop, set.x, set.w, 0, 0);
    gl.uniform1f(u.uTop, set.ust); gl.uniform1f(u.uT, t); gl.uniform1f(u.uGust, g);
    gl.uniform1f(u.uScroll, Math.min(scrollY, H)); gl.uniform1f(u.uDpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.useProgram(dust.p); gl.bindVertexArray(pts);
    gl.uniform1f(dust.loc.uT, t); gl.uniform1f(dust.loc.uTravel, travel);
    gl.uniform1f(dust.loc.uGust, g); gl.uniform1f(dust.loc.uDpr, dpr);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }
  resize();
  new ResizeObserver(resize).observe(host);
  frame(performance.now() / 1000);
  art.after(canvas);
  requestAnimationFrame(() => canvas.classList.add('is-on'));
  canvas.addEventListener('webglcontextlost', () => canvas.remove());
  animate(host, (t, dt) => { if (off) return; pace(); frame(t, dt); });
  return { frame, gl, canvas };
}

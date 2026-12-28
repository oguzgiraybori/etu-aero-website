// Örtülü aracın çizimi: gövde, kanatlar ve ışıklı kenar yerinden kıpırdamaz; yalnız kanat uçlarından sarkan
// serbest kumaş hafif havada ağırca oynar. Ayrı iş parçacığında çalışır, çünkü WebGL'in açılışı sayfayı dondurabiliyor.
import { createEmbers } from './embers.js';

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uCrop; uniform float uT, uAmp, uGust;
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
void main(){
  // u: ana görselin kendi koordinatı
  vec2 u = vec2(uCrop.x + v.x * uCrop.y, .48 + v.y * .77);
  float drop = smoothstep(.655, .93, u.y);
  float sol = band(u.x, .024, .092, .010), sag = band(u.x, .862, .970, .012);
  float air = (.72 + .55 * uGust) * uAmp;
  float ph = uT * 1.2 - u.x * 9.;
  vec2 d = vec2(.55 * sin(ph + u.y * 7.) + .22 * sin(ph * 1.9 + u.y * 15.) + .18, .22 * sin(ph * 1.2 + 2.)) * vec2(.0135, .0110) * drop * (sol + sag) * air;
  // gövdeden sarkan etek aşağı indikçe serbestleşir; telefonda kanat uçları kadraj dışında kaldığı için hareketi bu taşır
  float etek = band(u.x, .13, .82, .04) * smoothstep(.72, 1.04, u.y);
  d += vec2(.6 * sin(uT * .95 - u.x * 6. + u.y * 5.) + .4 * sin(uT * 1.6 - u.x * 15.), .25 * sin(uT * 1.1 - u.x * 9.)) * .0052 * etek * air;
  vec2 q = u - d;
  vec4 c = texture(uTex, vec2((q.x - uCrop.x) / uCrop.y, (q.y - .48) / .77));
  // kıvrımlardaki ışık ve sırttaki son güneş belli belirsiz değişir
  float lum = dot(c.rgb, vec3(.3, .59, .11));
  c.rgb *= 1. + .055 * sin(uT * .5 - u.x * 13. + u.y * 9.) * smoothstep(.62, .74, u.y) * smoothstep(.08, .28, lum) * uAmp;
  c.rgb += vec3(.05, .022, .012) * smoothstep(.45, .85, c.r) * (.5 + .5 * sin(uT * .36)) * uAmp;
  o = vec4(c.rgb * c.a, c.a);
}`;


let gl, cv, embers, uT, uAmp, uGust, view = [1, 1], last = 0, box = [1, 1], dpr = 1, q = 1, on = false, dead = false, raf = 0, t0 = 0;
let prev = 0, sum = 0, n = 0;

function setup(img, crop) {
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return false;
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  img.close();
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  uT = gl.getUniformLocation(p, 'uT'); uAmp = gl.getUniformLocation(p, 'uAmp'); uGust = gl.getUniformLocation(p, 'uGust');
  gl.uniform2f(gl.getUniformLocation(p, 'uCrop'), ...crop);
  return true;
}
function resize() {
  cv.width = Math.max(1, Math.min(2400, Math.round(box[0] * dpr * q)));
  cv.height = Math.max(1, Math.round(cv.width * box[1] / box[0]));
  gl.viewport(0, 0, cv.width, cv.height);
  embers?.resize(view[0], view[1], dpr * q);
}
// örtüyü ve korları birlikte hareketlendiren, düzensiz aralıklarla gelen esinti (0–1)
const gustAt = (t) => { const s = 0.5 + 0.5 * Math.sin(t * 0.47 + Math.sin(t * 0.19) * 1.9); return s * s * (3 - 2 * s); };
function frame(t) {
  t0 ||= t;
  const gust = gustAt(t), dt = Math.min(0.05, Math.max(0, t - last)); last = t;
  gl.uniform1f(uGust, gust); gl.uniform1f(uT, t); gl.uniform1f(uAmp, Math.min(1, (t - t0) / 3.5));
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  embers?.frame(t, dt, gust);
}
const stop = () => { dead = true; cancelAnimationFrame(raf); postMessage('dur'); };
// kare süresi uzarsa çözünürlük düşer, yetmezse durağan görsele dönülür
function pace(now) {
  const d = now - prev; prev = now;
  if (d > 250) { sum = n = 0; return; }
  sum += d; if (++n < 45) return;
  const avg = sum / n; sum = n = 0;
  if (avg < 37) return;
  if (q > 0.5) { q *= 0.75; resize(); } else if (avg > 50) stop();
}
function loop(now) {
  raf = 0;
  if (dead || !on) return;
  pace(now);
  if (dead) return;
  frame(now / 1000);
  raf = requestAnimationFrame(loop);
}
onmessage = ({ data: d }) => {
  if (dead) return;
  if (d.size) { box = d.size; view = d.view; dpr = d.dpr; }
  if (d.canvas) {
    cv = d.canvas;
    if (!setup(d.img, d.crop)) return stop();
    embers = createEmbers(d.embers, d.count);
    cv.addEventListener('webglcontextlost', stop);
    resize(); frame(performance.now() / 1000);
    requestAnimationFrame(() => postMessage('hazir'));
  } else if (d.size) { resize(); frame(performance.now() / 1000); }
  if ('on' in d) { on = d.on; if (on && !raf) raf = requestAnimationFrame(loop); }
};

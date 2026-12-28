// Örtülü araç: ana görselden ayrılmış saydam katman. Gövde, kanatlar ve ışıklı kenar yerinden kıpırdamaz;
// yalnız kanat uçlarından sarkan serbest kumaş hafif havada ağırca oynar. WebGL2 yoksa durağan görsel kalır.
import { animate, small, profile } from './motion.js';

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uCrop; uniform float uT, uAmp;
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
void main(){
  // u: ana görselin kendi koordinatı
  vec2 u = vec2(uCrop.x + v.x * uCrop.y, .48 + v.y * .77);
  float drop = smoothstep(.655, .93, u.y);
  float sol = band(u.x, .024, .092, .010), sag = band(u.x, .862, .970, .012);
  float air = (.55 + .45 * sin(uT * .23 + 1.)) * uAmp;
  float ph = uT * .85 - u.x * 9.;
  vec2 d = vec2(.55 * sin(ph + u.y * 7.) + .22 * sin(ph * 1.9 + u.y * 15.) + .18, .22 * sin(ph * 1.2 + 2.)) * vec2(.0105, .0085) * drop * (sol + sag) * air;
  vec2 q = u - d;
  vec4 c = texture(uTex, vec2((q.x - uCrop.x) / uCrop.y, (q.y - .48) / .77));
  // kıvrımlardaki ışık ve sırttaki son güneş belli belirsiz değişir
  float lum = dot(c.rgb, vec3(.3, .59, .11));
  c.rgb *= 1. + .055 * sin(uT * .5 - u.x * 13. + u.y * 9.) * smoothstep(.62, .74, u.y) * smoothstep(.08, .28, lum) * uAmp;
  c.rgb += vec3(.05, .022, .012) * smoothstep(.45, .85, c.r) * (.5 + .5 * sin(uT * .36)) * uAmp;
  o = vec4(c.rgb * c.a, c.a);
}`;

export async function mountHero(host) {
  if (profile === 'low') return;
  const box = host.querySelector('.hero__craft'), img = box.querySelector('img');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
  const cv = document.createElement('canvas');
  cv.className = 'hero__gl'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  await img.decode();
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(p, n), uT = u('uT'), uAmp = u('uAmp');
  gl.uniform2f(u('uCrop'), portrait ? 0.22 : 0, portrait ? 0.56 : 1);

  let q = 1, off = false, t0 = 0;
  const resize = () => {
    const d = Math.min(small ? 1.25 : 1.5, devicePixelRatio || 1) * q;
    cv.width = Math.min(2400, Math.round(box.clientWidth * d)); cv.height = Math.round(cv.width * box.clientHeight / box.clientWidth);
    gl.viewport(0, 0, cv.width, cv.height);
  };
  const frame = (t) => {
    t0 ||= t;
    gl.uniform1f(uT, t); gl.uniform1f(uAmp, Math.min(1, (t - t0) / 3.5));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // kare süresi uzarsa çözünürlük düşer, yetmezse durağan görsele dönülür
  let prev = 0, sum = 0, n = 0;
  const pace = () => {
    const now = performance.now(), d = now - prev; prev = now;
    if (d > 250) { sum = n = 0; return; }
    sum += d; if (++n < 45) return;
    const avg = sum / n; sum = n = 0;
    if (avg < 37) return;
    if (q > 0.5) { q *= 0.75; resize(); } else if (avg > 50) { off = true; box.classList.remove('is-gl'); cv.remove(); }
  };
  resize(); new ResizeObserver(resize).observe(box);
  frame(performance.now() / 1000);
  box.append(cv);
  requestAnimationFrame(() => box.classList.add('is-gl'));
  cv.addEventListener('webglcontextlost', () => { off = true; box.classList.remove('is-gl'); cv.remove(); });
  animate(box, (t) => { if (off) return; pace(); frame(t); });
  return { frame };
}

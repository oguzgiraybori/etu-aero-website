// Açılış: src/assets/acilis.webp görselini alacakaranlığa boyar, örtüyü rüzgârda sallar, parçacık uçurur.

const QUAD = `
attribute vec2 p; varying vec2 vPx; uniform vec2 uRes;
void main(){ vPx = vec2(p.x * .5 + .5, .5 - p.y * .5) * uRes; gl_Position = vec4(p, 0., 1.); }`;

const SCENE = `
precision highp float;
varying vec2 vPx;
uniform sampler2D uImg; uniform vec2 uRes; uniform vec4 uBox; uniform float uT, uGust, uDawn, uWind;

float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float bump(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }

// Kumaşın nerede ne kadar oynayacağı: kanat ve gövde sabit, sarkan tüller serbest.
float freedom(vec2 u){
  float hang = smoothstep(.635, .86, u.y);
  float left  = bump(u.x, .015, .100, .018), right = bump(u.x, .845, .975, .022);
  float swagL = bump(u.x, .100, .250, .030), swagR = bump(u.x, .735, .845, .030);
  float skirt = bump(u.x, .250, .735, .040);
  return hang * (left * 1.25 + right * 1.35 + swagL * 1.05 + swagR * 1.05 + skirt * .75);
}
vec2 flutter(vec2 u, float w){
  float a = uT * 1.7 - u.x * 15.;
  float push = .45 + .9 * uGust;
  float x = .50 + .62 * sin(a + u.y * 9.) + .26 * sin(a * 2.1 + u.y * 21. + 1.);
  float y = .42 * sin(a * 1.3 + 2.) + .20 * sin(a * 2.7 + u.y * 13.) - .25 * uGust;
  return vec2(x * .017, y * .020) * w * push * uWind;
}
void main(){
  vec2 u = (vPx - uBox.xy) / uBox.zw;
  float w = freedom(u);
  vec2 d = flutter(u, w);
  // görselin kenarındaki koyu şeritler gökyüzünde görünmesin: örneklemeyi içeri çek
  float sky = 1. - smoothstep(.46, .53, u.y);
  d.x += (u.x - .5) * .17 * sky * smoothstep(.18, .46, abs(u.x - .5));
  vec2 q = clamp(u - d, vec2(.002), vec2(.998));
  float L = dot(texture2D(uImg, q).rgb, vec3(.30, .59, .11));

  // kıvrımların üstünde gezinen hafif ışık
  L += w * .020 * uWind * sin(uT * 1.7 - u.x * 34. + u.y * 11.) * smoothstep(.10, .30, L);

  // ağır ağır sürüklenen sis
  float mist = fbm(vec2(u.x * 2.6 - uT * .030, u.y * 3.4 + uT * .012));
  float k = pow(smoothstep(.100, .700, L), 1.25);
  k *= .70 + .60 * mist;

  float v = u.y, c = (u.x - .5);
  float hor = exp(-pow((v - .585) / .150, 2.));
  float mid = exp(-pow(c / .34, 2.));
  vec3 night = vec3(.150, .165, .340);
  vec3 plum  = vec3(.400, .235, .400);
  vec3 ember = vec3(1.02, .500, .310);
  vec3 tint = mix(night, plum, smoothstep(.12, .52, v));
  tint = mix(tint, ember, hor * (.22 + .68 * mid) * uDawn);
  tint = mix(tint, vec3(.330, .150, .200), smoothstep(.62, .80, v) * .75);
  float light = mix(.50, 1., uDawn);
  light *= smoothstep(-.10, .42, v) * .85 + .15;
  light *= 1. - .82 * smoothstep(.70, 1.0, v);
  light *= .55 + .45 * exp(-pow(c / .46, 2.));
  vec3 col = tint * k * light;
  col += vec3(.060, .046, .062) * smoothstep(.05, .16, L) * (1. - smoothstep(.72, 1., v)) * .55;

  // kumaşın kıvrımları: siyahın içinde dalga geçtikçe belirip kaybolan soluk ışık
  float fold = smoothstep(.070, .150, L) * (1. - smoothstep(.17, .30, L));
  float roll = .5 + .5 * sin(uT * 1.7 - u.x * 15. + u.y * 7.);
  float body = smoothstep(.56, .66, v) * (1. - smoothstep(.80, .97, v));
  col += vec3(.115, .066, .090) * fold * body * (1. - smoothstep(.17, .31, abs(c))) * (.30 + roll * (.45 + .75 * uGust)) * mix(.5, 1., uDawn);

  // görselin dışında kalan yerler siyaha karışır
  col *= smoothstep(-.16, .04, v) * (1. - smoothstep(.90, 1.0, v));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + fract(uT) * 43.) * 43758.5453) - .5;
  col += n * .016 * smoothstep(0., .04, max(col.r, col.b));
  gl_FragColor = vec4(col, 1.);
}`;

const DUST_V = `
attribute vec4 a; attribute vec4 b;
uniform vec2 uRes; uniform float uT, uTravel, uGust, uDpr; varying float vA; varying float vSoft; varying float vWarm; varying vec2 vDir;
void main(){
  float depth = a.z;                       // 0 uzak, 1 yakın
  float sp = mix(.35, 1.5, depth);
  float x = fract(a.x + uTravel * sp * .085) * 1.2 - .1;
  float y = a.y + .035 * sin(uT * b.x + b.y) + .018 * sin(uT * b.x * 2.7 + b.y * 3.) - .05 * sin(x * 3.1 + b.y) * sp;
  gl_Position = vec4(x * 2. - 1., 1. - y * 2., 0., 1.);
  float near = smoothstep(.93, 1., depth);
  gl_PointSize = (mix(5., 15., depth) + near * 16.) * uDpr;
  float ang = .55 * cos(uT * b.x + b.y) + .25 * sin(uT * b.x * 2.7 + b.y * 3.);
  vDir = vec2(cos(ang), sin(ang));
  float gate = smoothstep(b.z - .15, b.z + .25, uGust);   // çoğu yalnız esintide belirir
  float flick = .6 + .4 * sin(uT * (1.5 + b.x * 2.) + b.y * 7.);
  vA = mix(.80, .20, near) * gate * flick * smoothstep(-.1, .02, x) * (1. - smoothstep(.96, 1.1, x)) * (1. - smoothstep(.82, 1., y));
  vSoft = near; vWarm = b.w;
}`;
const DUST_F = `
precision mediump float; varying float vA; varying float vSoft; varying float vWarm; varying vec2 vDir;
void main(){
  vec2 c = (gl_PointCoord - .5) * 2.;
  vec2 e = vec2(dot(c, vDir), dot(c, vec2(-vDir.y, vDir.x)));
  float r = length(e * mix(vec2(1., 3.6), vec2(1.), vSoft));
  float s = mix(1. - smoothstep(.25, 1., r), pow(max(0., 1. - r), 1.6), vSoft);
  gl_FragColor = vec4(mix(vec3(.62, .56, .72), vec3(1., .64, .42), vWarm) * s * vA, s * vA);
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
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const loc = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    loc[name] = gl.getUniformLocation(p, name);
  }
  return { p, loc };
}

const gustAt = (t) => {
  const s = 0.5 + 0.5 * Math.sin(t * 0.5 + Math.sin(t * 0.21) * 1.9);
  return s * s * (3 - 2 * s);
};

export async function mountAcilis(host, src, { still = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL yok');
  const img = new Image();
  img.src = src;
  await img.decode();

  const scene = program(gl, QUAD, SCENE), dust = program(gl, DUST_V, DUST_F);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const COUNT = matchMedia('(max-width: 700px)').matches ? 70 : 150;
  const seeds = new Float32Array(COUNT * 8);
  for (let i = 0; i < COUNT; i++) {
    seeds.set([Math.random(), 0.08 + Math.random() * 0.86, Math.random() ** 1.4, 0,
      0.4 + Math.random() * 0.9, Math.random() * 6.28, i % 5 ? 0.2 + Math.random() * 0.6 : -1, Math.random() < 0.45 ? 1 : 0.25], i * 8);
  }
  const dustBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const ratio = img.naturalWidth / img.naturalHeight;
  let W = 0, H = 0, dpr = 1, box = [0, 0, 1, 1];
  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // kanat uçları hep görünsün; dikey ekranda biraz yaklaş
    const tall = W / H < 0.8;
    const iw = tall ? W * 1.04 : Math.min(W, H * ratio * 1.08), ih = iw / ratio;
    box = [(W - iw) / 2, tall ? H * 0.46 - ih * 0.56 : Math.min((H - ih) * 0.1, H * 0.54 - ih * 0.565), iw, ih];
  }

  let travel = 0, last = 0;
  function frame(t, dawn = 1) {
    const g = gustAt(t), dt = Math.min(0.05, Math.max(0, t - last));
    last = t;
    travel += dt * (0.35 + 1.5 * g);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(scene.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const lp = gl.getAttribLocation(scene.p, 'p');
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(scene.loc.uRes, W, H); gl.uniform4f(scene.loc.uBox, ...box);
    gl.uniform1f(scene.loc.uT, t); gl.uniform1f(scene.loc.uGust, g);
    gl.uniform1f(scene.loc.uDawn, dawn); gl.uniform1f(scene.loc.uWind, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.useProgram(dust.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
    const la = gl.getAttribLocation(dust.p, 'a'), lb = gl.getAttribLocation(dust.p, 'b');
    gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(lb); gl.vertexAttribPointer(lb, 4, gl.FLOAT, false, 32, 16);
    gl.uniform1f(dust.loc.uT, t); gl.uniform1f(dust.loc.uTravel, travel);
    gl.uniform1f(dust.loc.uGust, g); gl.uniform1f(dust.loc.uDpr, dpr);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  let raf = 0, visible = true, born = 0;
  const loop = (now) => {
    born ||= now;
    const s = Math.min(1, (now - born) / 6000);
    frame(now / 1000, 1 - (1 - s) ** 3);
    raf = requestAnimationFrame(loop);
  };
  const play = () => { if (!raf && !still && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  resize(); frame(4, still ? 1 : 0);
  host.append(canvas);
  new ResizeObserver(() => { resize(); if (!raf) frame(4); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : stop(); }).observe(host);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  play();
  return { frame, gl };
}

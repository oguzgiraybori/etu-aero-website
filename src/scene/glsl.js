// Arkada yalnızca siyah ve şafağın rengi var; öndeki örtü o ışıkla aydınlanır.
export const COMMON = /* glsl */ `
precision highp float;
uniform float uDawn;   // 0: gece, 1: güneş ufkun hemen altında
uniform float uTime;

float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.;
  mat2 r = mat2(.8, .6, -.6, .8);
  for (int i = 0; i < 5; i++){ s += a * noise(p); p = r * p * 2.03 + 11.7; a *= .5; }
  return s;
}

vec3 grade(vec3 c, vec2 px){
  c = c / (1. + max(c - .8, 0.) * .6);
  // geçişlerde bantlaşmayı önleyen gren; tam siyah tertemiz kalır
  float n = fract(sin(dot(px, vec2(12.9898, 78.233)) + fract(uTime) * 43.) * 43758.5453) - .5;
  return c + n * .012 * smoothstep(.0, .03, max(c.r, max(c.g, c.b)));
}
`;

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
uniform mat4 uInvProj; uniform mat3 uCamRot;
void main(){
  vec4 v = uInvProj * vec4(position.xy, 1., 1.);
  vDir = uCamRot * (v.xyz / v.w);
  gl_Position = vec4(position.xy, .99999, 1.);
}`;

export const SKY_FRAG = /* glsl */ `
${COMMON}
varying vec3 vDir;
uniform float uSpread; uniform float uAz;
void main(){
  vec3 d = normalize(vDir);
  float az = (atan(d.x, -d.z) - uAz) / uSpread, e = d.y / uSpread;
  float up = max(e, 0.), down = max(-e, 0.);
  float sink = exp(-down * down * 900.) ;           // ufkun altı hızla siyaha gömülür
  float breathe = 1. + .03 * sin(uTime * .35);
  float plum  = exp(-up * 10.) * exp(-az * az * 5.);
  float rose  = exp(-up * 17.) * exp(-az * az * 9.);
  float ember = exp(-up * 30.) * exp(-az * az * 15.);
  float gold  = exp(-up * 58.) * exp(-az * az * 24.);
  vec3 c = vec3(.120,.062,.230) * plum * (.55 + .75 * uDawn);
  c += vec3(.360,.095,.140) * rose * (.12 + .95 * uDawn);
  c += vec3(.800,.375,.080) * ember * uDawn * 1.15 * breathe;
  c += vec3(.600,.500,.270) * gold * uDawn * 1.0 * breathe;
  gl_FragColor = vec4(grade(c * sink, gl_FragCoord.xy), 1.);
}`;

export const CLOTH_VERT = /* glsl */ `
attribute float aFold;
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying float vFold;
void main(){
  vP = position; vN = normal; vUv = uv; vFold = aFold;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`;

export const CLOTH_FRAG = /* glsl */ `
${COMMON}
varying vec3 vP; varying vec3 vN; varying vec2 vUv; varying float vFold;
uniform vec3 uBodyA; uniform vec3 uBodyB; uniform vec4 uWing; uniform vec3 uFinA; uniform vec3 uFinB; uniform vec4 uTable;

float capsule(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, s = b - a; return length(q - s * clamp(dot(q, s) / dot(s, s), 0., 1.)) - r; }
float box(vec3 p, vec3 h){ vec3 q = abs(p) - h; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float craft(vec3 p){
  float d = capsule(p, uBodyA, uBodyB, .13);
  d = min(d, box(p - vec3(0., uWing.x + abs(p.x) * -.085, uWing.z), vec3(uWing.y, .018, uWing.w)));
  vec3 f = p; f.x *= 2.2;
  return min(d, capsule(f, uFinA, uFinB, .05));
}

// kumaşın arkasından gelen ışık İHA'ya çarpınca örtüde yumuşak bir gölge bırakır
float seep(vec3 p){
  // masanın gölgesi geniş ve yumuşak iner, sert bir çizgi bırakmaz
  float t0 = smoothstep(-.02, .20, p.y - uTable.y + .10);
  float side = smoothstep(uTable.x - .16, uTable.x + .14, abs(p.x));
  float open = max(t0, side * .75);
  vec3 l = normalize(vec3(.10, .16, -1.));
  float t = .05, s = 1.;
  for (int i = 0; i < 16; i++){
    float h = craft(p + l * t);
    s = min(s, .5 + .5 * h / (.10 * t + .012));
    if (s < 0.) break;
    t += clamp(h, .035, .16);
    if (t > 2.2) break;
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s) * open;
}
void main(){
  vec3 V = normalize(cameraPosition - vP);
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;

  // dokuma ve ince kırışıklar
  vec2 w = vUv * vec2(4.55, 2.62);
  float cr = fbm(w * vec2(7., 11.)) - .5, cr2 = fbm(w * vec2(7., 11.) + vec2(.09, 0.)) - .5, cr3 = fbm(w * vec2(7., 11.) + vec2(0., .09)) - .5;
  vec3 T = normalize(cross(N, vec3(0., 0., 1.)) + 1e-4), B = cross(N, T);
  N = normalize(N + (T * (cr - cr2) + B * (cr - cr3)) * 1.1);
  float thread = .5 + .5 * sin(w.x * 900.) * sin(w.y * 900.);
  float dist = length(cameraPosition - vP);
  float weave = mix(1., .90 + .2 * thread, smoothstep(9., 3., dist));

  vec3 dye = mix(vec3(.300,.075,.150), vec3(.225,.070,.200), smoothstep(-1.6, 1.8, vP.x + .3 * cr));
  dye *= 1. + .28 * cr;

  float ao = clamp(1. - vFold * 9., .28, 1.25);
  float ground = smoothstep(0., .75, vP.y);
  ao *= .42 + .58 * ground;

  vec3 cool = mix(vec3(.100,.120,.330), vec3(.310,.290,.640), uDawn);
  vec3 warm = mix(vec3(.360,.180,.260), vec3(1.50,.800,.430), uDawn);
  float up = N.y * .5 + .5;
  vec3 light = cool * (.16 + .84 * up * up) * .95;
  light += warm * pow(max(dot(N, normalize(vec3(.45, .55, -.75))) * .6 + .4, 0.), 2.2) * .62;
  light += warm * vec3(.9, .8, 1.) * pow(max(dot(N, normalize(vec3(.95, .12, -.25))), 0.), 2.) * .34;
  // batı göğünden gelen soluk mor dolgu: öndeki kıvrımlar kapkara kalmasın
  vec3 fill = mix(vec3(.10,.10,.26), vec3(.62,.44,.80), uDawn);
  light += fill * pow(max(dot(N, normalize(vec3(-.62, .30, .72))), 0.), 1.6) * .46;
  vec3 c = dye * light * ao * weave;

  // kumaştan süzülen şafak
  float s = seep(vP);
  float back = pow(clamp(dot(-V, normalize(vec3(.10, .05, -1.))) , 0., 1.), 4.);
  float thin = .35 + .65 * pow(1. - abs(dot(N, V)), .8);
  float drop = smoothstep(.10, 1.05, vP.y);
  vec3 glow = mix(vec3(.20,.040,.085), vec3(1.10,.330,.180), uDawn);
  c += glow * s * back * (.30 + .70 * drop) * (.45 + .55 * thin) * (.82 + .45 * cr) * clamp(ao, .55, 1.1) * .62;

  // kenar ışığı
  float fr = min(pow(1. - abs(dot(N, V)), 3.4), .8);
  c += warm * fr * smoothstep(-.35, .55, N.y - N.z * .6) * .52 * (.35 + .65 * ground);

  gl_FragColor = vec4(grade(c, gl_FragCoord.xy), 1.);
}`;

// Açılış sahnesi: şafak sökerken masanın üstünde örtülü İHA.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Matrix3, Mesh, MeshBasicMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { Cloth, CRAFT, GRID, TABLE, WIND } from './cloth.js';
import { CLOTH_FRAG, CLOTH_VERT, SKY_FRAG, SKY_VERT } from './glsl.js';

// Kadrajlar. width: sahnede görünmesi gereken genişlik (m), horizon: ufkun ekrandaki yeri (0 üst, 1 alt)
const VIEWS = {
  acilis: { eye: [0, 1.02, 9], yaw: 0, glow: 0.03, width: 5.9, narrow: 3.75, horizon: 0.38, horizonNarrow: 0.36 },
  yakin: { eye: [-3.6, 1.28, 5.2], yaw: -0.52, glow: 0.42, width: 3.3, narrow: 2.5, horizon: 0.42, horizonNarrow: 0.36 },
};

export async function mountSafak(host, { view = 'acilis', still = false } = {}) {
  const res = await fetch('/scene/ortu.bin');
  if (!res.ok) throw new Error('örtü verisi yüklenemedi');
  const packed = new Int16Array(await res.arrayBuffer());
  const rest = Float32Array.from(packed, (v) => v / 10000);

  const small = matchMedia('(max-width: 760px)').matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.outputColorSpace = 'srgb-linear';
  const maxRatio = small ? 1.75 : 1.5;
  let ratio = Math.min(devicePixelRatio || 1, maxRatio);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const V = VIEWS[view];
  const shared = { uDawn: { value: 0 }, uTime: { value: 0 } };

  const invProj = { value: camera.projectionMatrixInverse };
  const camRot = { value: new Matrix3() };
  const spread = { value: 1 };
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthWrite: false,
    uniforms: { ...shared, uInvProj: invProj, uCamRot: camRot, uSpread: spread, uAz: { value: V.glow } },
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 10; // örtünün arkasında kalan pikseller boyanmaz
  scene.add(sky);

  const cloth = new Cloth(GRID.nx, GRID.nz, GRID.width, GRID.depth);
  cloth.settle(rest);
  const geo = new BufferGeometry();
  const pos = new BufferAttribute(cloth.pos, 3).setUsage(DynamicDrawUsage);
  const nor = new BufferAttribute(cloth.nor, 3).setUsage(DynamicDrawUsage);
  const fold = new BufferAttribute(new Float32Array(cloth.n), 1).setUsage(DynamicDrawUsage);
  const uv = new Float32Array(cloth.n * 2);
  const idx = [];
  const { nx, nz } = cloth;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * nx + i;
    uv[a * 2] = i / (nx - 1); uv[a * 2 + 1] = j / (nz - 1);
    if (i < nx - 1 && j < nz - 1) idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
  }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor);
  geo.setAttribute('aFold', fold); geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const { body, wing, fin } = CRAFT;
  const mesh = new Mesh(geo, new ShaderMaterial({
    vertexShader: CLOTH_VERT, fragmentShader: CLOTH_FRAG, side: DoubleSide,
    uniforms: {
      ...shared,
      uBodyA: { value: new Vector3(0, body.y, body.z0) }, uBodyB: { value: new Vector3(0, body.y, body.z1) },
      uWing: { value: new Vector4(wing.y, wing.hx, wing.z, wing.hz) },
      uFinA: { value: new Vector3(0, fin.y0, fin.z) }, uFinB: { value: new Vector3(0, fin.y1, fin.z) },
      uTable: { value: new Vector4(TABLE.hx, TABLE.top, TABLE.hz, 0) },
    },
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);

  // masa görünmez, yalnızca örtünün arkasını kapatan siyah bir kütle
  const block = new Mesh(new BoxGeometry(TABLE.hx * 2 - 0.12, TABLE.top - 0.04, TABLE.hz * 2 - 0.12), new MeshBasicMaterial({ color: 0x000000 }));
  block.position.y = (TABLE.top - 0.04) / 2;
  scene.add(block);

  // Kıvrımların içi koyu, sırtı açık kalsın diye yerel eğrilik
  function folds() {
    const p = cloth.pos, n = cloth.nor, f = fold.array;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i, k = a * 3;
      const l = (j * nx + Math.max(0, i - 2)) * 3, r = (j * nx + Math.min(nx - 1, i + 2)) * 3;
      const u = (Math.max(0, j - 2) * nx + i) * 3, d = (Math.min(nz - 1, j + 2) * nx + i) * 3;
      let s = 0;
      for (let c = 0; c < 3; c++) s += ((p[l + c] + p[r + c] + p[u + c] + p[d + c]) / 4 - p[k + c]) * n[k + c];
      f[a] = n[k + 2] < 0 && n[k + 1] < 0.2 ? -s : s;
    }
    pos.needsUpdate = nor.needsUpdate = fold.needsUpdate = true;
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const a = w / h, k = Math.min(1, Math.max(0, (a - 0.6) / 0.9));
    const width = V.narrow + (V.width - V.narrow) * k;
    const hor = V.horizonNarrow + (V.horizon - V.horizonNarrow) * k;
    const dist = Math.hypot(V.eye[0], V.eye[2]);
    camera.aspect = a;
    camera.fov = 2 * Math.atan(width / a / 2 / dist) * 180 / Math.PI;
    camera.position.set(...V.eye);
    camera.rotation.set(0, V.yaw, 0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = -(1 - 2 * hor); // eğmeden kaydır: ufuk düz kalır
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    camRot.value.setFromMatrix4(camera.matrixWorld);
    // dar ekranda ışık da daralsın
    spread.value = Math.min(1.15, Math.max(0.62, width / 5.7));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }

  const wind = { ...WIND };
  let target = 0.62, raf = 0, last = 0, acc = 0, slow = 0, frames = 0, visible = true;
  const STEP = 1 / 60;

  function draw() { folds(); renderer.render(scene, camera); }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    shared.uTime.value += dt;
    shared.uDawn.value += (target - shared.uDawn.value) * (1 - Math.exp(-dt * 0.55));
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 2) { cloth.step(STEP, wind, small ? 4 : 6); acc -= STEP; n++; }
    if (n === 2) acc = 0;
    draw();
    // yavaş cihazda çözünürlüğü düşür, akıcılığı koru
    if (++frames > 40 && frames < 400) {
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 25 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.8); slow = 0; resize(); }
    }
  }
  const play = () => { if (!raf && !still && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };

  resize();
  if (still) shared.uDawn.value = target;
  // duran karede bile kumaş rüzgârı almış görünsün
  for (let i = 0; i < 50; i++) cloth.step(STEP, wind, 5);
  draw();

  new ResizeObserver(() => { resize(); draw(); }).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(host);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  play();

  return {
    canvas: renderer.domElement,
    setDawn(v) { target = v; if (still) { shared.uDawn.value = v; draw(); } },
    gust(v) { wind.speed = WIND.speed + v; },
    advance(seconds) { for (let i = 0; i < seconds * 60; i++) cloth.step(STEP, wind, 6); shared.uTime.value += seconds; draw(); },
  };
}

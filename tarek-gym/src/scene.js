import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, CylinderGeometry, RingGeometry,
  PlaneGeometry, BoxGeometry, Vector2, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture,
  PMREMGenerator, DirectionalLight, SRGBColorSpace, NeutralToneMapping, DoubleSide, BackSide, PCFShadowMap, Color,
} from 'three';

const AMBER = '#ff9d00', INK = '#1b1a1c', WHITE = '#efeff0', GREY = '#55555a';
const FONT = '"Alexandria Variable", sans-serif';

/* A photo studio: dark room, big softboxes. Metal only looks like metal when it has something to reflect. */
function studio(renderer) {
  const s = new Scene();
  s.add(new Mesh(new BoxGeometry(30, 30, 30), new MeshBasicMaterial({ color: '#55555a', side: BackSide })));
  const box = (x, y, z, w, h, power, tint = '#ffffff') => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(0, 13, 3, 16, 7, 7);
  box(-12, 3, 7, 3, 14, 8);
  box(12, 4, 6, 2.5, 13, 6);
  box(4, -11, 6, 14, 4, 1.6, '#ffb44d');
  box(0, 6, 13, 12, 3, 3.4);
  box(-6, -2, 13, 3, 8, 2.4);
  const p = new PMREMGenerator(renderer);
  const t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}

/* Lettering set around the plate face, like cast bumper plates */
function faceTexture({ top, bottom, color, topSize = 150, bottomSize = 84 }) {
  const N = 1024, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(N / 2, N / 2);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const arc = (text, size, radius, flip) => {
    g.font = `900 ${size}px ${FONT}`;
    const w = [...text].map((ch) => (g.measureText(ch).width + size * 0.05) / radius);
    let a = -w.reduce((x, y) => x + y, 0) / 2;
    [...text].forEach((ch, i) => {
      a += w[i] / 2;
      g.save();
      g.rotate(flip ? -a : a);
      g.translate(0, flip ? radius : -radius);
      g.fillText(ch, 0, 0);
      g.restore();
      a += w[i] / 2;
    });
  };
  arc(top, topSize, 384 - topSize * 0.37, false);
  arc(bottom, bottomSize, 384 - bottomSize * 0.37, true);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const steel = () => new MeshStandardMaterial({ color: '#d9dadd', metalness: 1, roughness: 0.2 });

export function plate({ r = 2, t = 0.42, color = INK, text = AMBER, ...label }) {
  const g = new Group(), h = t / 2, f = h * 0.62;
  const half = [
    [0.52, f], [r * 0.79, f], [r * 0.795, f], [r * 0.83, h - 0.01], [r * 0.836, h],
    [r - 0.09, h], [r - 0.08, h], [r - 0.03, h - 0.025], [r - 0.005, h - 0.08], [r, h - 0.1],
  ];
  const pts = [...half, ...half.map(([x, y]) => [x, -y]).reverse()].map(([x, y]) => new Vector2(x, y));
  const body = new Mesh(new LatheGeometry(pts, 128), new MeshPhysicalMaterial({
    color, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.35, side: DoubleSide,
  }));
  body.rotation.x = Math.PI / 2;
  const hub = new Mesh(new LatheGeometry([
    [0.25, h * 0.7], [0.27, h + 0.02], [0.4, h + 0.02], [0.42, h], [0.54, f + 0.03], [0.58, f + 0.03], [0.6, f - 0.02],
    [0.6, -f], [0.25, -f],
  ].map(([x, y]) => new Vector2(x, y)), 96), Object.assign(steel(), { side: DoubleSide }));
  hub.rotation.x = Math.PI / 2;
  const decal = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshStandardMaterial({
    map: faceTexture({ color: text, ...label }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  decal.position.z = f + 0.004;
  const line = new Mesh(new RingGeometry(r * 0.865, r * 0.88, 128), new MeshStandardMaterial({ color: text, roughness: 0.5 }));
  line.position.z = h + 0.003;
  g.add(body, hub, decal, line);
  body.castShadow = body.receiveShadow = decal.receiveShadow = hub.castShadow = hub.receiveShadow = true;
  return g;
}

function setup(canvas, shadows = true) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.95;
  const sun = new DirectionalLight('#ffffff', 2.6);
  sun.position.set(-3, 6, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 25 });
  scene.add(sun);
  return { renderer, scene, camera: new PerspectiveCamera(28, 1, 0.1, 80) };
}

function barbell() {
  const g = new Group();
  const rod = (r, len, z, mat = steel()) => {
    const m = new Mesh(new CylinderGeometry(r, r, len, 64), mat);
    m.rotation.x = Math.PI / 2; m.position.z = z; m.castShadow = m.receiveShadow = true; g.add(m);
  };
  rod(0.245, 2.9, 0);
  rod(0.38, 0.22, -1.5);
  rod(0.14, 14, -8.5, new MeshStandardMaterial({ color: '#a9aaae', metalness: 1, roughness: 0.38 }));
  rod(0.2, 0.02, 1.46, new MeshStandardMaterial({ color: '#2a2a2c', metalness: 0.6, roughness: 0.5 }));
  const specs = [
    { r: 2.1, t: 0.6, color: AMBER, text: INK, top: 'TAREK GYM', bottom: '$30' },
    { r: 2.1, t: 0.42, color: WHITE, text: INK, top: 'TAREK GYM', bottom: '$30' },
    { r: 2.1, t: 0.5, color: INK, text: AMBER, top: 'TAREK GYM', bottom: 'WE LIVE TO LIFT', topSize: 158, bottomSize: 82 },
  ];
  let z = -1.38;
  const plates = specs.map((s) => {
    const p = plate(s);
    z += s.t / 2; p.userData.z = z; z += s.t / 2 + 0.02;
    p.position.z = p.userData.z; g.add(p); return p;
  });
  // spring collar
  const collar = new Mesh(new CylinderGeometry(0.43, 0.43, 0.3, 64), new MeshPhysicalMaterial({ color: AMBER, roughness: 0.35, clearcoat: 0.6 }));
  collar.rotation.x = Math.PI / 2; collar.userData.z = z + 0.2; collar.position.z = z + 0.2; collar.castShadow = true;
  g.add(collar);
  return { group: g, loads: [...plates, collar] };
}

export const PRODUCT_PLATES = {
  gym: { r: 2.1, t: 0.6, color: AMBER, text: INK, top: '$30', bottom: 'TAREK GYM', topSize: 250, bottomSize: 92 },
  physio: { r: 2.1, t: 0.6, color: WHITE, text: INK, top: '$30', bottom: 'TAREK GYM', topSize: 250, bottomSize: 92 },
  hussein: { r: 2.1, t: 0.42, color: INK, text: AMBER, top: '$15', bottom: 'TAREK GYM', topSize: 250, bottomSize: 92 },
  abbas: { r: 2.1, t: 0.34, color: GREY, text: WHITE, top: '$10', bottom: 'TAREK GYM', topSize: 250, bottomSize: 92 },
};

/* Used by scripts/render.mjs to photograph each plate for the shop */
export async function still(name, size) {
  await document.fonts.load(`900 100px ${FONT}`);
  const canvas = document.createElement('canvas');
  const { renderer, scene, camera } = setup(canvas);
  renderer.setSize(size, size, false);
  const g = name === 'barbell' ? barbell().group : plate(PRODUCT_PLATES[name]);
  g.rotation.set(0.1, name === 'barbell' ? -0.62 : -0.42, 0);
  scene.add(g);
  camera.position.z = name === 'barbell' ? 12 : 9.4;
  renderer.render(scene, camera);
  return canvas.toDataURL('image/png');
}

export async function hero(canvas, host) {
  await document.fonts.load(`900 100px ${FONT}`);
  const { renderer, scene, camera } = setup(canvas);
  const { group, loads } = barbell();
  scene.add(group);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, side = 1, scroll = 0, px = 0, tx = 0, visible = true, raf = 0, start = 0, last = 0, slow = 0, tier = 0;

  const layout = () => {
    w = host.clientWidth; h = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [2, 1.25, 1][tier]));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w > 860;
    side = document.documentElement.dir === 'rtl' ? -1 : 1;
    camera.position.z = 14;
    const vh = 2 * 14 * Math.tan((camera.fov * Math.PI) / 360), vw = vh * camera.aspect;
    camera.updateProjectionMatrix();
    const size = wide ? Math.min(1.16, (vw * 0.44) / 5) : Math.min((vw * 0.78) / 4.6, (vh * 0.4) / 4.4);
    group.scale.setScalar(size);
    group.position.set(side * vw * (wide ? 0.25 : 0.08), wide ? -0.1 : vh * 0.215, 0);
    draw(performance.now());
  };
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const draw = (now) => {
    const e = calm ? 99 : (now - start) / 1000;
    loads.forEach((p, i) => {
      const k = Math.min(1, Math.max(0, (e - 0.15 - i * 0.24) / 0.8));
      p.position.z = p.userData.z + (1 - ease(k)) * 9;
      p.visible = k > 0;
      p.rotation.z = (1 - ease(k)) * 1.6 * side;
    });
    tx += (px - tx) * 0.06;
    const sway = calm ? 0 : Math.sin(now / 2600) * 0.05;
    group.rotation.set(0.1 + scroll * 0.25, -side * (0.6 - scroll * 0.5) + sway + tx * 0.22, 0);
    loads.slice(0, 3).forEach((p, i) => { p.rotation.z += -side * scroll * (1.6 + i * 0.5); });
    renderer.render(scene, camera);
  };
  // Weak phone? Drop resolution first, then stop the idle motion and redraw only on scroll.
  const tick = (now) => {
    raf = 0;
    if (!visible) return;
    if (last && now - last < 1000) slow = now - last > 34 ? slow + 1 : Math.max(0, slow - 1);
    last = now;
    if (slow > 20 && tier < 2) { tier++; slow = 0; layout(); }
    draw(now);
    if (!calm && (tier < 2 || now - start < 4000)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };

  start = performance.now();
  layout();
  const sizes = new ResizeObserver(layout); sizes.observe(host);
  const langs = new MutationObserver(layout); langs.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  const seen = new IntersectionObserver(([x]) => { visible = x.isIntersecting; wake(); }); seen.observe(host);
  if (!calm) {
    addEventListener('scroll', () => { scroll = Math.min(1, scrollY / h); wake(); }, { passive: true });
    host.addEventListener('pointermove', (ev) => { px = ev.clientX / w - 0.5; });
  }
  wake();
}

{
const $ = id => document.getElementById(id), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let mx = 0, my = 0, flash = 0;

// ---- Loader: charge the bolt while images and fonts arrive, then split the screen along it ----
const finish = () => { root.classList.remove('loading'); flash = 1; };
if (calm) { finish(); root.classList.add('done'); }
else {
  const jobs = [document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))];
  let ready = 0, val = 0; const t0 = performance.now();
  jobs.forEach(j => j.then(() => ready++));
  const charge = now => {
    const time = (now - t0) / 1700, goal = now - t0 > 6000 ? 1 : Math.min(time, .25 + .75 * ready / jobs.length);
    val = Math.max(val, clamp(goal));
    $('pct').textContent = Math.round(val * 100); $('level').setAttribute('y', 320 * (1 - val));
    if (val < 1) return requestAnimationFrame(charge);
    root.classList.add('strike');
    setTimeout(() => { root.classList.add('open'); finish(); }, 330);
    setTimeout(() => root.classList.add('done'), 1500);
  };
  requestAnimationFrame(charge);
}

// ---- Storm: smoke, embers and lightning, painted small and stretched behind the 3D ----
const FRAG = `precision mediump float;uniform vec2 r,m;uniform float t,f;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float b(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
float arc(vec2 u,float s,float o){float y=u.y*3.+s*9.;float x=o+u.y*.55+(b(vec2(y,s))-.5)*.75+(n(vec2(y*9.,s*3.))-.5)*.05;return .0045/(abs(u.x-x)+.002);}
void main(){vec2 u=(gl_FragCoord.xy-.5*r)/r.y;vec2 q=u+m*.06;
float w=b(q*1.7+vec2(t*.05,-t*.09)),s=b(q*2.4+w*1.8+vec2(-t*.07,-t*.12));
float L=exp(-3.2*length((q-vec2(-.28,-.12))*vec2(.8,1.)));float R=exp(-3.*length((q-vec2(.5,.1))*vec2(.8,1.)));
vec3 A=vec3(.96,.55,.07),H=vec3(1.,.27,.06);
vec3 c=vec3(.035,.034,.036)+A*s*s*(L*2.7+.12)+H*s*s*R*1.1;
float seed=floor(t/4.3),ph=fract(t/4.3)*4.3;float fl=exp(-ph*2.6)+f*.9;
c+=mix(A,vec3(1),.55)*(arc(u,seed+.3,-.62)+arc(u,seed+.7,.66))*fl*.9;c+=A*fl*.10*s;
for(int i=0;i<3;i++){float z=5.+float(i)*4.;vec2 g=u*z+vec2(sin(t*.4+float(i))*.4,-t*(.5+.25*float(i)));vec2 id=floor(g);vec2 o=vec2(h(id),h(id+9.))*.7+.15;float d=length(fract(g)-o);c+=mix(H,A,h(id+3.))*smoothstep(.055,.0,d)*step(.62,h(id+5.))*(.5+.5*sin(t*3.+h(id)*20.));}
c+=A*.10*exp(-5.*length(u-m*vec2(r.x/r.y*.5,.5)));
c+=(h(gl_FragCoord.xy+fract(t))-.5)*.035;gl_FragColor=vec4(c,1);}`;

const T3 = window.THREE;
// Studio light for the metal: a dark room with a few bright panels.
function studio(r) {
  const s = new T3.Scene(), g = new T3.PlaneGeometry(1, 1);
  s.background = new T3.Color(0x050506);
  for (const [x, y, z, w, h, c, k] of [[0, 9, 3, 12, 5, 0xffffff, 5], [-9, 1, 2, 3, 12, 0xffa640, 9], [9, 0, 1, 2, 12, 0xff5a1f, 8], [4, 5, 9, 1.2, 9, 0xffffff, 9], [-5, -3, 9, 1, 6, 0xffd9a0, 5], [0, -9, 0, 12, 3, 0xf5a21b, 2], [0, 2, -10, 14, 1, 0xffffff, 5]]) {
    const m = new T3.Mesh(g, new T3.MeshBasicMaterial({color: new T3.Color(c).multiplyScalar(k), side: T3.DoubleSide}));
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m);
  }
  const p = new T3.PMREMGenerator(r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
const make = cv => {
  const r = new T3.WebGLRenderer({canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance'});
  r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setClearColor(0, 0); return r;
};
const rtl = () => root.dir === 'rtl';
const ease = x => x * x * (3 - 2 * x);

// ---- World: the logo as a metal sculpture ----
function World() {
  const cv = $('world'), r = make(cv), sc = new T3.Scene(), cam = new T3.PerspectiveCamera(35, 1, .1, 60);
  cam.position.z = 10; sc.environment = studio(r);
  const rt = new T3.WebGLRenderTarget(4, 4), sky = new T3.Scene(), flat = new T3.Camera(), quad = new T3.PlaneGeometry(2, 2), vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const u = {r: {value: new T3.Vector2()}, m: {value: new T3.Vector2()}, t: {value: 0}, f: {value: 0}};
  sky.add(new T3.Mesh(quad, new T3.ShaderMaterial({vertexShader: vs, fragmentShader: FRAG, uniforms: u, depthTest: false})));
  const back = new T3.Mesh(quad, new T3.ShaderMaterial({vertexShader: vs, fragmentShader: 'varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=vec4(texture2D(s,v).rgb,1.);}', uniforms: {s: {value: rt.texture}}, depthTest: false, depthWrite: false}));
  back.renderOrder = -9; back.frustumCulled = false; sc.add(back);

  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const half = (d, mat) => {                             // front and back share the outline, so the edge is closed and smooth
    const kind = bytes(d.kind), dx = new Int8Array(bytes(d.dx).buffer), dy = new Int8Array(bytes(d.dy).buffer), z = new Uint16Array(bytes(d.z).buffer);
    const p = [], ix = [], F = {}, K = {};
    kind.forEach((v, n) => {
      if (!v) return;
      const i = n % d.gw + .5 + dx[n] / 40, j = Math.floor(n / d.gw) + .5 + dy[n] / 40, x = (d.x + i / d.gw * d.w - 520) / 100, y = -(d.y + j / d.gh * d.h - 805) / 100, h = z[n] / 65535 * 1.25;
      F[n] = K[n] = p.length / 3; p.push(x, y, v > 1 ? h : 0);
      if (v > 1) { K[n] = p.length / 3; p.push(x, y, -h); }
    });
    for (let j = 0; j < d.gh - 1; j++) for (let i = 0; i < d.gw - 1; i++) {
      const n = j * d.gw + i, c = [n, n + d.gw, n + d.gw + 1, n + 1], ok = c.filter(q => kind[q]);
      if (ok.length < 3 || !c.some(q => kind[q] > 1)) continue;
      for (let k = 1; k < ok.length - 1; k++) { ix.push(F[ok[0]], F[ok[k]], F[ok[k + 1]]); ix.push(K[ok[0]], K[ok[k + 1]], K[ok[k]]); }
    }
    const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals();
    const N = o.attributes.normal.array;                 // soften the normals so reflections run clean over the steep rim
    for (let pass = 0; pass < 4; pass++) {
      const A = N.slice();
      for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { const a = ix[i + e] * 3, b = ix[i + (e + 1) % 3] * 3; for (let q = 0; q < 3; q++) { A[a + q] += N[b + q]; A[b + q] += N[a + q]; } }
      for (let i = 0; i < A.length; i += 3) { const l = Math.hypot(A[i], A[i + 1], A[i + 2]) || 1; N[i] = A[i] / l; N[i + 1] = A[i + 1] / l; N[i + 2] = A[i + 2] / l; }
    }
    const g = new T3.Group(); g.add(new T3.Mesh(o, mat)); return g;
  };
  const metal = (color, rough) => new T3.MeshPhysicalMaterial({color, metalness: 1, roughness: rough, clearcoat: .6, clearcoatRoughness: .15, envMapIntensity: 1.25});
  const L = half(SHAPES.left, metal(0x55555c, .26)), R = half(SHAPES.right, metal(0xff9d0a, .24)), G = new T3.Group();
  const sh = new T3.Shape([[720, 420], [496, 731], [430, 829], [482, 822], [340, 1090], [612, 794], [566, 794]].map(([x, y]) => new T3.Vector2((x - 520) / 100, -(y - 805) / 100)));
  const bolt = new T3.Mesh(new T3.ExtrudeGeometry(sh, {depth: .1, bevelSize: .035, bevelThickness: .05, bevelSegments: 4}), [new T3.MeshBasicMaterial({color: 0xfffaf0, toneMapped: false}), new T3.MeshStandardMaterial({color: 0xff8a00, emissive: 0xff8a00, emissiveIntensity: 1.6, metalness: .3, roughness: .3})]);
  bolt.position.z = -.05; const lamp = new T3.PointLight(0xffb040, 14, 9); lamp.position.set(.1, 0, .9); G.add(L, R, bolt, lamp); sc.add(G);

  // The name stands behind the sculpture as part of the scene.
  const tc = document.createElement('canvas'), tt = new T3.CanvasTexture(tc), title = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({map: tt, transparent: true, toneMapped: false, depthWrite: false}));
  tt.colorSpace = T3.SRGBColorSpace; title.position.z = -1.6; title.renderOrder = -5; sc.add(title);
  let W = 1, H = 1, phone = false, dpr = 1, slow = 0;
  const letters = () => {
    const lines = phone ? ['TAREK', 'GYM'] : ['TAREK GYM'], x = tc.getContext('2d'), f = '900 400px "Big Shoulders Display", Impact, sans-serif';
    x.font = f; const w = Math.max(...lines.map(l => x.measureText(l).width));
    tc.width = w + 20; tc.height = lines.length * 318 + 20; x.font = f; x.textAlign = 'center'; x.fillStyle = '#f6f3ec';
    lines.forEach((l, i) => x.fillText(l, tc.width / 2, 304 + i * 318)); tt.dispose(); tt.needsUpdate = true;
    const vw = W * 1.16 * .93, tw = Math.min(vw, H * 1.16 * (phone ? .46 : .5) * tc.width / tc.height); title.scale.set(tw, tw * tc.height / tc.width, 1);
    title.userData.y = H * 1.16 * (phone ? .46 : .43) - title.scale.y / 2;
  };
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight; phone = w < 760;
    r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    H = 20 * Math.tan(cam.fov * Math.PI / 360); W = H * cam.aspect; rt.setSize(Math.max(2, w * .42), Math.max(2, h * .42)); letters();
  };
  dpr = Math.min(devicePixelRatio, 2); fit(); document.fonts.load('900 40px "Big Shoulders Display"').then(letters).catch(() => {});
  let turn = 0, mvx = null;
  const hero = $('hero');
  hero.addEventListener('pointerdown', e => mvx = e.clientX);
  addEventListener('pointermove', e => { if (mvx !== null) { turn += (e.clientX - mvx) * .012; mvx = e.clientX; } });
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => mvx = null);

  return {fit, frame(t, dt) {
    const vh = innerHeight, hr = hero.getBoundingClientRect(), a = $('abbas').getBoundingClientRect(), v = $('visit').getBoundingClientRect(), o = $('oath').getBoundingClientRect();
    if (![hr, a, v, o].some(q => q.bottom > -80 && q.top < vh + 80)) return;       // covered by a solid section
    if (dt > .032 && t > 5 && dpr > 1 && ++slow > 45) { slow = 0; dpr = Math.max(1, dpr - .4); fit(); }
    if (mvx === null) turn *= .965;
    const base = Math.min(W * (phone ? 1.02 : .6) / 5.2, H * (phone ? .43 : .8) / 4.13), sway = calm ? 0 : Math.sin(t * .6) * .16;
    G.visible = L.visible = R.visible = bolt.visible = true; title.visible = false; let dim = 1;
    bolt.position.z = -.05; bolt.scale.setScalar(1); L.position.x = R.position.x = 0; L.rotation.y = R.rotation.y = 0; G.rotation.set(0, 0, 0);
    if (hr.bottom > 0) {
      const p = clamp(-hr.top / (hr.height - vh || 1)), e = ease(clamp(p * 1.15));
      G.position.set((phone ? .1 : .35) * base, (phone ? H * .055 : -H * .075) + e * .3, e * 4.2); G.scale.setScalar(base);
      G.rotation.set(my * .16, mx * .45 + sway + turn, 0);
      L.position.x = -e * 4; R.position.x = e * 4; L.rotation.y = -e * 1.3; R.rotation.y = e * 1.3;
      bolt.position.z = -.05 + e * 7; bolt.visible = e < .93; if (!calm && p > .5 && p < .62) flash = Math.max(flash, .8);
      title.visible = p < .9; title.position.set(-mx * .15, title.userData.y + e * 1.5, -1.6 + e * 3); title.material.opacity = clamp(1 - p * 1.7);
      if (p > .98) G.visible = false;
    } else if (a.bottom > 0 && a.top < vh) {
      const p = (a.top + a.height / 2 - vh / 2) / vh, s = base * (phone ? 1.45 : 1.55), top = phone ? a.top + innerHeight * .34 : a.top + a.height / 2;
      R.visible = bolt.visible = false; G.scale.setScalar(s); G.position.set(phone ? 0 : (rtl() ? -1 : 1) * W * .23, -(top - vh / 2) / vh * H, 0);
      L.position.x = 1.42; L.position.y = 0; G.rotation.set(my * .14, p * 2.4 + mx * .4 + sway, 0);
    } else if (v.top < vh) {
      const q = ease(clamp((vh - v.top) / (vh * .95))), y0 = Math.max(0, v.top), y1 = v.top + $('visit').firstElementChild.offsetTop, top = (y0 + y1) / 2 + (phone ? 0 : 24);
      G.scale.setScalar(Math.min(base * .95, Math.max(.05, (y1 - y0) / vh * H / 4.9))); G.position.set(0, -(top - vh / 2) / vh * H, 0);
      L.position.x = -(1 - q) * 5; R.position.x = (1 - q) * 5; G.rotation.set(my * .14, (1 - q) * -3.1 + mx * .45 + sway, 0);
      if (!calm && q > .9 && q < .97) flash = Math.max(flash, .7);
    } else { G.visible = false; dim = 1; }
    u.r.value.set(rt.width, rt.height); u.m.value.set(mx, -my); u.t.value = t % 600; u.f.value = flash;
    lamp.intensity = 14 + flash * 50;
    r.setRenderTarget(rt); r.render(sky, flat); r.setRenderTarget(null); r.render(sc, cam);
  }};
}

// ---- Iron: swipe big plates, tap to send one to each side of the bar ----
function Iron() {
  const cv = $('iron'), rows = $('rows'), r = make(cv), sc = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, .1, 60);
  cam.position.z = 12; sc.environment = studio(r);
  const key = new T3.DirectionalLight(0xffffff, 1.6); key.position.set(2, 5, 8); sc.add(key);
  const R0 = {gym: 1, hussein: .95, abbas: .9, physio: 1, food: .82}, TH = {gym: .15, hussein: .12, abbas: .1, physio: .13, food: .07};
  const items = window.gymState.items, kit = {}, floor = [], bar = new T3.Group(), on = []; sc.add(bar);
  const paint = i => {                                   // the plate's face, and its relief
    const out = [];
    for (const relief of [0, 1]) {
      const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), ink = relief ? '#000' : '#121213';
      x.fillStyle = relief ? '#888' : i.c; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = ink;
      x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 352, 0, 7); x.stroke();
      x.font = `900 ${i.price ? 440 : 520}px "Big Shoulders Display", Impact, sans-serif`; x.fillText(i.price ? '$' + i.price : '?', 0, 26);
      x.font = '900 92px "Big Shoulders Display", Impact, sans-serif';
      const s = 'TAREK GYM  /  WE LIVE TO LIFT  /  ', n = s.length;
      for (let k = 0; k < n; k++) { x.save(); x.rotate(k / n * 6.2832); x.fillText(s[k], 0, -428); x.restore(); }
      const t = new T3.CanvasTexture(c); t.anisotropy = 8; if (!relief) t.colorSpace = T3.SRGBColorSpace; out.push(t);
    }
    return out;
  };
  const build = () => {
    for (const i of items) {
      const h = TH[i.id], rubber = {color: i.c, metalness: .15, roughness: .42, clearcoat: .7, clearcoatRoughness: .25, envMapIntensity: .55};
      const prof = [[.86, h - .05], [.89, h], [.97, h], [1, h - .035], [1, -h + .035], [.97, -h], [.89, -h], [.86, -h + .05]].map(p => new T3.Vector2(...p)).reverse();
      const rim = new T3.LatheGeometry(prof, 72); rim.rotateX(Math.PI / 2);
      const [map, bump] = paint(i), face = new T3.CircleGeometry(.87, 64); face.translate(0, 0, h - .05);
      const mr = new T3.MeshPhysicalMaterial({...rubber, side: T3.DoubleSide}), mf = new T3.MeshPhysicalMaterial({...rubber, color: 0xffffff, map, bumpMap: bump, bumpScale: 6});
      kit[i.id] = () => { const g = new T3.Group(), b = new T3.Mesh(face, mf); b.rotation.y = Math.PI; g.add(new T3.Mesh(rim, mr), new T3.Mesh(face, mf), b); return g; };
      const m = kit[i.id](); m.userData = {id: i.id, kick: 0, spin: 0}; sc.add(m); floor.push(m);
    }
  };
  const steel = new T3.MeshStandardMaterial({color: 0xd5d5dc, metalness: 1, roughness: .22}), unit = new T3.CylinderGeometry(1, 1, 1, 28); unit.rotateZ(Math.PI / 2);
  const rod = (len, rad) => { const m = new T3.Mesh(unit, steel); m.scale.set(len, rad, rad); bar.add(m); return m; };
  const mid = rod(1, .035), sleeves = [rod(1, .06), rod(1, .06)], collars = [rod(.07, .13), rod(.07, .13)];
  let W = 1, H = 1, len = 1, grip = 1, hit = 0, hv = 0, dpr = Math.min(devicePixelRatio, 2);
  const layout = () => {
    const live = on.filter(p => !p.gone), room = len / 2 - grip - .1, k = Math.min(1, room / (live.filter(p => p.side > 0).reduce((s, p) => s + p.w, 0) || 1));
    const at = {'1': grip + .05, '-1': grip + .05};
    for (const p of live) { p.x = p.side * (at[p.side] + p.w * k / 2); at[p.side] += p.w * k; p.sq = k; }
  };
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    H = 24 * Math.tan(cam.fov * Math.PI / 360); W = H * cam.aspect; len = Math.min(W * .98, 6.4); grip = len * .15;
    mid.scale.x = grip * 2; for (const d of [0, 1]) { const s = d * 2 - 1, l = len / 2 - grip; sleeves[d].scale.x = l; sleeves[d].position.x = s * (grip + l / 2); collars[d].position.x = s * grip; }
    layout();
  };
  const pos = () => Math.abs(rows.scrollLeft) / (rows.clientWidth || 1);
  const side = new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), Math.PI / 2), S = .52;
  const sync = n => {
    for (const i of items) for (const d of [-1, 1]) {
      const have = on.filter(p => p.id === i.id && p.side === d && !p.gone), want = Math.min(16, n[i.id] || 0);
      for (let k = have.length; k < want; k++) {
        const m = kit[i.id](), f = floor.find(q => q.userData.id === i.id); bar.updateMatrixWorld();
        m.position.copy(bar.worldToLocal(f.position.clone())); m.scale.copy(f.scale); bar.add(m); f.userData.kick = 1;
        on.push({id: i.id, side: d, m, w: TH[i.id] * 2 * S + .012, v: new T3.Vector3(d * 5, 3, 3), age: 0, landed: false, x: 0, sq: 1});
      }
      have.slice(want).forEach(p => { p.gone = true; p.v.set(d * 2.4, 2.4, 1.5); });
    }
    layout(); if (!calm) try { navigator.vibrate?.(20); } catch {}
  };
  document.fonts.load('900 40px "Big Shoulders Display"').catch(() => {}).then(() => { build(); fit(); sync(window.gymState.n); addEventListener('gym', e => sync(e.detail.n)); });
  const dots = $('dots');
  return {fit, frame(t, dt) {
    if (!floor.length) return;
    const p = pos(), dir = rtl() ? -1 : 1, rad = Math.min(1.08, W * .34), gap = Math.max(W * .3, 2.1);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === Math.round(p)));
    floor.forEach((m, i) => {
      const o = i - p, u = m.userData, q = Math.abs(o); u.kick *= Math.exp(-dt * 7); u.spin += (0 - u.spin) * Math.min(1, dt * 4);
      m.visible = q < 2.2; m.position.set(o * gap * dir, .13 + (W < 5 ? .42 : -.2) - q * .12, -q * 1.4);
      m.rotation.set(.05 + my * .22, clamp(o, -1.3, 1.3) * dir * -.95 + (calm ? 0 : Math.sin(t * .8 + i) * .2) + mx * .4 + ease(u.kick) * 6.283, 0);
      m.scale.setScalar(rad * R0[u.id] * (1 - Math.min(.35, q * .3)) * (1 - u.kick * .25));
    });
    hv += (-hit * 160 - hv * 11) * dt; hit += hv * dt;
    bar.position.set(0, H * (W < 5 ? .29 : .21) + hit, 0); bar.rotation.set(0, (calm ? .3 : .34 + Math.sin(t * .5) * .16) + mx * .25, hit * .25);
    for (let i = on.length; i--;) {
      const a = on[i], m = a.m; a.age += dt;
      if (a.gone) { a.v.y -= 14 * dt; m.position.addScaledVector(a.v, dt); m.rotation.z += dt * 5; if (m.position.y < -7) { bar.remove(m); on.splice(i, 1); } continue; }
      const s = S * R0[a.id], pull = calm ? 1 : clamp(a.age * 1.6 - .1);
      if (pull >= 1 || a.landed) {                       // home: ease along the sleeve as others arrive
        m.position.x += (a.x - m.position.x) * (calm ? 1 : Math.min(1, dt * 12)); m.position.y *= .7; m.position.z *= .7; if (!a.landed) { a.landed = true; if (!calm) hv -= 1.5; }
      } else {                                           // in flight: out past the sleeve, then in
        a.from ??= m.position.clone(); const k = ease(pull), out = a.side * (len / 2 + .5), b = 1 - k;
        m.position.set(a.from.x * b * b + out * 2 * k * b + a.x * k * k, a.from.y * b * b + .5 * 2 * k * b, a.from.z * b * b + 1.6 * 2 * k * b);
      }
      m.quaternion.slerp(side, calm ? 1 : Math.min(1, dt * 7));
      const z = m.scale.x + (s - m.scale.x) * (calm ? 1 : Math.min(1, dt * 7)); m.scale.set(z, z, a.landed ? Math.max(.08, m.scale.z + (S * a.sq - m.scale.z) * .2) : z);
    }
    r.render(sc, cam);
  }};
}
let world, iron;
try { if (!T3) throw 0; world = World(); iron = Iron(); } catch (e) { root.classList.add('nogl'); console.warn('3D is off:', e); }

// ---- Particle body: points on tapered limbs, turned in 3D ----
const pts = [], rnd = (a, b) => a + Math.random() * (b - a);
const limb = (a, b, ra, rb, count, bulge = 0) => {
  for (let i = 0; i < count; i++) {
    const k = Math.random(), g = Math.random() * 6.283, w = ra + (rb - ra) * k + bulge * Math.sin(Math.min(1, k * 1.7) * 3.14), c = Math.cos(g), s = Math.sin(g);
    pts.push([a[0] + (b[0] - a[0]) * k + c * w, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + s * w, c, s]);
  }
};
const trunk = [[1.5, .06], [1.45, .1], [1.41, .185], [1.34, .205], [1.24, .185], [1.12, .15], [1.03, .142], [.95, .165], [.87, .168], [.82, .12]];
for (let i = 0; i < 1400; i++) {
  const y = rnd(.82, 1.5), j = trunk.findIndex(r => r[0] <= y), a = trunk[j - 1] || trunk[0], b = trunk[j], k = (a[0] - y) / ((a[0] - b[0]) || 1);
  const w = a[1] + (b[1] - a[1]) * k, g = Math.random() * 6.283, c = Math.cos(g), s = Math.sin(g);
  pts.push([c * w, y, s * w * .58, c, s]);
}
for (let i = 0; i < 330; i++) { const v = rnd(-1, 1), g = Math.random() * 6.283, w = Math.sqrt(1 - v * v); pts.push([Math.cos(g) * w * .088, 1.67 + v * .125, Math.sin(g) * w * .102, Math.cos(g) * w, Math.sin(g) * w]); }
limb([0, 1.57, 0], [0, 1.46, 0], .052, .062, 90);
for (const d of [-1, 1]) {
  limb([d * .2, 1.4, 0], [d * .275, 1.12, 0], .062, .042, 250, .012); limb([d * .275, 1.12, 0], [d * .325, .87, .04], .044, .027, 210, .008);
  limb([d * .325, .87, .04], [d * .345, .74, .06], .034, .016, 90, .008);
  limb([d * .09, .88, 0], [d * .108, .49, .01], .086, .053, 420, .008); limb([d * .108, .49, .01], [d * .115, .09, -.01], .052, .032, 340, .018);
  limb([d * .115, .05, -.05], [d * .135, .03, .17], .036, .026, 120);
}
const SPOT = [[0, 1.51, 0, .3], [-.205, 1.38, 0, .35], [0, 1.08, -.09, 3.5], [-.275, 1.12, 0, .5], [-.108, .49, .03, .45], [-.115, .1, 0, .8]];
const bc = $('body'), cx = bc.getContext('2d'); let ang = 0, spin = 0, drag = null, lastArea = -1, heat = 0;
const fitBody = () => { const d = Math.min(2, devicePixelRatio); bc.width = bc.clientWidth * d; bc.height = bc.clientHeight * d; };
fitBody();
bc.addEventListener('pointerdown', e => { drag = e.clientX; bc.setPointerCapture(e.pointerId); });
bc.addEventListener('pointermove', e => { if (drag !== null) { spin += (e.clientX - drag) * .011; drag = e.clientX; } });
for (const x of ['pointerup', 'pointercancel']) bc.addEventListener(x, () => drag = null);
function body(t) {
  const W = bc.width, H = bc.height, S = H / 2.02, area = window.painArea ?? 2, J = SPOT[area];
  if (area !== lastArea) { lastArea = area; heat = 0; spin = 0; }
  heat += (1 - heat) * .06;
  ang += (J[3] + spin + (drag === null && !calm ? Math.sin(t * .5) * .35 : 0) - ang) * .07;
  const c = Math.cos(ang), s = Math.sin(ang), dot = Math.max(1.6, H / 400), scan = calm ? -1 : 1.95 - (t * .45 % 2.4);
  cx.clearRect(0, 0, W, H);
  const X = (x, z) => W / 2 + (x * c + z * s) * S, Y = y => H * .955 - y * S;
  for (const p of pts) {
    const nz = p[4] * c - p[3] * s, near = Math.hypot(p[0] - J[0], (p[1] - J[1]) * .9, p[2] - J[2]);
    const hot = clamp(1 - near / .17) * heat, line = Math.abs(p[1] - scan) < .01;
    cx.globalAlpha = clamp((.32 + .68 * (1 - Math.abs(nz))) * (nz < 0 ? .65 : 1) + hot + (line ? .6 : 0));
    cx.fillStyle = line ? '#fff' : hot > .08 ? '#ff5a1f' : '#f5a21b';
    const z = dot * (1 + hot * 1.6 + (line ? .15 : 0)); cx.fillRect(X(p[0], p[2]), Y(p[1]), z, z);
  }
  const px = X(J[0], J[2]), py = Y(J[1]); cx.strokeStyle = '#ff5a1f'; cx.lineWidth = dot;
  for (const o of [0, .5]) { const k = calm ? .4 + o : (t * .7 + o) % 1; cx.globalAlpha = (1 - k) * heat; cx.beginPath(); cx.arc(px, py, S * (.03 + k * .15), 0, 6.283); cx.stroke(); }
  cx.globalAlpha = 1;
}

// ---- Reveals and phone digits ----
const ph = document.querySelector('.phone'); ph.setAttribute('aria-label', ph.textContent);
ph.innerHTML = [...ph.textContent].map(c => c === ' ' ? ' ' : `<span aria-hidden="true">${c}</span>`).join('');
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), {threshold: .2});
document.querySelectorAll('[data-r]').forEach(e => seen.observe(e));
const live = new Map(), watch = new IntersectionObserver(es => es.forEach(e => live.set(e.target, e.isIntersecting)), {rootMargin: '10%'});
[$('iron'), bc].forEach(e => watch.observe(e));

// ---- Pointer: parallax, magnetic buttons, cursor, phone wave ----
let cxp = innerWidth / 2, cyp = innerHeight / 2, px = cxp, py = cyp;
if (!calm) addEventListener('pointermove', e => {
  px = e.clientX; py = e.clientY;
  $('cursor').classList.add('go'); $('cursor').classList.toggle('on', !!e.target.closest?.('a,button,input,select'));
  if (e.pointerType !== 'mouse') return;
  for (const b of document.querySelectorAll('[data-mag]')) {
    const r = b.getBoundingClientRect(), dx = px - r.x - r.width / 2, dy = py - r.y - r.height / 2, near = Math.abs(dx) < r.width / 2 + 24 && Math.abs(dy) < r.height / 2 + 24;
    b.style.translate = near ? `${dx * .22}px ${dy * .3}px` : '';
  }
  if (ph.contains(e.target)) for (const d of ph.children) { const r = d.getBoundingClientRect(), k = clamp(1 - Math.abs(px - r.x - r.width / 2) / (r.width * 2.4)); d.style.transform = `translateY(${-k * 14}%) scaleY(${1 + k * .22})`; }
}, {passive: true});
ph.addEventListener('pointerleave', () => { for (const d of ph.children) d.style.transform = ''; });

// ---- Scroll ----
const say = document.querySelector('.say'), pic = $('pic');
function onScroll() {
  const vh = innerHeight, sy = scrollY;
  $('bar').style.transform = `scaleX(${clamp(sy / (root.scrollHeight - vh))})`;
  if (calm) return;
  const hp = clamp(sy / ($('hero').offsetHeight - vh)); say.style.opacity = clamp(1 - hp * 4); say.style.visibility = hp > .3 ? 'hidden' : '';
  const ws = $('words').children, r = $('words').getBoundingClientRect(), k = clamp((vh * .82 - r.top) / (r.height + vh * .22));
  for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('lit', i < k * ws.length);
  const q = pic.getBoundingClientRect(); pic.firstElementChild.style.transform = `translateY(${-clamp((vh - q.top) / (vh + q.height)) * 15}%)`;
}
addEventListener('scroll', onScroll, {passive: true});
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide || innerWidth > 900) { wide = innerWidth; world?.fit(); iron?.fit(); fitBody(); } onScroll(); });

let last = 0;
function frame(ms) {
  const t = calm ? 3 : ms / 1000, dt = calm ? .016 : Math.min(.05, t - last); last = t; flash *= .93;
  if (!calm) { mx += (px / innerWidth * 2 - 1 - mx) * .06; my += (py / innerHeight * 2 - 1 - my) * .06; }
  cxp += (px - cxp) * .22; cyp += (py - cyp) * .22; $('cursor').style.transform = `translate(${cxp}px,${cyp}px)`;
  world?.frame(t, dt); if (live.get($('iron'))) iron?.frame(t, dt); if (live.get(bc)) body(t);
  requestAnimationFrame(frame);
}
onScroll(); requestAnimationFrame(frame);
}

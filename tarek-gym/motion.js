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

// ---- Storm: smoke, embers and lightning in one fragment shader ----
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
const cv = $('storm'), gl = cv.getContext('webgl', {antialias: false, powerPreference: 'low-power'});
let U = null;
if (gl) {
  const p = gl.createProgram(), sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); };
  sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'); sh(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['r', 'm', 't', 'f'].map(x => [x, gl.getUniformLocation(p, x)]));
  } else { console.warn(gl.getProgramInfoLog(p)); cv.style.display = 'none'; }
}
// Resolution follows the device: it drops when frames run slow.
let q = .7;
const fit = () => { cv.width = Math.max(2, cv.clientWidth * q); cv.height = Math.max(2, cv.clientHeight * q); gl?.viewport(0, 0, cv.width, cv.height); };
if (U) fit();
function storm(t) {
  if (!U) return;
  gl.uniform2f(U.r, cv.width, cv.height); gl.uniform2f(U.m, mx, -my); gl.uniform1f(U.t, t % 600); gl.uniform1f(U.f, flash);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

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

// ---- Belts, phone digits, reveals ----
const word = '<span>WE LIVE TO LIFT<i></i>TAREK GYM<i></i>NABATIEH<i></i></span>';
const belts = [...document.querySelectorAll('.belt p')]; belts.forEach(b => b.innerHTML = word.repeat(8));
const ph = document.querySelector('.phone'); ph.setAttribute('aria-label', ph.textContent);
ph.innerHTML = [...ph.textContent].map(c => c === ' ' ? ' ' : `<span aria-hidden="true">${c}</span>`).join('');
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), {threshold: .25});
document.querySelectorAll('[data-r],.pic').forEach(e => seen.observe(e));
const live = new Map(), watch = new IntersectionObserver(es => es.forEach(e => live.set(e.target, e.isIntersecting)), {rootMargin: '10%'});
[cv, bc, belts[0]].forEach(e => watch.observe(e));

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
const hero = $('hero'), L = $('left'), R = $('right'), B = $('bolt'), G = document.querySelectorAll('.giant span'), say = document.querySelector('.say');
let hp = 0, sy = scrollY, vel = 0, run = 0;
function onScroll() {
  const vh = innerHeight; sy = scrollY;
  $('bar').style.transform = `scaleX(${clamp(sy / (root.scrollHeight - vh))})`;
  if (calm) return;
  hp = clamp(sy / (hero.offsetHeight - vh));
  const ws = $('words').children, r = $('words').getBoundingClientRect(), k = clamp((vh * .82 - r.top) / (r.height + vh * .22));
  for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('lit', i < k * ws.length);
  document.querySelectorAll('[data-slide]').forEach(h => { const b = h.parentElement.getBoundingClientRect(); h.style.transform = innerWidth > 700 ? `translateX(${clamp(b.top / vh, -1, 1) * 28 * h.dataset.slide}vw)` : ''; });
}
addEventListener('scroll', onScroll, {passive: true});
addEventListener('resize', () => { if (U) fit(); fitBody(); onScroll(); });

let last = 0, prev = sy, slow = 0;
function frame(ms) {
  const t = ms / 1000, dt = Math.min(.1, t - last); last = t;
  vel += ((sy - prev) - vel) * .12; prev = sy; flash *= .95;
  mx += (px / innerWidth * 2 - 1 - mx) * .06; my += (py / innerHeight * 2 - 1 - my) * .06;
  cxp += (px - cxp) * .22; cyp += (py - cyp) * .22; $('cursor').style.transform = `translate(${cxp}px,${cyp}px)`;
  if (live.get(cv)) {
    if (hp < .8) storm(t);
    if (q > .35 && dt > .034 && t > 4 && ++slow > 40) { slow = 0; q -= .15; fit(); }
    const e = hp * hp * (3 - 2 * hp), z = 1 + 30 * Math.pow(clamp((hp - .12) / .72), 3), out = e * 620;
    L.setAttribute('transform', `translate(${-out - mx * 7} ${-my * 4 + e * 60})`);
    R.setAttribute('transform', `translate(${out + mx * 12} ${my * 6 - e * 60})`);
    B.setAttribute('transform', `translate(530 815) scale(${z}) translate(-530 -815)`);
    B.setAttribute('fill', `rgb(${255 - 10 * clamp(hp * 1.6)},${255 - 93 * clamp(hp * 1.6)},${255 - 228 * clamp(hp * 1.6)})`);
    G[0].style.translate = `${-e * 60 - mx * .8}vw ${-my * 6}px`; G[1].style.translate = `${e * 60 - mx * .8}vw ${-my * 6}px`;
    hero.style.setProperty('--veil', clamp(1 - hp * 3)); say.style.opacity = clamp(1 - hp * 4); say.style.visibility = hp > .3 ? 'hidden' : '';
  }
  if (live.get(belts[0])) { run = (run + dt * 90 + Math.abs(vel) * .9) % (belts[0].scrollWidth / 8); belts[0].style.transform = `translateX(${-run}px)`; belts[1].style.transform = `translateX(${run - belts[1].scrollWidth / 8}px)`; }
  if (live.get(bc)) body(t);
  if (!calm) requestAnimationFrame(frame);
}
onScroll();
if (calm) { const still = () => { storm(3); body(3); }; ang = SPOT[2][3]; heat = 1; still(); document.addEventListener('click', () => setTimeout(() => { for (let i = 0; i < 60; i++) body(3); })); }
else requestAnimationFrame(frame);
}

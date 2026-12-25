{
// ---- Edit prices and services here. The whole page reads them from here. ----
const PHONE = '9613653718';
const ITEMS = [
  {id:'gym', c:'#f5a21b', w:44, h:250,     price:30, max:12, ar:['اشتراك النادي','بالشهر','شهر اشتراك'],              en:['Gym membership','Per month','Gym, months']},
  {id:'hussein', c:'#f6f3ec', w:34, h:215, price:15, max:31, ar:['تدريب شخصي مع حسين مراد','للجلسة','تدريب مع حسين'],  en:['Personal training with Hussein Mourad','Per session','Training with Hussein']},
  {id:'abbas', c:'#a9a9b0', w:28, h:180,   price:10, max:31, ar:['تدريب شخصي مع عباس حجيج','للجلسة','تدريب مع عباس'],  en:['Personal training with Abbas Hojeij','Per session','Training with Abbas']},
  {id:'physio', c:'#ff5a1f', w:38, h:235,  price:30, max:31, ar:['علاج فيزيائي مع حسين مراد','للجلسة','علاج فيزيائي'], en:['Physical therapy with Hussein Mourad','Per session','Physical therapy']},
  {id:'food', c:'#ffd36b', w:18, h:120,    price:0,  max:1,  ar:['استشارة تغذية','السعر حسب الخطّة','استشارة تغذية'],   en:['Nutrition advice','Price depends on the plan','Nutrition advice']},
];
const AREAS = {ar:['الرقبة','الكتف','الظهر','الكوع','الركبة','الكاحل'], en:['Neck','Shoulder','Back','Elbow','Knee','Ankle']};
const T = {
  ar:{ask:'اسأل',add:'ضيفها',added:'مضافة',more:'زيد',less:'نقّص',hi:'مرحبا نادي طارق،',me:'أنا',want:'بدّي إشترك بهالخطّة:',total:'المجموع',time:'أنسب وقت',tbd:'السعر لاحقاً',
      pain:a=>`مرحبا حسين، عندي وجع ب${a} وبدّي إحجز جلسة علاج فيزيائي.`,book:a=>`احجز جلسة: ${a}`},
  en:{ask:'Ask us',add:'Add it',added:'Added',more:'More',less:'Fewer',hi:'Hello Tarek Gym,',me:'I am',want:'I would like this plan:',total:'Total',time:'Best time',tbd:'price to confirm',
      pain:a=>`Hello Hussein, I have pain in my ${a.toLowerCase()} and would like to book a physical therapy session.`,book:a=>`Book a session: ${a}`}
};
const $ = id => document.getElementById(id);
const wa = text => `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
const texts = [...document.querySelectorAll('[data-en]')].map(el => ({el, ar:el.textContent, en:el.dataset.en}));
let s = {lang:'ar', n:{gym:1}, area:2, name:'', when:'0'};
try { if (localStorage.getItem('tarek-lang') === 'en') s.lang = 'en'; } catch {}

function build() {            // everything that depends on the language
  const t = T[s.lang], root = document.documentElement;
  root.lang = s.lang; root.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
  texts.forEach(x => x.el.textContent = x[s.lang]);
  $('lang').textContent = s.lang === 'ar' ? 'EN' : 'ع';
  $('lang').setAttribute('aria-label', s.lang === 'ar' ? 'English' : 'العربية');
  $('chips').setAttribute('aria-label', s.lang === 'ar' ? 'وين الوجع؟' : 'Where does it hurt?');
  const w = $('words');
  w.innerHTML = (s.lang === 'ar' ? w.dataset.ar : w.dataset.enWords).split(' ').map(x => `<span>${x}</span>`).join(' ');
  document.querySelectorAll('[data-p]').forEach(x => x.textContent = '$' + ITEMS.find(i => i.id === x.dataset.p).price);
  $('rows').innerHTML = ITEMS.map(i => { const [name, per] = i[s.lang]; return `<li id="c-${i.id}" style="--c:${i.c}">
    <div class="cost">${i.price ? '$' + i.price : '?'}</div><h3>${name}</h3><p>${per}</p>
    ${i.price ? `<div class="step" role="group" aria-label="${name}"><button type="button" data-id="${i.id}" data-d="-1" aria-label="${t.less}">−</button><b id="n-${i.id}" aria-live="polite"></b><button type="button" data-id="${i.id}" data-d="1" aria-label="${t.more}">+</button></div>`
      : `<button type="button" class="tick" id="n-${i.id}" data-id="${i.id}" data-d="0"></button>`}</li>`; }).join('');
  $('chips').innerHTML = AREAS[s.lang].map((a, i) => `<button type="button" data-area="${i}">${a}</button>`).join('');
  document.querySelectorAll('[data-wa]').forEach(a => a.href = wa(t.hi));
  update(); now();
}
// Marks the slot that is on now, by the clock in Lebanon.
function now() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'Asia/Beirut', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'}).formatToParts(new Date()).map(x => [x.type, x.value]));
  const h = +p.hour + p.minute / 60, open = !['Sat', 'Sun'].includes(p.weekday);
  document.querySelectorAll('#slots li').forEach(li => { li.classList.toggle('now', open && h >= +li.dataset.from && h < +li.dataset.to); li.dataset.now = s.lang === 'ar' ? 'هلّق' : 'Now'; });
}
setInterval(now, 60000);
function update() {           // everything that depends on the choices
  const t = T[s.lang], on = ITEMS.filter(i => s.n[i.id]);
  const sum = on.reduce((a, i) => a + i.price * s.n[i.id], 0);
  for (const i of ITEMS) {
    const n = s.n[i.id] || 0, el = $('n-' + i.id);
    $('c-' + i.id).classList.toggle('on', !!n);
    if (i.price) {
      el.textContent = n;
      el.previousElementSibling.disabled = n <= 0;
      el.nextElementSibling.disabled = n >= i.max;
    } else { el.textContent = n ? t.added : t.add; el.setAttribute('aria-pressed', !!n); }
  }
  count(sum); loadBar();
  $('name').value = s.name; $('when').value = s.when;
  const msg = [t.hi, s.name.trim() && `${t.me} ${s.name.trim()}.`];
  if (on.length) msg.push(t.want, ...on.map(i => `- ${i[s.lang][0]}${i.price ? ` × ${s.n[i.id]} = $${i.price * s.n[i.id]}` : ` (${t.tbd})`}`), `${t.total}: $${sum}`);
  if (s.when !== '0') msg.push(`${t.time}: ${$('when').selectedOptions[0].textContent}`);
  $('send').href = wa(msg.filter(Boolean).join('\n'));
  document.querySelectorAll('[data-area]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.area === s.area));
  const area = AREAS[s.lang][s.area];
  $('ask').textContent = t.book(area); $('ask').href = wa(t.pain(area));
  window.painArea = s.area;
}
// The total rolls to its new value.
let shown = 0, target = 0, roll = 0;
function count(v) {
  target = v; cancelAnimationFrame(roll);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) { shown = v; $('sum').textContent = '$' + v; return; }
  const f = () => { shown += (target - shown) * .16; if (Math.abs(target - shown) < .5) shown = target;
    $('sum').textContent = '$' + Math.round(shown); if (shown !== target) roll = requestAnimationFrame(f); };
  f();
}
// The barbell: one plate a side for every unit, and the bar bends as it fills.
let had = {};
function loadBar() {
  const W = innerWidth < 700 ? 560 : 1400, H = 280, C = W / 2, grip = W * .17, room = C - grip - 26;
  const all = ITEMS.flatMap(i => Array.from({length: s.n[i.id] || 0}, (_, k) => ({...i, fresh: k >= (had[i.id] || 0)})));
  const k = Math.min(1, room / (all.reduce((a, p) => a + p.w + 4, 0) || 1)), bend = Math.min(34, all.length * 2.2);
  const y = x => H / 2 + bend * ((x - C) / C) ** 2 - bend / 3, tilt = x => Math.atan(2 * bend * (x - C) / C ** 2) * 57.3;
  let x = grip, out = '';
  for (const p of all) {
    const w = p.w * k, step = (p.w + 4) * k;
    for (const d of [-1, 1]) { const cx = C + d * (x + w / 2);
      out += `<g transform="translate(${cx} ${y(cx)}) rotate(${tilt(cx)})"><g class="plate ${p.fresh ? 'new' : ''}" style="--from:${d * 420}px">
        <rect x="${-w / 2}" y="${-p.h / 2}" width="${w}" height="${p.h}" rx="${Math.min(9, w / 2.5)}" fill="${p.c}"/>
        <rect x="${-w / 2}" y="${-p.h / 2}" width="${w}" height="${p.h}" rx="${Math.min(9, w / 2.5)}" fill="url(#shade)"/>
        <rect x="${-w * .14}" y="${-p.h / 2 + 14}" width="${w * .28}" height="${p.h - 28}" rx="${w * .1}" fill="#000" opacity=".22"/></g></g>`; }
    x += step;
  }
  const rod = (a, b, w, c) => { const m = (a + b) / 2, q = 2 * y(m) - (y(a) + y(b)) / 2;
    return `<path d="M${a} ${y(a)}Q${m} ${q} ${b} ${y(b)}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`; };
  const col = d => { const cx = C + d * (grip - 9); return `<rect x="${cx - 7}" y="${y(cx) - 24}" width="14" height="48" rx="4" fill="#d8d8dc"/>`; };
  $('bell').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('bell').innerHTML = `<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".16" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient></defs>`
    + rod(14, W - 14, 19, '#0c0c0d') + rod(14, W - 14, 13, '#8f8f96') + rod(C - grip, C + grip, 5, '#e9e9ee') + col(-1) + col(1) + out;
  if (all.some(p => p.fresh) && !document.documentElement.classList.contains('loading')) {
    $('rack').classList.remove('hit'); void $('rack').offsetWidth; $('rack').classList.add('hit');
    try { navigator.vibrate?.(25); } catch {}
  }
  had = {...s.n};
}
addEventListener('resize', loadBar);
const later = () => window.claude?.hot?.snapshot?.(() => s);
document.addEventListener('click', e => {
  if (e.target.closest('#nav a')) { $('nav').classList.remove('show'); $('menu').setAttribute('aria-expanded', false); }
  const b = e.target.closest('button'); if (!b) return;
  const {id, d, area, add} = b.dataset;
  if (id) {
    const it = ITEMS.find(i => i.id === id), n = s.n[id] || 0;
    s.n[id] = d === '0' ? +!n : Math.min(it.max, Math.max(0, n + +d)); update();
  } else if (area) { s.area = +area; update(); }
  else if (add) { s.n[add] = s.n[add] || 1; update(); $('rack').scrollIntoView({block:'center', behavior:'smooth'}); }
  else if (b.id === 'menu') { const on = $('nav').classList.toggle('show'); b.setAttribute('aria-expanded', on); }
  else if (b.id === 'lang') { s.lang = s.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('tarek-lang', s.lang); } catch {} build(); dispatchEvent(new Event('scroll')); }
  later();
});
$('name').addEventListener('input', e => { s.name = e.target.value; update(); later(); });
$('when').addEventListener('change', e => { s.when = e.target.value; update(); later(); });
$('form').addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
const start = d => { if (d && d.n) s = {...s, ...d}; build(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}

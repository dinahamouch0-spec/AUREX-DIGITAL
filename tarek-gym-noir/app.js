{
// ---- Edit prices, services and texts here ----
const PHONE = '9613653718';
const ITEMS = [
  {id:'gym',     price:30, max:12, ar:['اشتراك النادي','بالشهر','أوقات للرجال وأوقات للنساء، من الاثنين للجمعة.'], en:['Gym membership','a month',"Men's hours and women's hours, Monday to Friday."]},
  {id:'hussein', price:15, max:31, ar:['تدريب مع حسين مراد','للجلسة','تدريب شخصي مع معالج فيزيائي.'], en:['Training with Hussein Mourad','a session','Personal training with a physiotherapist.']},
  {id:'abbas',   price:10, max:31, ar:['تدريب مع عباس حجيج','للجلسة','تدريب شخصي، وجه لوجه.'], en:['Training with Abbas Hojeij','a session','Personal training, one to one.']},
  {id:'physio',  price:30, max:31, ar:['علاج فيزيائي مع حسين مراد','للجلسة','جلسة لإصابتك أو وجعك.'], en:['Physical therapy with Hussein Mourad','a session','A session for your injury or pain.']},
  {id:'food',    price:0,  max:1,  ar:['استشارة تغذية','السعر حسب الخطّة',''], en:['Nutrition advice','Price depends on the plan','']},
];
const AREAS = {ar:['الرقبة','الكتف','الظهر','الكوع','الركبة','الكاحل'], en:['Neck','Shoulder','Back','Elbow','Knee','Ankle']};
const TIMES = {ar:['أي وقت','الصبح','بعد الضهر','المسا'], en:['Any time','Morning','Afternoon','Evening']};
const T = {
  ar:{put:'زيدها عالخطّة',add:'ضيفها',added:'مضافة',more:'زيد',less:'نقّص',hi:'مرحبا نادي طارق،',me:'أنا',want:'بدّي إشترك بهالخطّة:',total:'المجموع',time:'أنسب وقت',tbd:'السعر لاحقاً',now:'هلّق',where:'وين الوجع؟',
      pain:a=>`مرحبا حسين، عندي وجع ب${a} وبدّي إحجز جلسة علاج فيزيائي.`,book:a=>`احجز جلسة: ${a}`},
  en:{put:'Add to my plan',add:'Add it',added:'Added',more:'More',less:'Fewer',hi:'Hello Tarek Gym,',me:'I am',want:'I would like this plan:',total:'Total',time:'Best time',tbd:'price to confirm',now:'now',where:'Where does it hurt?',
      pain:a=>`Hello Hussein, I have pain in my ${a.toLowerCase()} and would like to book a physical therapy session.`,book:a=>`Book a session: ${a}`}
};
const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wa = text => `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
const texts = all('[data-en]').map(el => ({el, ar: el.textContent, en: el.dataset.en}));
const arrow = '<svg class="ar"><use href="#arrow"/></svg>';
let s = {lang: 'ar', n: {gym: 1}, area: 2, name: '', when: 0};
try { if (localStorage.getItem('tarek-lang') === 'en') s.lang = 'en'; } catch {}

function build() {
  const t = T[s.lang], L = s.lang;
  root.lang = L; root.dir = L === 'ar' ? 'rtl' : 'ltr';
  texts.forEach(x => x.el.textContent = x[L]);
  $('lang').textContent = L === 'ar' ? 'English' : 'العربية'; $('lang').lang = L === 'ar' ? 'en' : 'ar';
  const w = $('words'); w.innerHTML = (L === 'ar' ? w.dataset.ar : w.dataset.enWords).split(' ').map(x => `<span>${x}</span>`).join(' ');
  $('steps').innerHTML = ITEMS.filter(i => i.price).map(i => `<li><h3>${i[L][0]}</h3><div class="price"><b dir="ltr">$${i.price}</b><span>${i[L][1]}</span></div><p>${i[L][2]}</p><button class="btn" type="button" data-add="${i.id}"><span>${t.put}</span>${arrow}</button></li>`).join('');
  $('rows').innerHTML = ITEMS.map(i => `<li><h3>${i[L][0]}</h3><p>${i.price ? `<span dir="ltr">$${i.price}</span> ` : ''}${i[L][1]}</p>${i.price
    ? `<div class="step" role="group" aria-label="${i[L][0]}"><button type="button" data-id="${i.id}" data-d="-1" aria-label="${t.less}">−</button><b id="n-${i.id}" aria-live="polite"></b><button type="button" data-id="${i.id}" data-d="1" aria-label="${t.more}">+</button></div>`
    : `<button type="button" class="tick" id="n-${i.id}" data-id="${i.id}" data-d="0"></button>`}<div class="cell" id="c-${i.id}"></div></li>`).join('');
  $('chips').innerHTML = AREAS[L].map((a, i) => `<button type="button" data-area="${i}">${a}</button>`).join(''); $('chips').setAttribute('aria-label', t.where);
  $('when').innerHTML = TIMES[L].map((a, i) => `<button type="button" data-when="${i}">${a}</button>`).join('');
  all('[data-wa]').forEach(a => a.href = wa(t.hi));
  update(); clock(); onScroll();
}
let shown = 30, target = 30, roll = 0;
function count(v) {
  target = v; cancelAnimationFrame(roll);
  const f = () => { shown += (target - shown) * .16; if (Math.abs(target - shown) < .5 || calm) shown = target; $('sum').textContent = '$' + Math.round(shown); if (shown !== target) roll = requestAnimationFrame(f); }; f();
}
function update() {
  const t = T[s.lang], L = s.lang, on = ITEMS.filter(i => s.n[i.id]), sum = on.reduce((a, i) => a + i.price * s.n[i.id], 0);
  for (const i of ITEMS) {
    const n = s.n[i.id] || 0, el = $('n-' + i.id);
    if (i.price) { el.textContent = n; el.previousElementSibling.disabled = !n; el.nextElementSibling.disabled = n >= i.max; $('c-' + i.id).textContent = n ? '$' + n * i.price : ''; }
    else { el.textContent = n ? t.added : t.add; el.setAttribute('aria-pressed', !!n); }
  }
  count(sum);
  if ($('name').value !== s.name) $('name').value = s.name;
  const msg = [t.hi, s.name.trim() && `${t.me} ${s.name.trim()}.`];
  if (on.length) msg.push(t.want, ...on.map(i => `- ${i[L][0]}${i.price ? ` × ${s.n[i.id]} = $${i.price * s.n[i.id]}` : ` (${t.tbd})`}`), `${t.total}: $${sum}`);
  if (s.when) msg.push(`${t.time}: ${TIMES[L][s.when]}`);
  $('send').href = wa(msg.filter(Boolean).join('\n'));
  all('[data-area]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.area === s.area));
  all('[data-when]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.when === s.when));
  $('ask').firstElementChild.textContent = t.book(AREAS[L][s.area]); $('ask').href = wa(t.pain(AREAS[L][s.area]));
}
// Marks the slot that is on now, by the clock in Lebanon.
function clock() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'Asia/Beirut', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'}).formatToParts(new Date()).map(x => [x.type, x.value]));
  const h = +p.hour + p.minute / 60, open = !['Sat', 'Sun'].includes(p.weekday);
  all('#slots li').forEach(li => { const a = +li.dataset.from, b = +li.dataset.to; li.classList.toggle('now', open && h >= a && h < b); li.style.setProperty('--at', clamp((h - a) / (b - a))); li.children[1].dataset.now = T[s.lang].now; });
}
setInterval(clock, 60000);

const later = () => window.claude?.hot?.snapshot?.(() => s);
const menu = on => { $('nav').classList.toggle('show', on); $('head').classList.toggle('open', on); $('menu').setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; };
document.addEventListener('click', e => {
  if (e.target.closest('#nav a')) return menu(false);
  const b = e.target.closest('button'); if (!b) return;
  const {id, d, area, when, add} = b.dataset;
  if (id) { const it = ITEMS.find(i => i.id === id), n = s.n[id] || 0; s.n[id] = d === '0' ? +!n : clamp(n + +d, 0, it.max); update(); }
  else if (area) { s.area = +area; update(); }
  else if (when) { s.when = +when; update(); }
  else if (add) { s.n[add] = s.n[add] || 1; update(); $('plan').scrollIntoView(); }
  else if (b.id === 'menu') menu(!$('nav').classList.contains('show'));
  else if (b.id === 'lang') { s.lang = s.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('tarek-lang', s.lang); } catch {} build(); }
  later();
});
addEventListener('keydown', e => e.key === 'Escape' && menu(false));
$('name').addEventListener('input', e => { s.name = e.target.value; update(); later(); });
$('form').addEventListener('submit', e => { e.preventDefault(); $('send').click(); });

// ---- Reel ----
const N = 57, film = $('film'), cx = film.getContext('2d'), frames = [], reel = $('services');
const load = i => new Promise(ok => { const im = new Image(); im.onload = im.onerror = () => { ok(); if (Math.round(at) === i || drawn < 0) paint(); }; im.src = `img/f/${String(i).padStart(3, '0')}.webp`; frames[i] = im; });
let at = 0, goal = 0, drawn = -1, step = -2;
function paint() {                                       // nearest loaded frame, so a slow connection still moves
  const i = Math.round(at); let k = -1;
  for (let d = 0; d < N && k < 0; d++) for (const j of [i - d, i + d]) if (frames[j]?.complete && frames[j].naturalWidth) { k = j; break; }
  if (k >= 0 && k !== drawn) { cx.drawImage(frames[k], 0, 0, film.width, film.height); drawn = k; }
}
const veiled = new Set(all('[data-r],[data-open]'));
function onScroll() {
  const vh = innerHeight, y = scrollY;
  if (!root.classList.contains('loading')) for (const e of veiled) if (e.getBoundingClientRect().top < vh * .86) { e.classList.add('seen'); veiled.delete(e); }
  $('head').classList.toggle('solid', y > 40);
  const W = $('words'), r = W.getBoundingClientRect(), k = calm ? 1 : clamp((vh * .8 - r.top) / (r.height + vh * .15)), ws = W.children;
  for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('lit', i < k * ws.length);
  if (calm) { at = goal = N - 1; paint(); return; }
  const q = reel.getBoundingClientRect(), p = clamp(-q.top / (q.height - vh || 1)), t = clamp((p - .05) / .93) * 4;
  goal = t / 4 * (N - 1);
  const now = p < .05 ? -1 : Math.min(3, t % 1 < .3 && t < 4 ? Math.floor(t) - 1 : Math.floor(t));
  if (now !== step || !$('steps').querySelector('.on')) { step = now; $('intro').classList.toggle('off', t > .16); [...$('steps').children].forEach((li, i) => { li.classList.toggle('on', i === now); li.classList.toggle('past', i < now); }); }
  $('intro').classList.toggle('off', t > .16);
  [...$('rail').children].forEach((e, i) => e.style.setProperty('--p', clamp(t - i)));
  $('shot').style.transform = y < vh ? `translateY(${y * .28}px) scale(${1 + y / vh * .12})` : '';
  $('shot').style.opacity = clamp(1.15 - y / vh);
  for (const im of all('.coach img,.care img,.visit>img')) { const b = im.parentElement.getBoundingClientRect(); if (b.bottom > 0 && b.top < vh) im.style.transform = `translateY(${-clamp((vh - b.top) / (vh + b.height)) * 12}%)`; }
}
$('rail').innerHTML = '<i></i>'.repeat(4);
let prev = scrollY; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - prev) > 8) { $('head').classList.toggle('away', y > prev && y > innerHeight * .5 && !$('nav').classList.contains('show')); prev = y; } onScroll(); }, {passive: true});
addEventListener('resize', onScroll);
const tick = () => { at += (goal - at) * .14; if (Math.abs(goal - at) < .02) at = goal; paint(); requestAnimationFrame(tick); };
const start = d => { if (d && d.n) s = {...s, ...d}; build(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
if (!calm) requestAnimationFrame(tick);

// ---- Loader ----
const first = [document.fonts.ready, document.querySelector('.shot img').decode().catch(() => {}), document.querySelector('.brand img').decode().catch(() => {}), ...Array.from({length: 8}, (_, i) => load(i * 8))];
Promise.all(first).then(async () => { for (let i = 0; i < N; i++) if (!frames[i]) { const batch = [load(i)]; while (batch.length < 6 && ++i < N) if (!frames[i]) batch.push(load(i)); await Promise.all(batch); } });
if (calm) root.classList.remove('loading');
else {
  let ready = 0, val = 0; const t0 = performance.now(); first.forEach(p => p.then(() => ready++));
  const open = t1 => { const g = now => { const k = clamp((now - t1) / 1250), e = k * k * k; $('gate').setAttribute('transform', `scale(${1 + e * 60}) translate(${-6 * k} ${-2 * k})`); if (k < 1) requestAnimationFrame(g); else root.classList.add('done'); }; requestAnimationFrame(g); };
  const run = now => {
    val = Math.max(val, now - t0 > 8000 ? 1 : Math.min((now - t0) / 1900, .2 + .8 * ready / first.length)); val = clamp(val);
    $('pct').textContent = Math.round(val * 100); $('wire').style.strokeDashoffset = 1 - val;
    if (val < 1) return requestAnimationFrame(run);
    root.classList.add('lit');
    setTimeout(() => { $('fill').style.display = $('wire').style.display = 'none'; root.classList.remove('loading'); onScroll(); open(performance.now()); }, 520);
  };
  requestAnimationFrame(run);
}
}

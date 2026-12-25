{
// ---- Edit prices and services here. The whole page reads them from here. ----
const PHONE = '9613653718';
const ITEMS = [
  {id:'gym', c:'#f5a21b',     price:30, max:12, ar:['اشتراك النادي','بالشهر','شهر اشتراك'],              en:['Gym membership','Per month','Gym, months']},
  {id:'hussein', c:'#f6f3ec', price:15, max:31, ar:['تدريب شخصي مع حسين مراد','للجلسة','تدريب مع حسين'],  en:['Personal training with Hussein Mourad','Per session','Training with Hussein']},
  {id:'abbas', c:'#a9a9b0',   price:10, max:31, ar:['تدريب شخصي مع عباس حجيج','للجلسة','تدريب مع عباس'],  en:['Personal training with Abbas Hojeij','Per session','Training with Abbas']},
  {id:'physio', c:'#ff5a1f',  price:30, max:31, ar:['علاج فيزيائي مع حسين مراد','للجلسة','علاج فيزيائي'], en:['Physical therapy with Hussein Mourad','Per session','Physical therapy']},
  {id:'food', c:'#ffd36b',    price:0,  max:1,  ar:['استشارة تغذية','السعر حسب الخطّة','استشارة تغذية'],   en:['Nutrition advice','Price depends on the plan','Nutrition advice']},
];
const AREAS = {ar:['الرقبة','الكتف','الظهر','الكوع','الركبة','الكاحل'], en:['Neck','Shoulder','Back','Elbow','Knee','Ankle']};
const TIMES = {ar:['أي وقت','الصبح','بعد الضهر','المسا'], en:['Any time','Morning','Afternoon','Evening']};
const T = {
  ar:{ask:'اسأل',add:'زيد عالبار',prev:'السابق',next:'التالي',empty:'البار فاضي. اختار وزن.',more:'زيد',less:'نقّص',hi:'مرحبا نادي طارق،',me:'أنا',want:'بدّي إشترك بهالخطّة:',total:'المجموع',time:'أنسب وقت',tbd:'السعر لاحقاً',
      pain:a=>`مرحبا حسين، عندي وجع ب${a} وبدّي إحجز جلسة علاج فيزيائي.`,book:a=>`احجز جلسة: ${a}`},
  en:{ask:'Ask us',add:'Add to bar',prev:'Previous',next:'Next',empty:'The bar is empty. Pick a plate.',more:'More',less:'Fewer',hi:'Hello Tarek Gym,',me:'I am',want:'I would like this plan:',total:'Total',time:'Best time',tbd:'price to confirm',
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
  $('rows').innerHTML = ITEMS.map(i => { const [name, per] = i[s.lang]; return `<li style="--c:${i.c}">
    <button class="grab" type="button" tabindex="-1" aria-hidden="true" data-id="${i.id}" data-d="1"></button>
    <h3>${i.id === 'gym' ? name : i[s.lang][2]}</h3><p>${i.price ? `<span dir="ltr">$${i.price}</span> ${per}` : per}</p>
    <div class="step" role="group" aria-label="${name}"><button class="less" type="button" data-id="${i.id}" data-d="-1" aria-label="${t.less}">−</button>
    <button class="more" type="button" data-id="${i.id}" data-d="1"><span>${t.add}</span><b id="n-${i.id}" aria-live="polite"></b></button></div></li>`; }).join('');
  $('when').innerHTML = TIMES[s.lang].map((x, i) => `<button type="button" data-when="${i}">${x}</button>`).join('');
  document.querySelector('.prev').setAttribute('aria-label', t.prev); document.querySelector('.next').setAttribute('aria-label', t.next);
  $('dots').innerHTML = ITEMS.map(() => '<i></i>').join('');
  $('chips').innerHTML = AREAS[s.lang].map((a, i) => `<button type="button" data-area="${i}">${a}</button>`).join('');
  document.querySelectorAll('[data-wa]').forEach(a => a.href = wa(t.hi));
  update();
}
function update() {           // everything that depends on the choices
  const t = T[s.lang], on = ITEMS.filter(i => s.n[i.id]);
  const sum = on.reduce((a, i) => a + i.price * s.n[i.id], 0);
  for (const i of ITEMS) {
    const n = s.n[i.id] || 0, el = $('n-' + i.id), more = el.parentElement;
    el.textContent = n || ''; more.previousElementSibling.disabled = !n; more.disabled = n >= i.max;
  }
  $('lines').innerHTML = on.map(i => `<li><span>${i[s.lang][2]}${i.price ? ` × ${s.n[i.id]}` : ''}</span>${i.price ? `<b dir="ltr">$${i.price * s.n[i.id]}</b>` : `<b class="t">${t.tbd}</b>`}</li>`).join('') || `<li>${t.empty}</li>`;
  count(sum); dispatchEvent(new CustomEvent('gym', {detail: {items: ITEMS, n: s.n}})); window.gymState = {items: ITEMS, n: s.n};
  if ($('name').value !== s.name) $('name').value = s.name;
  document.querySelectorAll('[data-when]').forEach(b => b.setAttribute('aria-pressed', b.dataset.when === String(s.when)));
  const msg = [t.hi, s.name.trim() && `${t.me} ${s.name.trim()}.`];
  if (on.length) msg.push(t.want, ...on.map(i => `- ${i[s.lang][0]}${i.price ? ` × ${s.n[i.id]} = $${i.price * s.n[i.id]}` : ` (${t.tbd})`}`), `${t.total}: $${sum}`);
  if (+s.when) msg.push(`${t.time}: ${TIMES[s.lang][s.when]}`);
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
  if (document.documentElement.classList.contains('loading') || matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) { shown = v; $('sum').textContent = $('dock').textContent = '$' + v; return; }
  const f = () => { shown += (target - shown) * .16; if (Math.abs(target - shown) < .5) shown = target;
    $('sum').textContent = $('dock').textContent = '$' + Math.round(shown); if (shown !== target) roll = requestAnimationFrame(f); };
  f();
}
const later = () => window.claude?.hot?.snapshot?.(() => s);
document.addEventListener('click', e => {
  if (e.target.closest('#nav a')) { $('nav').classList.remove('show'); $('menu').setAttribute('aria-expanded', false); }
  const b = e.target.closest('button'); if (!b) return;
  const {id, d, area, add} = b.dataset;
  if (id) {
    const it = ITEMS.find(i => i.id === id), n = s.n[id] || 0;
    s.n[id] = Math.min(it.max, Math.max(0, n + +d)); update();
  } else if (area) { s.area = +area; update(); }
  else if (add) { s.n[add] = s.n[add] || 1; update(); $('order').scrollIntoView({behavior:'smooth'}); }
  else if (b.dataset.when) { s.when = b.dataset.when; update(); }
  else if (b.dataset.go) { const r = $('rows'); r.scrollBy({left: b.dataset.go * r.clientWidth, behavior: 'smooth'}); }
  else if (b.id === 'menu') { const on = $('nav').classList.toggle('show'); b.setAttribute('aria-expanded', on); }
  else if (b.id === 'lang') { s.lang = s.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('tarek-lang', s.lang); } catch {} build(); dispatchEvent(new Event('scroll')); }
  later();
});
$('name').addEventListener('input', e => { s.name = e.target.value; update(); later(); });
$('order').addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
const start = d => { if (d && d.n) s = {...s, ...d}; build(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}

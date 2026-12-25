{
// ---- Edit prices and services here. The coach cards and physio text in index.html repeat them. ----
const PHONE = '9613653718';
const ITEMS = [
  {id:'gym',     price:30, max:12, ar:['اشتراك النادي','بالشهر','شهر اشتراك'],              en:['Gym membership','Per month','Gym, months']},
  {id:'hussein', price:15, max:31, ar:['تدريب شخصي مع حسين مراد','للجلسة','تدريب مع حسين'],  en:['Personal training with Hussein Mourad','Per session','Training with Hussein']},
  {id:'abbas',   price:10, max:31, ar:['تدريب شخصي مع عباس حجيج','للجلسة','تدريب مع عباس'],  en:['Personal training with Abbas Hojeij','Per session','Training with Abbas']},
  {id:'physio',  price:30, max:31, ar:['علاج فيزيائي مع حسين مراد','للجلسة','علاج فيزيائي'], en:['Physical therapy with Hussein Mourad','Per session','Physical therapy']},
  {id:'food',    price:0,  max:1,  ar:['استشارة تغذية','السعر حسب الخطّة','استشارة تغذية'],   en:['Nutrition advice','Price depends on the plan','Nutrition advice']},
];
const AREAS = {ar:['الرقبة','الكتف','الظهر','الكوع','الركبة','الكاحل'], en:['Neck','Shoulder','Back','Elbow','Knee','Ankle']};
const T = {
  ar:{ask:'اسأل',add:'ضيفها',added:'مضافة',more:'زيد',less:'نقّص',hi:'مرحبا نادي طارق،',me:'أنا',want:'بدّي إشترك بهالخطّة:',total:'المجموع',time:'أنسب وقت',tbd:'السعر لاحقاً',empty:'اختار خدمة من اللائحة',
      pain:a=>`مرحبا حسين، عندي وجع ب${a} وبدّي إحجز جلسة علاج فيزيائي.`,book:a=>`احجز جلسة: ${a}`},
  en:{ask:'Ask us',add:'Add it',added:'Added',more:'More',less:'Fewer',hi:'Hello Tarek Gym,',me:'I am',want:'I would like this plan:',total:'Total',time:'Best time',tbd:'price to confirm',empty:'Choose a service from the list',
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
  $('lang').textContent = s.lang === 'ar' ? 'English' : 'العربية';
  $('lang').lang = s.lang === 'ar' ? 'en' : 'ar';
  $('chips').setAttribute('aria-label', s.lang === 'ar' ? 'وين الوجع؟' : 'Where does it hurt?');
  $('rows').innerHTML = ITEMS.map(i => { const [name, per] = i[s.lang]; return `<li>
    <span class="fig ${i.price ? '' : 'txt'}">${i.price ? '$' + i.price : t.ask}</span>
    <div><h3>${name}</h3><p>${per}</p></div>
    ${i.price ? `<div class="step" role="group" aria-label="${name}"><button type="button" data-id="${i.id}" data-d="-1" aria-label="${t.less}">−</button><b id="n-${i.id}" aria-live="polite"></b><button type="button" data-id="${i.id}" data-d="1" aria-label="${t.more}">+</button></div>`
      : `<button type="button" class="tick" id="n-${i.id}" data-id="${i.id}" data-d="0"></button>`}</li>`; }).join('');
  $('chips').innerHTML = AREAS[s.lang].map((a, i) => `<button type="button" data-area="${i}">${a}</button>`).join('');
  document.querySelectorAll('[data-wa]').forEach(a => a.href = wa(t.hi));
  update();
}
function update() {           // everything that depends on the choices
  const t = T[s.lang], on = ITEMS.filter(i => s.n[i.id]);
  const sum = on.reduce((a, i) => a + i.price * s.n[i.id], 0);
  for (const i of ITEMS) {
    const n = s.n[i.id] || 0, el = $('n-' + i.id);
    if (i.price) {
      el.textContent = n;
      el.previousElementSibling.disabled = n <= 0;
      el.nextElementSibling.disabled = n >= i.max;
    } else { el.textContent = n ? t.added : t.add; el.setAttribute('aria-pressed', !!n); }
  }
  $('sum').textContent = '$' + sum;
  $('lines').innerHTML = on.map(i => `<li><span>${i[s.lang][2]}${i.price ? ` × ${s.n[i.id]}` : ''}</span><span ${i.price ? 'dir="ltr"' : ''}>${i.price ? '$' + i.price * s.n[i.id] : t.tbd}</span></li>`).join('') || `<li>${t.empty}</li>`;
  $('name').value = s.name; $('when').value = s.when;
  const msg = [t.hi, s.name.trim() && `${t.me} ${s.name.trim()}.`];
  if (on.length) msg.push(t.want, ...on.map(i => `- ${i[s.lang][0]}${i.price ? ` × ${s.n[i.id]} = $${i.price * s.n[i.id]}` : ` (${t.tbd})`}`), `${t.total}: $${sum}`);
  if (s.when !== '0') msg.push(`${t.time}: ${$('when').selectedOptions[0].textContent}`);
  $('send').href = wa(msg.filter(Boolean).join('\n'));
  document.querySelectorAll('[data-area]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.area === s.area));
  const area = AREAS[s.lang][s.area];
  $('ask').textContent = t.book(area); $('ask').href = wa(t.pain(area));
}
const later = () => window.claude?.hot?.snapshot?.(() => s);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const {id, d, area, add} = b.dataset;
  if (id) {
    const it = ITEMS.find(i => i.id === id), n = s.n[id] || 0;
    s.n[id] = d === '0' ? +!n : Math.min(it.max, Math.max(0, n + +d)); update();
  } else if (area) { s.area = +area; update(); }
  else if (add) { s.n[add] = s.n[add] || 1; update(); $('prices').scrollIntoView(); }
  else if (b.id === 'lang') { s.lang = s.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('tarek-lang', s.lang); } catch {} build(); }
  later();
});
$('name').addEventListener('input', e => { s.name = e.target.value; update(); later(); });
$('when').addEventListener('change', e => { s.when = e.target.value; update(); later(); });
$('form').addEventListener('submit', e => { e.preventDefault(); $('send').click(); });
const start = d => { if (d && d.n) s = {...s, ...d}; build(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}

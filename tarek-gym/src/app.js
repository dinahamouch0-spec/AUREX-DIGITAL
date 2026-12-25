import { GYM, ITEMS, AREAS } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = (n) => '$' + n.toLocaleString('en-US');
const item = (id) => ITEMS.find((i) => i.id === id);
const MAX = 40;

const DAYS = [['mon', 'الاثنين', 'Mon'], ['tue', 'الثلاثاء', 'Tue'], ['wed', 'الأربعاء', 'Wed'], ['thu', 'الخميس', 'Thu'], ['fri', 'الجمعة', 'Fri'], ['sat', 'السبت', 'Sat'], ['sun', 'الأحد', 'Sun']];
const TIMES = [['am', 'الصبح', 'Morning'], ['pm', 'بعد الظهر', 'Afternoon'], ['eve', 'المسا', 'Evening']];
const SAY = {
  ar: {
    per: (u) => 'لكل ' + u, add: 'أضف للسلة', in: (n) => `بالسلة: ${n}`, less: 'أقل', more: 'أكثر', remove: 'شيل',
    added: (n) => `انضاف: ${n}`, removed: (n) => `انشال: ${n}`, planned: 'خطتك صارت بالسلة', emptied: 'السلة فضيت', copied: 'انسخ الطلب', nocopy: 'ما زبط النسخ. حدّد النص وانسخه.',
    noarea: 'ما اخترت مكان بعد. فيك تحجز وتحكي التفاصيل بالجلسة.', area: (a) => `رح نبعت مع الحجز: ${a}.`,
    name: 'اكتب اسمك لنعرف مين عم يحجز.', phone: 'اكتب رقم صحيح، مثلاً 03 123 456.',
    msg: { hi: 'مرحبا Tarek Gym، بدي احجز:', total: 'المجموع', days: 'الأيام', time: 'الوقت', area: 'مكان الوجع', name: 'الاسم', phone: 'الهاتف', note: 'ملاحظة' },
    ask: 'مرحبا Tarek Gym، عندي سؤال:', bar: (t) => `البار محمّل بـ${t}`, sep: '، ',
  },
  en: {
    per: (u) => 'per ' + u, add: 'Add to cart', in: (n) => `In cart: ${n}`, less: 'Less', more: 'More', remove: 'Remove',
    added: (n) => `Added: ${n}`, removed: (n) => `Removed: ${n}`, planned: 'Your plan is in the cart', emptied: 'Cart emptied', copied: 'Order copied', nocopy: 'Copying failed. Select the text and copy it.',
    noarea: 'No area picked yet. You can book and explain at the session.', area: (a) => `Going with your booking: ${a}.`,
    name: 'Add your name so we know who is booking.', phone: 'Enter a valid number, for example 03 123 456.',
    msg: { hi: 'Hello Tarek Gym, I would like to book:', total: 'Total', days: 'Days', time: 'Time', area: 'Pain area', name: 'Name', phone: 'Phone', note: 'Note' },
    ask: 'Hello Tarek Gym, I have a question:', bar: (t) => `Bar loaded with ${t}`, sep: ', ',
  },
};
SAY.ar.copied = 'انتسخ الطلب';

/* State, kept in this browser so a refresh does not lose the cart */
const KEY = 'tarek-gym-v1';
const fresh = () => ({ lang: 'ar', cart: {}, areas: [], days: [], time: '', plan: { gym: 1, hussein: 2, abbas: 0, physio: 1 } });
let st = fresh();
try {
  const old = JSON.parse(localStorage.getItem(KEY)) || {};
  st = { ...st, ...old, plan: { ...st.plan, ...old.plan } };
  st.cart = Object.fromEntries(Object.entries(st.cart).filter(([k, n]) => item(k) && n > 0).map(([k, n]) => [k, Math.min(MAX, n | 0)]));
} catch { /* private mode: the shop still works, it just forgets */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* same */ } };
const t = () => SAY[st.lang];
const sum = (c) => ITEMS.reduce((a, i) => a + i.price * (c[i.id] || 0), 0);

/* The bar: heaviest plates go on first, like a real one */
function drawBar(el, cart) {
  const plates = ITEMS.flatMap((i) => Array.from({ length: cart[i.id] || 0 }, () => i.id));
  const had = el.childElementCount - 3;
  el.innerHTML = '<i class="rod"></i><i class="stop"></i>' + plates.map((id, n) => `<i class="pl ${id}${n >= had ? ' in' : ''}"></i>`).join('') + '<i class="cap"></i>';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', t().bar(money(sum(cart))));
}

/* Shop */
function drawGrid() {
  $('#grid').innerHTML = ITEMS.map((i) => `<article class="card ${i.id}">
    <img src="${window.PLATES[i.id]}" alt="" width="900" height="960" loading="lazy">
    <div><h3>${i[st.lang]}</h3><p class="price"><bdi>${money(i.price)}</bdi> <span>${t().per(i.unit[st.lang])}</span></p>
    <div class="buy"><button class="btn" type="button" data-add="${i.id}">${t().add}</button><span class="in" data-in="${i.id}"></span></div></div></article>`).join('');
}
const stepper = (n, name, id) => `<button type="button" data-d="-1" aria-label="${t().less}: ${name}" ${n <= 0 ? 'disabled' : ''} id="${id}-l">−</button><output>${n}</output><button type="button" data-d="1" aria-label="${t().more}: ${name}" id="${id}-m">+</button>`;

/* Redrawing a stepper must not drop keyboard focus */
function keepFocus(fn) {
  const id = document.activeElement?.id;
  fn();
  if (id && document.activeElement?.id !== id) {
    const el = document.getElementById(id);
    (el?.disabled ? el.parentElement.querySelector('button:not(:disabled)') : el)?.focus({ preventScroll: true });
  }
}

function drawCart() {
  const n = Object.values(st.cart).reduce((a, b) => a + b, 0), any = n > 0;
  $('#count').textContent = n;
  $('#open-cart').classList.toggle('on', any);
  $$('[data-in]').forEach((e) => { const q = st.cart[e.dataset.in]; e.textContent = q ? t().in(q) : ''; });
  drawBar($('#cart-bar'), st.cart);
  keepFocus(() => {
    $('#lines').innerHTML = ITEMS.filter((i) => st.cart[i.id]).map((i) => `<li><img src="${window.PLATES[i.id]}" alt="">
      <div><b>${i[st.lang]}</b><button type="button" class="rm" data-rm="${i.id}">${t().remove}</button></div>
      <div class="step" data-line="${i.id}">${stepper(st.cart[i.id], i[st.lang], 'c-' + i.id)}</div><bdi>${money(i.price * st.cart[i.id])}</bdi></li>`).join('');
  });
  $('#empty').hidden = any;
  $('#order').hidden = !any;
  $('#lines').hidden = !any;
  const sessions = ITEMS.some((i) => i.coach && st.cart[i.id]);
  $('#f-days').hidden = $('#f-time').hidden = !sessions;
  $('#total').textContent = money(sum(st.cart));
  save();
}

/* Month planner */
const planCart = () => ({ gym: st.plan.gym, hussein: st.plan.hussein * 4, abbas: st.plan.abbas * 4, physio: st.plan.physio });
const PLAN_MAX = { hussein: 6, abbas: 6, physio: 12 };
function drawPlan() {
  $('#p-gym').checked = !!st.plan.gym;
  keepFocus(() => $$('[data-plan]').forEach((e) => {
    const id = e.dataset.plan;
    e.innerHTML = stepper(st.plan[id], item(id)[st.lang], 'p-' + id);
    e.lastElementChild.disabled = st.plan[id] >= PLAN_MAX[id];
  }));
  drawBar($('#plan-bar'), planCart());
  $('#plan-total').textContent = money(sum(planCart()));
  $('#plan-add').disabled = !sum(planCart());
  save();
}

function drawAreas() {
  $$('#areas button').forEach((b) => b.setAttribute('aria-pressed', st.areas.includes(b.dataset.area)));
  const names = AREAS.filter((a) => st.areas.includes(a.id)).map((a) => a[st.lang]).join(t().sep);
  $('#area-say').textContent = names ? t().area(names) : t().noarea;
  save();
}

function chips() {
  $('#areas').innerHTML = AREAS.map((a) => `<button type="button" data-area="${a.id}">${a[st.lang]}</button>`).join('');
  const k = st.lang === 'ar' ? 1 : 2;
  $('#days').innerHTML = DAYS.map((d) => `<label><input type="checkbox" id="d-${d[0]}" value="${d[0]}" ${st.days.includes(d[0]) ? 'checked' : ''}><span>${d[k]}</span></label>`).join('');
  $('#times').innerHTML = TIMES.map((d) => `<label><input type="radio" name="time" id="t-${d[0]}" value="${d[0]}" ${st.time === d[0] ? 'checked' : ''}><span>${d[k]}</span></label>`).join('');
}

/* Arabic is written in the page; English sits beside it in data-en */
function setLang(lang) {
  st.lang = lang;
  const en = lang === 'en', root = document.documentElement;
  $$('[data-en]').forEach((e) => { e._ar ??= e.textContent; e.textContent = en ? e.dataset.en : e._ar; });
  for (const a of ['aria-label', 'alt']) $$(`[data-en-${a}]`).forEach((e) => {
    e['_' + a] ??= e.getAttribute(a);
    e.setAttribute(a, en ? e.getAttribute('data-en-' + a) : e['_' + a]);
  });
  root.lang = lang; root.dir = en ? 'ltr' : 'rtl';
  const b = $('#lang'); b.textContent = en ? 'العربية' : 'English'; b.lang = en ? 'ar' : 'en';
  $$('.err').forEach((e) => { e.textContent = ''; });
  $$('.wa').forEach((e) => { e.href = `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(t().ask + ' ')}`; });
  drawGrid(); chips(); drawAreas(); drawPlan(); drawCart();
  if (!$('#sent').hidden) $('#msg').textContent = message();
}

/* Toast with undo */
let timer, back;
function toast(text, undo) {
  const el = $('#toast');
  $('span', el).textContent = text;
  back = undo; $('#undo').hidden = !undo;
  if (el.matches(':popover-open')) el.hidePopover();
  // Everything outside an open modal is inert, so Undo has to live inside it
  ($('#cart').open ? $('#cart') : document.body).append(el);
  el.showPopover();
  clearTimeout(timer); timer = setTimeout(() => el.hidePopover(), 5000);
}
function change(next, text) {
  const before = st.cart;
  st.cart = next; showForm(); drawCart();
  if (text) toast(text, () => { st.cart = before; drawCart(); });
}

function fly(from, id) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || $('#cart').open) return;
  const a = from.getBoundingClientRect(), b = $('#open-cart').getBoundingClientRect();
  const i = Object.assign(new Image(), { src: window.PLATES[id], className: 'fly', alt: '' });
  document.body.append(i);
  const x = a.left + a.width / 2 - 60, y = a.top - 60;
  i.animate([
    { transform: `translate(${x}px,${y}px) scale(1)` },
    { transform: `translate(${(x + b.left) / 2}px,${Math.min(y, b.top) - 20}px) rotate(200deg) scale(.8)`, offset: 0.55 },
    { transform: `translate(${b.left - 40}px,${b.top - 40}px) rotate(420deg) scale(.2)` },
  ], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
    i.remove();
    $('#open-cart').animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], 260);
  };
}

/* Order */
function message() {
  const m = t().msg, L = st.lang, k = L === 'ar' ? 1 : 2, c = st.cart;
  const sessions = ITEMS.some((i) => i.coach && c[i.id]);
  const rows = [m.hi, '', ...ITEMS.filter((i) => c[i.id]).map((i) => `• ${i[L]} × ${c[i.id]} = ${money(i.price * c[i.id])}`), `${m.total}: ${money(sum(c))}`, ''];
  if (sessions && st.days.length) rows.push(`${m.days}: ${DAYS.filter((d) => st.days.includes(d[0])).map((d) => d[k]).join(t().sep)}`);
  if (sessions && st.time) rows.push(`${m.time}: ${TIMES.find((d) => d[0] === st.time)[k]}`);
  if (c.physio && st.areas.length) rows.push(`${m.area}: ${AREAS.filter((a) => st.areas.includes(a.id)).map((a) => a[L]).join(t().sep)}`);
  rows.push(`${m.name}: ${$('#o-name').value.trim()}`, `${m.phone}: ${latin($('#o-phone').value.trim())}`);
  const note = $('#o-note').value.trim();
  if (note) rows.push(`${m.note}: ${note}`);
  return rows.join('\n');
}
const latin = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const RULES = {
  name: () => $('#o-name').value.trim().length > 1,
  phone: () => { const v = latin($('#o-phone').value), n = v.replace(/\D/g, '').length; return /^[\d\s()+-]+$/.test(v.trim()) && n >= 7 && n <= 15; },
};
function check(k) {
  const ok = RULES[k]();
  $('#e-' + k).textContent = ok ? '' : t()[k];
  $('#o-' + k).setAttribute('aria-invalid', !ok);
  return ok;
}
function showForm() { $('#sent').hidden = true; $('#cart').classList.remove('is-sent'); }
function openCart() { if (!$('#cart').open) $('#cart').showModal(); }

/* Events */
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-add]'))) {
    const id = b.dataset.add;
    if ((st.cart[id] || 0) >= MAX) return;
    fly(b, id);
    change({ ...st.cart, [id]: (st.cart[id] || 0) + 1 }, t().added(item(id)[st.lang]));
  } else if ((b = q('[data-rm]'))) {
    const next = { ...st.cart }; delete next[b.dataset.rm];
    change(next, t().removed(item(b.dataset.rm)[st.lang]));
    ($('#lines .rm') || $('#empty button')).focus();
  } else if ((b = q('[data-line] button'))) {
    const id = b.parentElement.dataset.line, n = Math.min(MAX, st.cart[id] + +b.dataset.d), next = { ...st.cart, [id]: n };
    if (n <= 0) { delete next[id]; change(next, t().removed(item(id)[st.lang])); ($('#lines .rm') || $('#empty button')).focus(); } else change(next);
  } else if ((b = q('[data-plan] button'))) {
    st.plan[b.parentElement.dataset.plan] += +b.dataset.d; drawPlan();
  } else if ((b = q('[data-area]'))) {
    const id = b.dataset.area;
    st.areas = st.areas.includes(id) ? st.areas.filter((x) => x !== id) : [...st.areas, id]; drawAreas();
  } else if (q('#nav a')) $('#nav').matches(':popover-open') && $('#nav').hidePopover();
});
$('#p-gym').addEventListener('change', (e) => { st.plan.gym = e.target.checked ? 1 : 0; drawPlan(); });
$('#plan-add').addEventListener('click', () => {
  change(Object.fromEntries(Object.entries(planCart()).filter(([, n]) => n)), t().planned);
  openCart(); toast(t().planned, back);
});
$('#lang').addEventListener('click', () => setLang(st.lang === 'ar' ? 'en' : 'ar'));
$('#open-cart').addEventListener('click', openCart);
$('#close-cart').addEventListener('click', () => $('#cart').close());
$('#cart').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#undo').addEventListener('click', () => { back?.(); $('#toast').hidePopover(); });
$('#days').addEventListener('change', () => { st.days = $$('#days input:checked').map((i) => i.value); save(); });
$('#times').addEventListener('change', (e) => { st.time = e.target.value; save(); });
for (const k of ['name', 'phone']) $('#o-' + k).addEventListener('input', () => { if ($('#e-' + k).textContent) check(k); });
$('#order').addEventListener('submit', (e) => { e.preventDefault(); $('#send').click(); });
$('#send').addEventListener('click', (e) => {
  const bad = ['name', 'phone'].filter((k) => !check(k));
  if (bad.length) { e.preventDefault(); $('#o-' + bad[0]).focus(); return; }
  const text = message();
  e.currentTarget.href = `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(text)}`;
  $('#msg').textContent = text;
  // After the browser has followed the link
  setTimeout(() => { $('#cart').classList.add('is-sent'); $('#sent').hidden = false; $('#sent').focus(); $('#cart .sheet').scrollTop = 0; });
});
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#msg').textContent); toast(t().copied); } catch { toast(t().nocopy); }
});
$('#edit').addEventListener('click', () => { showForm(); $('#o-name').focus(); });
$('#done').addEventListener('click', () => { $('#cart').close(); change({}, t().emptied); });

$('#year').textContent = new Date().getFullYear();
setLang(st.lang);

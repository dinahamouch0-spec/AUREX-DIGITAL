import { GYM, SERVICES, PRODUCTS, CATS, AREAS, SLOTS, SAMPLE_SHOP } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IMG = window.IMG, usd = (n) => '$' + n.toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ALL = [...SERVICES, ...PRODUCTS], find = (id) => ALL.find((x) => x.id === id);
const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`;

/* State lives in this browser, so a refresh never loses the cart */
const KEY = 'tarek-gym-v2';
let st = { lang: 'ar', cart: [], areas: [], orders: [], day: '', slot: 2, coach: 'hussein', name: '', phone: '' };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* private mode: works, just forgets */ }
st.cart = st.cart.filter((l) => find(l.id) && l.n > 0);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* same */ } };
const L = (ar, en) => (st.lang === 'ar' ? ar : en);
const T = (o) => o[st.lang];
const pair = (p) => p[st.lang === 'ar' ? 0 : 1];

/* Dates: the next seven days, in local time */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const week = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i + 1); return d; });
const fmt = (s, o) => { const [y, m, d] = s.split('-'); return new Intl.DateTimeFormat(L('ar-LB-u-nu-latn', 'en-GB'), o).format(new Date(y, m - 1, d, 12)); };
const longDay = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });

/* Cart */
const price = (l) => find(l.id).optPrice?.[l.opt] ?? find(l.id).price;
const total = (c) => c.reduce((a, l) => a + price(l) * l.n, 0);
const count = () => st.cart.reduce((a, l) => a + l.n, 0);
const title = (x) => T(x) + (x.coach ? L(' مع ', ' with ') + T(x.coach) : '');
const ltr = (x) => `\u2066${x}\u2069`; // keeps '10 kg' and '$90' in order inside Arabic
const detail = (l) => [l.opt && ltr(l.opt), l.day && longDay(l.day), l.day && pair(SLOTS[l.slot])].filter(Boolean).join(L('، ', ', '));
const same = (a, b) => a.id === b.id && a.opt === b.opt && a.day === b.day && a.slot === b.slot;
function add(line, open = true) {
  const hit = st.cart.find((l) => same(l, line));
  if (hit && line.day) { toast(L('هالموعد موجود بالسلة', 'That session is already in your cart')); return; }
  if (hit) hit.n = Math.min(20, hit.n + line.n); else st.cart.push(line);
  drawCart();
  if (open) openCart(); else toast(L('انضاف للسلة', 'Added to cart'));
}
const lineHTML = (l, i) => { const x = find(l.id); return `<div class="line"><img src="${IMG[x.img]}" alt=""><div><b>${title(x)}</b><small>${detail(l) || (x.per ? T(x.per) : '')}</small>
  <div class="ctl">${l.day ? '' : `<span class="step"><button type="button" data-n="-1" data-i="${i}" id="l${i}" aria-label="${L('أقل', 'Less')}">−</button><output>${l.n}</output><button type="button" data-n="1" data-i="${i}" id="m${i}" aria-label="${L('أكثر', 'More')}">+</button></span>`}<button type="button" class="rm" data-rm="${i}">${L('شيل', 'Remove')}</button></div></div><strong>${usd(price(l) * l.n)}</strong></div>`; };
function drawCart() {
  const focus = document.activeElement?.id, n = count();
  $('#count').textContent = n; $('#count').hidden = !n;
  $('#lines').innerHTML = n ? st.cart.map(lineHTML).join('') : `<p class="empty">${L('سلتك فاضية. احجز جلسة، اشترك، أو شوف المتجر.', 'Your cart is empty. Book a session, join, or browse the shop.')}</p>`;
  $('#cfoot').innerHTML = n ? `<div class="sum"><span>${L('المجموع', 'Total')}</span><b>${usd(total(st.cart))}</b></div><a class="btn full" href="#/checkout">${L('كمّل الطلب', 'Checkout')}</a>` : `<a class="btn full" href="#/shop">${L('للمتجر', 'Go to the shop')}</a>`;
  if (/^[lm]\d+$/.test(focus)) document.getElementById(focus)?.focus();
  save();
  if (route() === 'checkout') drawSummary();
}
function openCart() { if (!$('#cart').open) $('#cart').showModal(); }
let timer;
function toast(text) {
  const t = $('#toast');
  if (t.matches(':popover-open')) t.hidePopover();
  ($('#cart').open ? $('#cart') : document.body).append(t);
  t.textContent = text; t.showPopover();
  clearTimeout(timer); timer = setTimeout(() => t.matches(':popover-open') && t.hidePopover(), 2800);
}

/* Home sections */
const card = (p) => `<a class="good" href="#/p/${p.id}"><span class="pic"><img src="${IMG[p.img]}" alt="" loading="lazy" width="720" height="800"></span><span class="meta"><b>${T(p)}</b><span>${p.optPrice ? L('من ', 'from ') : ''}<strong><bdi>${usd(p.price)}</bdi></strong></span></span></a>`;
function drawHome() {
  const words = [L('نعيش لنرفع', 'We live to lift'), L('التزام', 'Discipline'), L('قوة', 'Strength'), L('بلا أعذار', 'No excuses'), L('تدريب شخصي', 'Personal training'), L('علاج فيزيائي', 'Physiotherapy')];
  $('#tape').innerHTML = [0, 1, 2, 3].map(() => `<span>${words.map((w) => `<b>${w}</b><svg><use href="#fig"/></svg>`).join('')}</span>`).join('');
  $('#programs').innerHTML = SERVICES.map((s) => `<button type="button" class="prog" ${s.kind === 'member' ? 'data-join' : `data-pick="${s.id}"`}><img src="${IMG[s.img]}" alt="" loading="lazy"><span class="arrow">${ic('go')}</span><span class="cap"><b>${T(s)}</b>${s.coach ? `<i>${L('مع ', 'with ')}${T(s.coach)}</i>` : ''}<span>${T(s.text)}</span><strong>${usd(s.price)} <small>${T(s.per)}</small></strong></span></button>`).join('');
  $('#featured').innerHTML = PRODUCTS.slice(0, 4).map(card).join('');
  drawBook(); drawAreas(); drawPlans();
}
function drawBook() {
  const days = week().map(iso);
  if (!days.includes(st.day)) st.day = days[0];
  $('#days').innerHTML = days.map((d) => `<button type="button" id="d-${d}" data-day="${d}" aria-pressed="${d === st.day}"><b>${fmt(d, { weekday: 'long' })}</b><small>${fmt(d, { day: 'numeric', month: 'short' })}</small></button>`).join('');
  $('#slots').innerHTML = SLOTS.map((s, i) => `<button type="button" id="s-${i}" data-slot="${i}" aria-pressed="${i === st.slot}">${pair(s)}</button>`).join('');
  $('#classes').innerHTML = SERVICES.filter((s) => s.kind === 'session').map((s) => {
    const on = st.cart.some((l) => same(l, { id: s.id, day: st.day, slot: st.slot }));
    return `<article class="class" id="c-${s.id}"><div class="when"><b>${pair(SLOTS[st.slot])}</b><span>${usd(s.price)}</span></div><h3>${T(s)}</h3><p>${T(s.text)}</p><div class="who"><img src="${IMG[s.face]}" alt=""><span><small>${L('مع', 'with')}</small>${T(s.coach)}</span></div><button type="button" class="btn ${on ? 'dark' : ''}" data-book="${s.id}">${on ? L('بالسلة', 'In your cart') : L('احجز مكانك', 'Secure spot')}</button></article>`;
  }).join('');
  save();
}
function drawAreas() { $('#areas').innerHTML = AREAS.map((a, i) => `<button type="button" id="a-${i}" data-area="${i}" aria-pressed="${st.areas.includes(i)}">${pair(a)}</button>`).join(''); save(); }
function drawPlans() {
  $$('#seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.coach === st.coach));
  const g = find('gym'), c = find(st.coach), p = find('physio');
  const plan = (cls, s, tag, list, btn) => `<article class="planc ${cls}">${tag ? `<span class="tag">${tag}</span>` : ''}<h3>${T(s)}</h3><p class="amount"><b>${usd(s.price)}</b> <span>${T(s.per)}</span></p><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>${btn}</article>`;
  const pick = (id, k) => `<button type="button" class="btn ${k}" data-pick="${id}">${L('اختار موعد', 'Choose a time')}</button>`;
  $('#plans').innerHTML = plan('', c, '', [L('مع ', 'With ') + T(c.coach), L('واحد لواحد', 'One on one'), L('بتختار اليوم والفترة', 'You choose the day and time')], pick(c.id, 'dark'))
    + plan('main', g, L('الأساس', 'Start here'), [L('دخول النادي شهر كامل', 'A full month of gym access'), L('بتتمرّن على راحتك', 'Train at your own pace'), L('فيك تضيف جلسات مدرّب', 'Add coached sessions any time'), L('الدفع بالنادي', 'Pay at the gym')], `<button type="button" class="btn" data-join>${L('اشترك', 'Join')}</button>`)
    + plan('gold', p, '', [L('مع ', 'With ') + T(p.coach), L('للإصابات والأوجاع', 'For injuries and pain'), L('متابعة للرجعة للتمرين', 'Guidance back into training')], pick('physio', ''));
}

/* Pages: #/shop, #/p/<id>, #/checkout, #/orders, #/done/<no>. Anything else is the home page. */
const route = () => (location.hash.match(/^#\/(\w+)/) || [])[1] || '';
let filter = { cat: '', q: '', sort: '' };
const sample = () => (SAMPLE_SHOP ? `<p class="note">${L('منتجات وأسعار تجريبية لعرض المتجر.', 'Sample products and prices, for preview.')}</p>` : '');
function grid() {
  const q = filter.q.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => (!filter.cat || p.cat === filter.cat) && (!q || (p.ar + ' ' + p.en).toLowerCase().includes(q)));
  if (filter.sort) list.sort((a, b) => (a.price - b.price) * (filter.sort === 'up' ? 1 : -1));
  $('#grid').innerHTML = list.map(card).join('') || `<p class="empty">${L('ما لقينا شي بهالاسم. جرّب كلمة تانية.', 'Nothing matches. Try another word.')}</p>`;
  $$('#cats button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === filter.cat));
}
const PAGES = {
  shop() {
    $('#view').innerHTML = `<div class="head"><h1><span class="script">${L('تجهّز من', 'Gear up at')}</span><span>${L('متجر النادي', 'The gym shop')}</span></h1>${sample()}</div>
      <div class="tools"><div class="chips" id="cats"><button type="button" data-cat="">${L('الكل', 'All')}</button>${Object.entries(CATS).map(([k, c]) => `<button type="button" data-cat="${k}">${T(c)}</button>`).join('')}</div>
      <input id="q" type="search" value="${esc(filter.q)}" placeholder="${L('دوّر على منتج', 'Search products')}" aria-label="${L('بحث', 'Search')}"><select id="sort" aria-label="${L('ترتيب', 'Sort')}"><option value="">${L('الترتيب: المختارات', 'Sort: featured')}</option><option value="up">${L('الأرخص أولاً', 'Price, low to high')}</option><option value="down">${L('الأغلى أولاً', 'Price, high to low')}</option></select></div><div class="goods" id="grid"></div>`;
    $('#sort').value = filter.sort; grid();
    $('#q').oninput = (e) => { filter.q = e.target.value; grid(); };
    $('#sort').onchange = (e) => { filter.sort = e.target.value; grid(); };
    $('#cats').onclick = (e) => { const b = e.target.closest('button'); if (b) { filter.cat = b.dataset.cat; grid(); } };
  },
  p(id) {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) { location.replace('#/shop'); return; }
    let opt = p.opts?.[0], n = 1;
    $('#view').innerHTML = `<p class="crumb"><a href="#/shop">${L('المتجر', 'Shop')}</a> / ${T(CATS[p.cat])}</p><div class="pdp"><div class="frame"><img src="${IMG[p.img]}" alt="${T(p)}" width="720" height="800"></div><div><h1>${T(p)}</h1><p class="amount"><b id="pp"></b></p><p>${T(p.text)}</p>
      ${p.opts ? `<div class="chips" id="opts" role="group" aria-label="${L('الخيار', 'Option')}">${p.opts.map((o) => `<button type="button" data-o="${o}" dir="ltr">${o}</button>`).join('')}</div>` : ''}
      <div class="buy"><span class="step"><button type="button" data-q="-1" aria-label="${L('أقل', 'Less')}">−</button><output id="qn">1</output><button type="button" data-q="1" aria-label="${L('أكثر', 'More')}">+</button></span><button type="button" class="btn" id="buy">${L('أضف للسلة', 'Add to cart')}</button></div>
      <ul class="facts"><li>${L('الاستلام من النادي', 'Collect at the gym')}</li><li>${L('الدفع عند الاستلام', 'Pay when you collect')}</li></ul>${sample()}</div></div>
      <div class="head"><h2>${L('كمان ممكن يلزمك', 'You may also need')}</h2></div><div class="goods">${PRODUCTS.filter((x) => x !== p).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 4).map(card).join('')}</div>`;
    const paint = () => { $('#pp').textContent = usd(price({ id, opt })); $('#qn').textContent = n; $$('#opts button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.o === opt)); };
    $('.pdp').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) opt = b.dataset.o; if (b.dataset.q) n = Math.min(20, Math.max(1, n + +b.dataset.q)); if (b.id === 'buy') add({ id, opt, n }); paint(); };
    paint();
  },
  checkout() {
    $('#view').innerHTML = `<div class="head"><h1><span class="script">${L('آخر خطوة', 'One last step')}</span><span>${L('إتمام الطلب', 'Checkout')}</span></h1></div><div class="check"><form id="order" novalidate>
      <fieldset><legend>${L('معلوماتك', 'Your details')}</legend>
      <label for="o-name">${L('الاسم الكامل', 'Full name')}</label><input id="o-name" autocomplete="name" value="${esc(st.name)}" aria-describedby="e-name"><small class="err" id="e-name"></small>
      <label for="o-phone">${L('رقم الهاتف', 'Phone number')}</label><input id="o-phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" value="${esc(st.phone)}" placeholder="03 123 456" aria-describedby="e-phone"><small class="err" id="e-phone"></small>
      <label for="o-note">${L('ملاحظة (اختياري)', 'Note (optional)')}</label><textarea id="o-note" rows="3"></textarea></fieldset>
      <fieldset><legend>${L('الاستلام والدفع', 'Collection and payment')}</legend><p class="choice"><b>${L('بالنادي', 'At the gym')}</b><span>${L('بتستلم وبتدفع على طريق بريقع العام. ما في دفع أونلاين.', 'Collect and pay on the Braiqaa main road. Nothing is charged online.')}</span></p></fieldset>
      <a class="btn full" id="send" href="#" target="_blank" rel="noopener">${L('أكّد الطلب على واتساب', 'Confirm on WhatsApp')}</a></form><aside id="osum"></aside></div>`;
    for (const k of ['name', 'phone']) $('#o-' + k).oninput = (e) => { st[k] = e.target.value; save(); if ($('#e-' + k).textContent) valid(k); };
    $('#order').onsubmit = (e) => { e.preventDefault(); $('#send').click(); };
    $('#send').onclick = place;
    drawSummary();
  },
  orders() {
    $('#view').innerHTML = `<div class="head"><h1>${L('طلباتي', 'My orders')}</h1><p>${L('الطلبات اللي عملتها من هالجهاز.', 'Orders you placed from this device.')}</p></div>${st.orders.length ? st.orders.map((o) => `<article class="order"><div><b dir="ltr">${o.no}</b><small>${longDay(o.date)}</small></div><ul>${o.lines.map((l) => `<li>${title(find(l.id))}${detail(l) ? `, ${detail(l)}` : ''} × ${l.n}</li>`).join('')}</ul><strong>${usd(o.total)}</strong><a class="btn dark" href="#/done/${o.no}">${L('التفاصيل', 'Details')}</a></article>`).join('') : `<p class="empty">${L('ما في طلبات بعد.', 'No orders yet.')}</p><a class="btn" href="#/shop">${L('للمتجر', 'Go to the shop')}</a>`}`;
  },
  done(no) {
    const o = st.orders.find((x) => x.no === no);
    if (!o) { location.replace('#/orders'); return; }
    $('#view').innerHTML = `<div class="done"><h1><span class="script">${L('بقي تكبس إرسال', 'Just press send')}</span><span>${L('طلبك جاهز', 'Your order is ready')}</span></h1><p>${L('الطلب بيوصل للنادي لما تبعت الرسالة على واتساب. إذا ما فتح، افتحه من هون أو انسخ الرسالة.', 'The gym receives your order once you send the WhatsApp message. If it did not open, open it here or copy the text.')}</p><pre id="msg">${esc(o.text)}</pre><div class="row"><a class="btn" target="_blank" rel="noopener" href="${wa(o.text)}">${L('افتح واتساب', 'Open WhatsApp')}</a><button type="button" class="btn dark" id="copy">${L('انسخ الرسالة', 'Copy message')}</button><a class="btn dark" href="#/">${L('الرئيسية', 'Home')}</a></div></div>`;
    $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(o.text); toast(L('انتسخت الرسالة', 'Message copied')); } catch { toast(L('ما زبط النسخ. حدّد النص وانسخه.', 'Copying failed. Select the text instead.')); } };
  },
};
function drawSummary() {
  if (!$('#osum')) return;
  $('#osum').innerHTML = `<h2>${L('طلبك', 'Your order')}</h2>${st.cart.map((l) => `<div class="mini"><img src="${IMG[find(l.id).img]}" alt=""><span><b>${title(find(l.id))}</b><small>${detail(l)}${l.n > 1 ? ` × ${l.n}` : ''}</small></span><strong>${usd(price(l) * l.n)}</strong></div>`).join('') || `<p class="empty">${L('السلة فاضية.', 'The cart is empty.')}</p>`}<div class="sum"><span>${L('المجموع', 'Total')}</span><b>${usd(total(st.cart))}</b></div><button type="button" class="more" data-open>${L('عدّل السلة', 'Edit cart')}</button>`;
  $('#send').toggleAttribute('hidden', !st.cart.length);
}
const latin = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function valid(k) {
  const v = latin($('#o-' + k).value.trim()), n = v.replace(/\D/g, '').length;
  const ok = k === 'name' ? v.length > 1 : /^[\d\s()+-]+$/.test(v) && n >= 7 && n <= 15;
  $('#e-' + k).textContent = ok ? '' : k === 'name' ? L('اكتب اسمك لنعرف لمين الطلب.', 'Add your name so we know whose order it is.') : L('اكتب رقم صحيح، مثلاً 03 123 456.', 'Enter a valid number, for example 03 123 456.');
  $('#o-' + k).setAttribute('aria-invalid', !ok);
  return ok;
}
const wa = (text) => `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(text)}`;
function place(e) {
  const bad = ['name', 'phone'].filter((k) => !valid(k));
  if (bad.length || !st.cart.length) { e.preventDefault(); if (bad[0]) $('#o-' + bad[0]).focus(); return; }
  const date = iso(new Date()), no = `TG-${date.slice(2).replaceAll('-', '')}-${1000 + Math.floor(Math.random() * 9000)}`, note = $('#o-note').value.trim();
  const rows = [L('مرحبا Tarek Gym، بدي أكّد هالطلب:', 'Hello Tarek Gym, I would like to confirm this order:'), no, '',
    ...st.cart.map((l) => `• ${title(find(l.id))}${detail(l) ? ` (${detail(l)})` : ''} × ${l.n} = ${ltr(usd(price(l) * l.n))}`), `${L('المجموع', 'Total')}: ${ltr(usd(total(st.cart)))}`, ''];
  if (st.areas.length && st.cart.some((l) => l.id === 'physio')) rows.push(`${L('مكان الوجع', 'Pain area')}: ${st.areas.map((i) => pair(AREAS[i])).join(L('، ', ', '))}`);
  rows.push(`${L('الاسم', 'Name')}: ${st.name.trim()}`, `${L('الهاتف', 'Phone')}: ${latin(st.phone.trim())}`);
  if (note) rows.push(`${L('ملاحظة', 'Note')}: ${note}`);
  const text = rows.join('\n');
  e.currentTarget.href = wa(text);
  st.orders.unshift({ no, date, lines: st.cart, total: total(st.cart), text });
  st.cart = [];
  save();
  setTimeout(() => { drawCart(); drawBook(); location.hash = '#/done/' + no; }); // after the link has opened
}

let last = null;
function go() {
  const [, name, arg] = location.hash.match(/^#\/(\w+)\/?([\w-]*)/) || [];
  const page = Object.hasOwn(PAGES, name || '') ? name : '';
  $('#home').hidden = !!page; $('#view').hidden = !page;
  if ($('#cart').open) $('#cart').close();
  if ($('#toast').matches(':popover-open')) $('#toast').hidePopover();
  if ($('#nav').matches(':popover-open')) $('#nav').hidePopover();
  if (page) { PAGES[page](arg); if (last !== location.hash) { scrollTo({ top: 0, behavior: 'instant' }); $('#view').focus({ preventScroll: true }); } } else if (/^#\w/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView(); else if (last !== null && last !== location.hash) scrollTo({ top: 0, behavior: 'instant' });
  $$('#nav a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === (location.hash || '#/')));
  last = location.hash;
}
function jump(id) { if (location.hash !== '#' + id) location.hash = '#' + id; else document.getElementById(id).scrollIntoView(); }

/* Arabic is written in the page; English sits beside it in data-en */
function setLang(lang) {
  st.lang = lang;
  const en = lang === 'en';
  document.documentElement.lang = lang; document.documentElement.dir = en ? 'ltr' : 'rtl';
  $$('[data-en]').forEach((e) => { e._ar ??= e.textContent; e.textContent = en ? e.dataset.en : e._ar; });
  for (const a of ['aria-label', 'alt', 'placeholder']) $$(`[data-en-${a}]`).forEach((e) => { e['_' + a] ??= e.getAttribute(a); e.setAttribute(a, en ? e.getAttribute('data-en-' + a) : e['_' + a]); });
  $('#lang').textContent = en ? 'عربي' : 'EN'; $('#lang').lang = en ? 'ar' : 'en';
  drawHome(); drawCart(); go();
}

const redraw = (fn) => { const id = document.activeElement?.id; fn(); if (id) document.getElementById(id)?.focus({ preventScroll: true }); };
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s); let b;
  if (q('[data-join]')) { if (!st.cart.some((l) => l.id === 'gym')) add({ id: 'gym', n: 1 }); else openCart(); }
  else if ((b = q('[data-pick]'))) {
    jump('book');
    const c = $('#c-' + b.dataset.pick); $$('.class.hot').forEach((x) => x.classList.remove('hot')); c.classList.add('hot');
    if (matchMedia('(max-width:760px)').matches) $('#classes').prepend(c);
  } else if ((b = q('[data-book]'))) {
    const l = { id: b.dataset.book, day: st.day, slot: st.slot, n: 1 };
    if (st.cart.some((x) => same(x, l))) openCart(); else { add(l, false); drawBook(); }
  } else if ((b = q('[data-day]'))) { st.day = b.dataset.day; redraw(drawBook); }
  else if ((b = q('[data-slot]'))) { st.slot = +b.dataset.slot; redraw(drawBook); }
  else if ((b = q('[data-area]'))) { const i = +b.dataset.area; st.areas = st.areas.includes(i) ? st.areas.filter((x) => x !== i) : [...st.areas, i]; redraw(drawAreas); }
  else if ((b = q('[data-coach]'))) { st.coach = b.dataset.coach; drawPlans(); save(); }
  else if ((b = q('[data-n]'))) { const l = st.cart[b.dataset.i]; l.n = Math.min(20, l.n + +b.dataset.n); if (l.n < 1) st.cart.splice(b.dataset.i, 1); drawCart(); }
  else if ((b = q('[data-rm]'))) { st.cart.splice(b.dataset.rm, 1); drawCart(); drawBook(); $('#close-cart').focus(); }
  else if (q('[data-open]')) openCart();
  else if ((b = q('a[href^="#"]')) && b.getAttribute('href') === location.hash) { e.preventDefault(); go(); if (location.hash === '#/') scrollTo({ top: 0 }); }
});
$('#open-cart').onclick = openCart;
$('#close-cart').onclick = () => $('#cart').close();
$('#cart').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
$('#lang').onclick = () => setLang(L('en', 'ar'));
$('#lead').onsubmit = (e) => {
  e.preventDefault();
  const a = Object.assign(document.createElement('a'), { target: '_blank', rel: 'noopener', href: wa(L(`مرحبا Tarek Gym، أنا ${$('#lead-name').value.trim()} وبدي اسأل عن النادي.`, `Hello Tarek Gym, I am ${$('#lead-name').value.trim()} and I have a question.`)) });
  document.body.append(a); a.click(); a.remove();
};
/* The light in the hero follows the pointer */
$('#hero').onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(), s = e.currentTarget.style; e.currentTarget.classList.add('led'); s.setProperty('--x', e.clientX - r.left + 'px'); s.setProperty('--y', e.clientY - r.top + 'px'); };
$('#hero').onpointerleave = (e) => e.currentTarget.classList.remove('led');
$('#year').textContent = new Date().getFullYear();
addEventListener('hashchange', go);
setLang(st.lang);

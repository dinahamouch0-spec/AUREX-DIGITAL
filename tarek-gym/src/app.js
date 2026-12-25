import { GYM, SERVICES, AREAS, SLOTS } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IMG = window.IMG, usd = (n) => '$' + n.toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const find = (id) => SERVICES.find((x) => x.id === id);
const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`;

/* State lives in this browser, so a refresh never loses the cart */
const KEY = 'tarek-gym-v3';
let st = { cart: [], areas: [], orders: [], day: '', slot: 2, coach: 'hussein', name: '', phone: '' };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* private mode: works, just forgets */ }
st.cart = st.cart.filter((l) => find(l.id) && l.n > 0);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* same */ } };

/* Dates: the next seven days, in local time */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const week = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i + 1); return d; });
const fmt = (s, o) => { const [y, m, d] = s.split('-'); return new Intl.DateTimeFormat('en-GB', o).format(new Date(y, m - 1, d, 12)); };
const longDay = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });

/* Cart */
const price = (l) => find(l.id).price;
const total = (c) => c.reduce((a, l) => a + price(l) * l.n, 0);
const count = () => st.cart.reduce((a, l) => a + l.n, 0);
const title = (x) => x.name + (x.coach ? ' with ' + x.coach : '');
const detail = (l) => [l.day && longDay(l.day), l.day && SLOTS[l.slot]].filter(Boolean).join(', ');
const same = (a, b) => a.id === b.id && a.day === b.day && a.slot === b.slot;
function add(line, open = true) {
  const hit = st.cart.find((l) => same(l, line));
  if (hit && line.day) { toast('That session is already in your cart'); return; }
  if (hit) hit.n = Math.min(20, hit.n + line.n); else st.cart.push(line);
  drawCart();
  if (open) openCart(); else toast('Added to cart');
}
const lineHTML = (l, i) => { const x = find(l.id); return `<div class="line"><img src="${IMG[x.img]}" alt=""><div><b>${title(x)}</b><small>${detail(l) || x.per}</small>
  <div class="ctl">${l.day ? '' : `<span class="step"><button type="button" data-n="-1" data-i="${i}" id="l${i}" aria-label="Less">−</button><output>${l.n}</output><button type="button" data-n="1" data-i="${i}" id="m${i}" aria-label="More">+</button></span>`}<button type="button" class="rm" data-rm="${i}">Remove</button></div></div><strong>${usd(price(l) * l.n)}</strong></div>`; };
function drawCart() {
  const focus = document.activeElement?.id, n = count();
  $('#count').textContent = n; $('#count').hidden = !n;
  $('#lines').innerHTML = n ? st.cart.map(lineHTML).join('') : `<p class="empty">Your cart is empty. Join the gym or book a session to get started.</p>`;
  $('#cfoot').innerHTML = n ? `<div class="sum"><span>Total</span><b>${usd(total(st.cart))}</b></div><a class="btn full" href="#/checkout">Checkout</a>` : `<a class="btn full" href="#book">Book a session</a>`;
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
function drawHome() {
  const words = ['We live to lift', 'Discipline', 'Strength', 'No excuses', 'Personal training', 'Physiotherapy'];
  $('#tape').innerHTML = [0, 1, 2, 3].map(() => `<span>${words.map((w) => `<b>${w}</b><svg><use href="#fig"/></svg>`).join('')}</span>`).join('');
  $('#programs').innerHTML = SERVICES.map((s) => `<button type="button" class="prog" ${s.kind === 'member' ? 'data-join' : `data-pick="${s.id}"`}><img src="${IMG[s.img]}" alt="" loading="lazy"><span class="arrow">${ic('go')}</span><span class="cap"><b>${s.name}</b>${s.coach ? `<i>with ${s.coach}</i>` : ''}<span>${s.text}</span><strong>${usd(s.price)} <small>${s.per}</small></strong></span></button>`).join('');
  drawBook(); drawAreas(); drawPlans();
}
function drawBook() {
  const days = week().map(iso);
  if (!days.includes(st.day)) st.day = days[0];
  $('#days').innerHTML = days.map((d) => `<button type="button" id="d-${d}" data-day="${d}" aria-pressed="${d === st.day}"><b>${fmt(d, { weekday: 'long' })}</b><small>${fmt(d, { day: 'numeric', month: 'short' })}</small></button>`).join('');
  $('#slots').innerHTML = SLOTS.map((s, i) => `<button type="button" id="s-${i}" data-slot="${i}" aria-pressed="${i === st.slot}">${s}</button>`).join('');
  $('#classes').innerHTML = SERVICES.filter((s) => s.kind === 'session').map((s) => {
    const on = st.cart.some((l) => same(l, { id: s.id, day: st.day, slot: st.slot }));
    return `<article class="class" id="c-${s.id}"><div class="when"><b>${SLOTS[st.slot]}</b><span>${usd(s.price)}</span></div><h3>${s.name}</h3><p>${s.text}</p><div class="who"><img src="${IMG[s.face]}" alt=""><span><small>with</small>${s.coach}</span></div><button type="button" class="btn ${on ? 'dark' : ''}" data-book="${s.id}">${on ? 'In your cart' : 'Secure spot'}</button></article>`;
  }).join('');
  save();
}
function drawAreas() { $('#areas').innerHTML = AREAS.map((a, i) => `<button type="button" id="a-${i}" data-area="${i}" aria-pressed="${st.areas.includes(i)}">${a}</button>`).join(''); save(); }
function drawPlans() {
  $$('#seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.coach === st.coach));
  const g = find('gym'), c = find(st.coach), p = find('physio');
  const plan = (cls, s, tag, list, btn) => `<article class="planc ${cls}">${tag ? `<span class="tag">${tag}</span>` : ''}<h3>${s.name}</h3><p class="amount"><b>${usd(s.price)}</b> <span>${s.per}</span></p><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>${btn}</article>`;
  const pick = (id, k) => `<button type="button" class="btn ${k}" data-pick="${id}">Choose a time</button>`;
  $('#plans').innerHTML = plan('', c, '', ['With ' + c.coach, 'One on one', 'You choose the day and time'], pick(c.id, 'dark'))
    + plan('main', g, 'Start here', ['A full month of gym access', 'Train at your own pace', 'Add coached sessions any time', 'Pay at the gym'], `<button type="button" class="btn" data-join>Join</button>`)
    + plan('gold', p, '', ['With ' + p.coach, 'For injuries and pain', 'Guidance back into training'], pick('physio', ''));
}

/* Pages: #/checkout, #/orders, #/done/<no>. Anything else is the home page. */
const route = () => (location.hash.match(/^#\/(\w+)/) || [])[1] || '';
const PAGES = {
  checkout() {
    $('#view').innerHTML = `<div class="head"><h1><span class="script">One last step</span><span>Checkout</span></h1></div><div class="check"><form id="order" novalidate>
      <fieldset><legend>Your details</legend>
      <label for="o-name">Full name</label><input id="o-name" autocomplete="name" value="${esc(st.name)}" aria-describedby="e-name"><small class="err" id="e-name"></small>
      <label for="o-phone">Phone number</label><input id="o-phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" value="${esc(st.phone)}" placeholder="03 123 456" aria-describedby="e-phone"><small class="err" id="e-phone"></small>
      <label for="o-note">Note (optional)</label><textarea id="o-note" rows="3"></textarea></fieldset>
      <fieldset><legend>Payment</legend><p class="choice"><b>At the gym</b><span>Pay when you come in, on the Braiqaa main road. Nothing is charged online.</span></p></fieldset>
      <a class="btn full" id="send" href="#" target="_blank" rel="noopener">Confirm on WhatsApp</a></form><aside id="osum"></aside></div>`;
    for (const k of ['name', 'phone']) $('#o-' + k).oninput = (e) => { st[k] = e.target.value; save(); if ($('#e-' + k).textContent) valid(k); };
    $('#order').onsubmit = (e) => { e.preventDefault(); $('#send').click(); };
    $('#send').onclick = place;
    drawSummary();
  },
  orders() {
    $('#view').innerHTML = `<div class="head"><h1>My orders</h1><p>Orders you placed from this device.</p></div>${st.orders.length ? st.orders.map((o) => `<article class="order"><div><b dir="ltr">${o.no}</b><small>${longDay(o.date)}</small></div><ul>${o.lines.map((l) => `<li>${title(find(l.id))}${detail(l) ? `, ${detail(l)}` : ''} × ${l.n}</li>`).join('')}</ul><strong>${usd(o.total)}</strong><a class="btn dark" href="#/done/${o.no}">Details</a></article>`).join('') : `<p class="empty">No orders yet.</p><a class="btn" href="#book">Book a session</a>`}`;
  },
  done(no) {
    const o = st.orders.find((x) => x.no === no);
    if (!o) { location.replace('#/orders'); return; }
    $('#view').innerHTML = `<div class="done"><h1><span class="script">Just press send</span><span>Your order is ready</span></h1><p>The gym receives your order once you send the WhatsApp message. If it did not open, open it here or copy the text.</p><pre id="msg">${esc(o.text)}</pre><div class="row"><a class="btn" target="_blank" rel="noopener" href="${wa(o.text)}">Open WhatsApp</a><button type="button" class="btn dark" id="copy">Copy message</button><a class="btn dark" href="#/">Home</a></div></div>`;
    $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(o.text); toast('Message copied'); } catch { toast('Copying failed. Select the text instead.'); } };
  },
};
function drawSummary() {
  if (!$('#osum')) return;
  $('#osum').innerHTML = `<h2>Your order</h2>${st.cart.map((l) => `<div class="mini"><img src="${IMG[find(l.id).img]}" alt=""><span><b>${title(find(l.id))}</b><small>${detail(l)}${l.n > 1 ? ` × ${l.n}` : ''}</small></span><strong>${usd(price(l) * l.n)}</strong></div>`).join('') || `<p class="empty">The cart is empty.</p>`}<div class="sum"><span>Total</span><b>${usd(total(st.cart))}</b></div><button type="button" class="more" data-open>Edit cart</button>`;
  $('#send').toggleAttribute('hidden', !st.cart.length);
}
// Phones with an Arabic keyboard type these digits
const latin = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function valid(k) {
  const v = latin($('#o-' + k).value.trim()), n = v.replace(/\D/g, '').length;
  const ok = k === 'name' ? v.length > 1 : /^[\d\s()+-]+$/.test(v) && n >= 7 && n <= 15;
  $('#e-' + k).textContent = ok ? '' : k === 'name' ? 'Add your name so we know whose order it is.' : 'Enter a valid number, for example 03 123 456.';
  $('#o-' + k).setAttribute('aria-invalid', !ok);
  return ok;
}
const wa = (text) => `https://wa.me/${GYM.whatsapp}?text=${encodeURIComponent(text)}`;
function place(e) {
  const bad = ['name', 'phone'].filter((k) => !valid(k));
  if (bad.length || !st.cart.length) { e.preventDefault(); if (bad[0]) $('#o-' + bad[0]).focus(); return; }
  const date = iso(new Date()), no = `TG-${date.slice(2).replaceAll('-', '')}-${1000 + Math.floor(Math.random() * 9000)}`, note = $('#o-note').value.trim();
  const rows = ['Hello Tarek Gym, I would like to confirm this order:', no, '',
    ...st.cart.map((l) => `• ${title(find(l.id))}${detail(l) ? ` (${detail(l)})` : ''} × ${l.n} = ${usd(price(l) * l.n)}`), `Total: ${usd(total(st.cart))}`, ''];
  if (st.areas.length && st.cart.some((l) => l.id === 'physio')) rows.push(`Pain area: ${st.areas.map((i) => AREAS[i]).join(', ')}`);
  rows.push(`Name: ${st.name.trim()}`, `Phone: ${latin(st.phone.trim())}`);
  if (note) rows.push(`Note: ${note}`);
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
$('#lead').onsubmit = (e) => {
  e.preventDefault();
  const a = Object.assign(document.createElement('a'), { target: '_blank', rel: 'noopener', href: wa(`Hello Tarek Gym, I am ${$('#lead-name').value.trim()} and I have a question.`) });
  document.body.append(a); a.click(); a.remove();
};
/* The light in the hero follows the pointer */
$('#hero').onpointermove = (e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(), s = e.currentTarget.style; e.currentTarget.classList.add('led'); s.setProperty('--x', e.clientX - r.left + 'px'); s.setProperty('--y', e.clientY - r.top + 'px'); };
$('#hero').onpointerleave = (e) => e.currentTarget.classList.remove('led');
$('#year').textContent = new Date().getFullYear();
addEventListener('hashchange', go);
drawHome(); drawCart(); go();

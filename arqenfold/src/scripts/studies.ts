const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const picked = (name: string) => $<HTMLInputElement>(`input[name="${name}"]:checked`);
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Lamp shop ---------- */
function lamp() {
  const PRICE = { table: 180, floor: 320 } as const;
  type Height = keyof typeof PRICE;
  const art = $<SVGGElement>('#lamp-art');
  const toggle = $<HTMLButtonElement>('#lamp-switch');
  let lit = false;
  const bag = new Map<string, { name: string; price: number; qty: number }>();

  function draw() {
    const floor = picked('height').value === 'floor';
    const cx = 260, top = floor ? 40 : 90, h = floor ? 130 : 220;
    const rt = floor ? 62 : 104, rb = floor ? 112 : 186, n = 15;
    const base = 548;
    let pleats = '';
    for (let i = 0; i < n; i++) {
      const at = (r: number, k: number) => (cx - r + (2 * r * k) / n).toFixed(1);
      const lip = (k: number, y: number) => y + (k % 2 ? 7 : 0);
      pleats += `<path class="pleat ${i % 2 ? 'back' : ''}" d="M${at(rt, i)} ${lip(i, top)}L${at(rt, i + 1)} ${lip(i + 1, top)}L${at(rb, i + 1)} ${lip(i + 1, top + h)}L${at(rb, i)} ${lip(i, top + h)}z"/>`;
    }
    const y = top + h;
    art.innerHTML = `
      <path class="wall" d="M${cx - rb} ${y}L-60 600H580L${cx + rb} ${y}z"/>
      <ellipse class="shadow" cx="${cx}" cy="${base + 4}" rx="${floor ? 96 : 132}" ry="13"/>
      <path class="stem" d="M${cx - 5} ${y - 10}h10V${base - 10}h-10z"/>
      <path class="stem" d="M${cx - (floor ? 58 : 78)} ${base}q0-16 16-16h${floor ? 84 : 124}q16 0 16 16z"/>
      ${pleats}`;
    const root = $<HTMLElement>('#lamp');
    root.style.setProperty('--shade', picked('shade').value);
    root.classList.toggle('is-lit', lit);
    $('#lamp-price').textContent = `$${PRICE[picked('height').value as Height]}`;
  }

  function drawBag() {
    const list = $<HTMLUListElement>('#bag-list');
    list.replaceChildren(...[...bag].map(([key, item]) => {
      const li = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = `${item.qty} × ${item.name}`;
      const cut = document.createElement('button');
      cut.type = 'button';
      cut.textContent = 'Remove';
      cut.setAttribute('aria-label', `Remove ${item.name}`);
      cut.onclick = () => { bag.delete(key); drawBag(); $<HTMLButtonElement>('#lamp-add').focus(); };
      li.append(text, cut);
      return li;
    }));
    const sum = [...bag.values()].reduce((s, i) => s + i.qty * i.price, 0);
    $<HTMLElement>('#bag-empty').hidden = bag.size > 0;
    const total = $<HTMLElement>('#bag-sum');
    total.hidden = !bag.size;
    total.textContent = `Total $${sum}. This is a concept, so the checkout ends here.`;
  }

  all('#lamp input').forEach((i) => i.addEventListener('change', draw));
  toggle.onclick = () => {
    lit = !lit;
    toggle.setAttribute('aria-pressed', String(lit));
    toggle.textContent = lit ? 'Turn the light off' : 'Turn the light on';
    draw();
  };
  $<HTMLButtonElement>('#lamp-add').onclick = () => {
    const height = picked('height').value as Height;
    const colour = picked('shade').dataset.name!;
    const key = `${colour}-${height}`;
    const name = `${colour} ${height} lamp`;
    bag.set(key, { name, price: PRICE[height], qty: (bag.get(key)?.qty ?? 0) + 1 });
    drawBag();
  };
  draw();
}

/* ---------- Salt flats ---------- */
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const css = (c: RGB) => `rgb(${c.map(Math.round).join(' ')})`;
const lum = (c: RGB) => {
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function salt() {
  // hour, top of sky, horizon, hills
  const keys: [number, RGB, RGB, RGB][] = [
    [4, '#101935', '#2c3a63', '#0b1228'], [6, '#5a6fa8', '#f4b69a', '#3d4670'],
    [8, '#8cc3e0', '#fbe6c8', '#6d86a0'], [13, '#4fa9dc', '#cfeaf2', '#6b93a8'],
    [17, '#6aa5cc', '#fbd58c', '#6c7c92'], [18.5, '#d9603f', '#fbc063', '#6d3340'],
    [20, '#4a2c5e', '#d9637a', '#2b1b3c'], [22, '#121a38', '#2b3560', '#0b1026'], [23, '#0c1228', '#1d2647', '#080d1e'],
  ].map(([h, ...c]) => [h, ...(c as string[]).map(rgb)] as [number, RGB, RGB, RGB]);
  const notes: [number, string][] = [
    [4, 'Nobody is up. The stars reach the ground.'], [6, 'First light. Coffee is by the back door.'],
    [8, 'Breakfast outside, before the wind starts.'], [11, 'Too bright to walk. Read something.'],
    [15, 'The salt workers rake the last pans.'], [17.75, 'The pans turn copper. Dinner is at one long table.'],
    [20, 'Lamps on. The house is the only light for miles.'], [22, 'Quiet hours, which are most of them.'],
  ];
  const BANDS = 7;
  const sky = $<SVGGElement>('#salt-sky'), pans = $<SVGGElement>('#salt-pans'), stars = $<SVGGElement>('#salt-stars');
  sky.innerHTML = Array.from({ length: BANDS }, (_, i) => `<rect width="1200" height="${i === BANDS - 1 ? 80 : 63}" y="${i * 62}"/>`).join('');
  // Evaporation pans in one-point perspective.
  const rows = [430, 446, 470, 508, 566, 700], cols = 9, vx = 520;
  let p = '';
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < cols; c++) {
    const x = (k: number, y: number) => (vx + (k - cols / 2) * (150 + (y - 430) * 1.5)).toFixed(0);
    const y1 = rows[r] + 1 + r, y2 = rows[r + 1];
    p += `<path data-t="${(((c * 7 + r * 5) % 6) / 6).toFixed(2)}" d="M${+x(c, y1) + 3} ${y1}H${+x(c + 1, y1) - 3}L${+x(c + 1, y2) - 5} ${y2}H${+x(c, y2) + 5}z"/>`;
  }
  pans.innerHTML = `<rect class="ridge" y="428" width="1200" height="272"/>${p}`;
  stars.innerHTML = Array.from({ length: 110 }, (_, i) => `<circle cx="${(i * 397) % 1200}" cy="${(i * i * 31) % 330}" r="${1 + (i % 3) * 0.6}"/>`)
    .filter((_, i) => (i * 397) % 1200 > 600 || (i * i * 31) % 330 > 300).join('');
  const range = $<HTMLInputElement>('#salt-hour');
  const root = $<HTMLElement>('#salt');

  // A tall screen only shows a slice of the scene, so frame that slice on the house.
  const art = $<SVGSVGElement>('.salt-art');
  let left = 0, span = 1200;
  function frame() {
    const { width, height } = art.getBoundingClientRect();
    if (!height) return;
    span = Math.min(1200, (700 * width) / height);
    left = Math.min(1200 - span, Math.max(0, 880 - span / 2));
    art.setAttribute('viewBox', `${left} 0 ${span} 700`);
    draw();
  }

  function draw() {
    const h = +range.value;
    const i = Math.max(0, keys.findLastIndex((k) => k[0] <= h));
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const t = b[0] === a[0] ? 0 : (h - a[0]) / (b[0] - a[0]);
    const [top, low, hill] = [1, 2, 3].map((k) => mix(a[k] as RGB, b[k] as RGB, t));
    [...sky.children].forEach((r, k) => r.setAttribute('fill', css(mix(top, low, (k / (BANDS - 1)) ** 1.4))));
    pans.querySelectorAll<SVGPathElement>('path').forEach((e) => e.setAttribute('fill', css(mix(low, top, +e.dataset.t!))));
    pans.firstElementChild!.setAttribute('fill', css(mix(low, [255, 255, 255], 0.45)));
    const day = (h - 5.5) / 14;
    const sun = $<SVGCircleElement>('#salt-sun');
    sun.setAttribute('cx', String(span < 800 ? left + span * (0.75 - 0.62 * day) : 560 + day * 200));
    sun.setAttribute('cy', String(470 - Math.sin(day * Math.PI) * 330));
    sun.setAttribute('fill', css(mix(low, [255, 246, 214], 0.7)));
    root.style.setProperty('--hill', css(hill));
    root.style.setProperty('--house', css(mix(hill, [255, 255, 255], h > 6.5 && h < 18 ? 0.8 : 0.12)));
    root.style.setProperty('--win', h < 6.5 || h > 17.5 ? '#ffdf8a' : css(mix(hill, [0, 0, 0], 0.2)));
    stars.style.opacity = String(Math.max(0, h > 12 ? (h - 19.5) / 2 : (5.8 - h) / 1.2));
    // The copy sits on the top bands; use whichever ink reads better there.
    const L = lum(mix(top, low, 0.12));
    root.style.setProperty('--ink', 1.05 / (L + 0.05) > (L + 0.05) / 0.053 ? '#fff' : '#09090b');
    const time = `${String(Math.floor(h)).padStart(2, '0')}:${String((h % 1) * 60).padStart(2, '0')}`;
    $('#salt-time').textContent = time;
    const note = notes.findLast((n) => n[0] <= h)![1];
    if ($('#salt-note').textContent !== note) $('#salt-note').textContent = note;
    range.setAttribute('aria-valuetext', time);
  }
  range.addEventListener('input', draw);
  new ResizeObserver(frame).observe(art);
  draw();
}

/* ---------- Loom ---------- */
function loom() {
  const canvas = $<HTMLCanvasElement>('#cloth');
  const ctx = canvas.getContext('2d')!;
  const TWILL = [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1]];
  const drafts: Record<string, { thread: number[]; tread: number[]; tie: number[][] }> = {
    twill: { thread: [0, 1, 2, 3], tread: [0, 1, 2, 3], tie: TWILL },
    herringbone: { thread: [0, 1, 2, 3, 0, 1, 2, 3, 1, 0, 3, 2, 1, 0, 3, 2], tread: [0, 1, 2, 3], tie: TWILL },
    diamond: { thread: [0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1], tread: [0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0, 3, 2, 1], tie: TWILL },
    basket: { thread: [0, 0, 1, 1, 2, 2, 3, 3], tread: [0, 0, 1, 1, 2, 2, 3, 3], tie: [[1, 0, 1, 0], [0, 1, 0, 1], [1, 0, 1, 0], [0, 1, 0, 1]] },
  };
  let draft = drafts.herringbone;
  let tie = draft.tie.map((r) => [...r]);
  let row = 0, frame = 0, seen = false, W = 0, H = 0, cell = 10;
  const grid = $('#tie-grid');

  function weave(y: number) {
    const lift = tie[draft.tread[y % draft.tread.length]];
    const weft = picked('weft').value;
    const g = cell * 0.09;
    for (let x = 0; x * cell < W; x++) {
      const px = x * cell, py = y * cell;
      ctx.fillStyle = '#131a3a';
      ctx.fillRect(px, py, cell, cell);
      const warpUp = lift[draft.thread[x % draft.thread.length]];
      ctx.fillStyle = warpUp ? '#efe6d2' : weft;
      if (warpUp) ctx.fillRect(px + g, py, cell - g * 2, cell); else ctx.fillRect(px, py + g, cell, cell - g * 2);
      // One edge of each thread sits in shade, which is what makes it read as cloth.
      ctx.fillStyle = 'rgb(19 26 58 / .26)';
      if (warpUp) ctx.fillRect(px + cell * 0.7, py, cell * 0.3 - g, cell); else ctx.fillRect(px, py + cell * 0.7, cell, cell * 0.3 - g);
    }
  }
  const rows = () => Math.ceil(H / cell);
  function step() {
    frame = 0;
    for (let i = 0; i < 2 && row < rows(); i++) weave(row++);
    if (row < rows()) frame = requestAnimationFrame(step);
  }
  function start() {
    cancelAnimationFrame(frame); frame = 0; row = 0;
    if (!seen || !W) return;
    if (still.matches) while (row < rows()) weave(row++); else step();
  }
  function size() {
    const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!b.width || (b.width === W && b.height === H)) return;
    W = b.width; H = b.height; cell = W < 500 ? 9 : 13;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    cancelAnimationFrame(frame); frame = 0; row = 0;
    if (seen) while (row < rows()) weave(row++);
  }
  function drawTie() {
    [...grid.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!!tie[i >> 2][i % 4])));
  }
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Treadle ${(i >> 2) + 1} lifts shaft ${(i % 4) + 1}`);
    b.onclick = () => { tie[i >> 2][i % 4] ^= 1; drawTie(); start(); };
    grid.append(b);
  }
  all('#loom input[name="draft"]').forEach((i) => i.addEventListener('change', () => {
    draft = drafts[picked('draft').value];
    tie = draft.tie.map((r) => [...r]);
    drawTie(); start();
  }));
  all('#loom input[name="weft"]').forEach((i) => i.addEventListener('change', start));
  drawTie();
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { seen = true; o.disconnect(); size(); start(); } }, { threshold: 0.15 }).observe(canvas);
}

lamp();
salt();
loom();

export {};

/**
 * The folded sheet in the hero. The wordmark is printed once to an offscreen
 * canvas, then drawn back as a row of sheared slices, like an accordion fold.
 * Panels near the pointer flatten and widen while the others give up the room.
 * Nothing runs once the sheet has settled.
 */
const LIME = '#b9fa62';
const INK = '#09090b';
const REST = 0.92; // resting fold angle, radians

export function mountFold(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const print = document.createElement('canvas');

  let W = 0, H = 0, sheetH = 0, dpr = 1, pairs = 8, frame = 0;
  let open = still.matches ? 1 : 0.1;
  let pointer: number | null = null;
  let scrollFold = 0;
  let angles: number[] = [];

  function printSheet() {
    const lines = W < 860 ? ['ARQEN', 'FOLD'] : ['ARQENFOLD'];
    print.width = Math.round(W * dpr);
    print.height = Math.round(sheetH * dpr);
    const p = print.getContext('2d')!;
    p.setTransform(dpr, 0, 0, dpr, 0, 0);
    p.fillStyle = LIME;
    p.fillRect(0, 0, W, sheetH);
    p.fillStyle = INK;
    p.textBaseline = 'alphabetic';
    const pad = Math.max(16, W * 0.022);
    const face = (size: number) => `800 condensed ${size}px "Mona Sans Variable", "Arial Narrow", Arial, sans-serif`;
    const set = lines.map((text) => {
      p.font = face(200);
      const m = p.measureText(text);
      const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const size = (200 * (W - pad * 2)) / ink;
      const k = size / 200;
      return { text, size, cap: p.measureText('E').actualBoundingBoxAscent * k, left: m.actualBoundingBoxLeft * k };
    });
    const gap = pad * 0.9;
    const total = set.reduce((s, l) => s + l.cap, 0) + gap * (set.length - 1);
    const squash = Math.min(1, (sheetH - pad * 2) / total);
    let y = (sheetH - total * squash) / 2;
    for (const l of set) {
      p.save();
      p.translate(pad + l.left, y + l.cap * squash);
      p.scale(1, squash);
      p.font = face(l.size);
      p.fillText(l.text, 0, 0);
      p.restore();
      y += (l.cap + gap) * squash;
    }
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    W = box.width; H = box.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    pairs = W < 500 ? 4 : W < 860 ? 6 : 8;
    sheetH = H * 0.86;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (angles.length !== pairs) angles = Array(pairs).fill(still.matches ? REST : 1.45);
    printSheet();
    draw();
    wake();
  }

  const target = (i: number) => {
    let a = REST + scrollFold * 0.45;
    if (pointer !== null) {
      const d = Math.abs((i + 0.5) / pairs - pointer) * (W < 860 ? 2.2 : 3.4);
      const near = Math.max(0, 1 - d);
      a *= 1 - near * near * (3 - 2 * near);
    }
    return a;
  };

  function draw() {
    const slices = pairs * 2;
    const src = W / slices;
    const sum = angles.reduce((s, a) => s + Math.cos(a) * 2, 0);
    const span = W * open;
    let x = 0;
    ctx!.setTransform(1, 0, 0, 1, 0, 0);
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    for (let s = 0; s < slices; s++) {
      const a = angles[s >> 1];
      const w = (span * Math.cos(a)) / sum;
      const drop = Math.min(H - sheetH, Math.sin(a) * src * 0.75);
      const down = s % 2 === 0;
      const from = down ? 0 : drop;
      const slope = ((down ? drop : -drop) / w) || 0;
      // Unit x runs across the panel, sheared vertically; y stays upright.
      ctx!.setTransform(dpr, slope * dpr, 0, dpr, x * dpr, from * dpr);
      const bleed = s < slices - 1 ? 0.6 : 0;
      ctx!.drawImage(print, s * src * dpr, 0, src * dpr, print.height, 0, 0, w + bleed, sheetH);
      if (!down) {
        ctx!.fillStyle = `rgb(9 9 11 / ${(Math.sin(a) * 0.3).toFixed(3)})`;
        ctx!.fillRect(0, 0, w + bleed, sheetH);
      }
      x += w;
    }
  }

  function tick() {
    frame = 0;
    let moving = false;
    if (open < 1) {
      open += (1 - open) * 0.075;
      if (open > 0.9995) open = 1;
      moving = true;
    }
    angles = angles.map((a, i) => {
      const next = a + (target(i) - a) * 0.09;
      if (Math.abs(next - a) > 0.0004) { moving = true; return next; }
      return target(i);
    });
    draw();
    if (moving) wake();
  }

  function wake() {
    if (!frame && !still.matches) frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('pointermove', (e) => {
    pointer = (e.clientX - canvas.getBoundingClientRect().left) / W;
    wake();
  });
  for (const type of ['pointerleave', 'pointercancel'] as const)
    canvas.addEventListener(type, () => { pointer = null; wake(); });
  addEventListener('scroll', () => {
    const next = Math.min(1, Math.max(0, scrollY / (H * 1.6)));
    if (next !== scrollFold && scrollY < innerHeight * 1.5) { scrollFold = next; wake(); }
  }, { passive: true });
  new ResizeObserver(resize).observe(canvas);
}

const canvas = document.querySelector<HTMLCanvasElement>('.sheet canvas');
if (canvas) {
  // Print with the real typeface, but never hold the page back for it.
  const font = document.fonts.load('800 condensed 100px "Mona Sans Variable"', 'ARQENFOLD');
  Promise.race([font, new Promise((r) => setTimeout(r, 1500))])
    .catch(() => {})
    .then(() => { mountFold(canvas); canvas.parentElement!.classList.add('is-live'); });
}

export {};

import * as THREE from 'three';

/** Charge symbol textures, drawn at runtime (no image files → fully offline). */
function makeSymbol(color: string, glyph: '+' | '−'): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s / 2);
  grad.addColorStop(0, color + 'aa');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  g.beginPath();
  g.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.stroke();
  g.fillStyle = '#ffffff';
  const t = s * 0.07;
  const L = s * 0.17;
  g.fillRect(s / 2 - L, s / 2 - t / 2, L * 2, t);
  if (glyph === '+') g.fillRect(s / 2 - t / 2, s / 2 - L, t, L * 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

let cache: { plus: THREE.CanvasTexture; minus: THREE.CanvasTexture } | null = null;
export function symbolTextures() {
  if (!cache) cache = { plus: makeSymbol('#EF4444', '+'), minus: makeSymbol('#3B82F6', '−') };
  return cache;
}

export function symbolMaterial(kind: 'plus' | 'minus') {
  const t = symbolTextures();
  return new THREE.SpriteMaterial({ map: kind === 'plus' ? t.plus : t.minus, transparent: true, depthTest: false, depthWrite: false, opacity: 0 });
}

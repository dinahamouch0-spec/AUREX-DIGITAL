/** Feature detection helpers. Never throw. */
export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return !!gl;
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Heuristic: suggest the lightweight renderer on low-power devices. */
export function suggestLite(): boolean {
  try {
    const cores = navigator.hardwareConcurrency ?? 8;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
    return cores <= 2 || mem <= 2;
  } catch {
    return false;
  }
}

const KEY = 'electrolab:settings:v1';
export function loadSettings<T extends object>(fallback: T): T {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
export function saveSettings(v: object) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage optional */
  }
}

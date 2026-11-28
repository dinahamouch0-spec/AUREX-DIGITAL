/**
 * Minimal synthesized sound design (Web Audio, no audio files → works offline).
 * Muted by default; all calls are no-ops unless enabled.
 */
type Cue = 'click' | 'transfer' | 'ground' | 'whoosh' | 'reveal' | 'success' | 'error';

let ctx: AudioContext | null = null;
let enabled = false;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on && !ctx) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (on && ctx?.state === 'suspended') void ctx.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function play(cue: Cue) {
  if (!enabled || !ctx) return;
  try {
    switch (cue) {
      case 'click': tone(1800, 0.05, 'sine', 0.04); break;
      case 'transfer': for (let i = 0; i < 4; i++) tone(900 + i * 220, 0.08, 'triangle', 0.035, undefined, i * 0.05); break;
      case 'ground': tone(220, 0.35, 'sine', 0.06, 110); break;
      case 'whoosh': tone(300, 0.4, 'sine', 0.03, 900); break;
      case 'reveal': tone(520, 0.5, 'sine', 0.04, 1040); tone(780, 0.6, 'sine', 0.025, 1560, 0.08); break;
      case 'success': tone(660, 0.18, 'sine', 0.05); tone(990, 0.3, 'sine', 0.05, undefined, 0.12); break;
      case 'error': tone(200, 0.25, 'square', 0.025, 150); break;
    }
  } catch {
    /* audio is optional */
  }
}

import { create } from 'zustand';
import { INITIAL_STATE, leafAngle, run, step } from '../physics/engine';
import type { ElectronFlow, Polarity, SimAction, SimState } from '../physics/types';
import type { PartId } from '../content/parts';
import { EXPERIMENT_BY_ID, type ExperimentId, type GuidedStep } from '../content/experiments';
import { play } from '../lib/sound';
import { detectWebGL, loadSettings, prefersReducedMotion, saveSettings, suggestLite } from '../lib/env';

export type Mode = 'intro' | 'presentation' | 'lab' | 'finale';
export type LabTab = 'free' | 'guided' | 'challenge';
export type Vision = 'realistic' | 'charge';

export interface LogEntry {
  id: number;
  time: string;
  message: string;
  kind: string;
}

export interface Settings {
  lite: boolean;
  force2D: boolean;
  sound: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
}

export interface GuidedState {
  id: ExperimentId;
  polarity: Polarity;
  alt: boolean;
  index: number;
}

export interface ChallengeState {
  round: number;
  stored: Polarity;
  unknown: Polarity;
  answer: Polarity | null;
  score: number;
  played: number;
  restAngle: number;
  /** Strongest observed relative change in leaf angle while approaching (deg). */
  observedMin: number;
  observedMax: number;
}

interface Store {
  /* simulation */
  sim: SimState;
  flows: ElectronFlow[];
  /** Increments on every sim change; `snap` = teleport visuals (no animation). */
  simRev: number;
  snap: boolean;
  log: LogEntry[];
  lastRejection: string | null;
  dispatch: (a: SimAction) => boolean;
  setSim: (s: SimState) => void;

  /* view */
  mode: Mode;
  chapter: number;
  labTab: LabTab;
  vision: Vision;
  visionRev: number;
  exploded: boolean;
  selectedPart: PartId | null;
  hoveredPart: PartId | null;
  showLabels: boolean;
  showNotes: boolean;
  cameraRev: number;
  draggingRod: boolean;
  rodLabel: string | null;
  hideRodIdentity: boolean;
  snapshot: SimState | null;
  webgl: boolean;
  /** True while a full-screen overlay hides the 3D view (rendering is paused). */
  overlay: boolean;
  settings: Settings;

  setMode: (m: Mode) => void;
  goChapter: (i: number) => void;
  setLabTab: (t: LabTab) => void;
  setVision: (v: Vision) => void;
  setExploded: (v: boolean) => void;
  selectPart: (p: PartId | null) => void;
  hoverPart: (p: PartId | null) => void;
  toggleLabels: () => void;
  toggleNotes: () => void;
  resetCamera: () => void;
  setDragging: (v: boolean) => void;
  setSnapshot: (s: SimState | null) => void;
  updateSettings: (p: Partial<Settings>) => void;
  setWebgl: (v: boolean) => void;
  setOverlay: (v: boolean) => void;

  /* guided experiments */
  guided: GuidedState | null;
  startGuided: (id: ExperimentId, polarity?: Polarity, alt?: boolean) => void;
  guidedGo: (index: number, animate?: boolean) => void;
  guidedReplay: () => void;
  stopGuided: () => void;

  /* mystery challenge */
  challenge: ChallengeState | null;
  newChallenge: () => void;
  submitChallenge: (p: Polarity) => void;
  observeChallenge: () => void;
  endChallenge: () => void;
}

let logId = 0;
let timers: number[] = [];
const clearTimers = () => {
  timers.forEach((t) => window.clearTimeout(t));
  timers = [];
};

const nowTime = () => {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
};

export function guidedSteps(g: GuidedState): GuidedStep[] {
  const e = EXPERIMENT_BY_ID[g.id];
  return g.alt && e.altSteps ? e.altSteps(g.polarity) : e.steps(g.polarity);
}

/** The exact simulation state at a given step (deterministic replay from reset). */
export function stateAtStep(g: GuidedState, index: number): SimState {
  const steps = guidedSteps(g);
  return run(steps.slice(0, index + 1).flatMap((s) => s.actions), INITIAL_STATE);
}

const defaultSettings: Settings = {
  lite: false,
  force2D: false,
  sound: false,
  autoRotate: true,
  reducedMotion: false,
};

export const useStore = create<Store>((set, get) => ({
  sim: INITIAL_STATE,
  flows: [],
  simRev: 0,
  snap: true,
  log: [],
  lastRejection: null,

  dispatch: (a) => {
    const t = step(get().sim, a);
    if (t.event.kind === 'rejected') {
      play('error');
      set({ lastRejection: t.event.message });
      const id = ++logId;
      set((s) => ({ log: [{ id, time: nowTime(), message: t.event.message, kind: 'rejected' }, ...s.log].slice(0, 60) }));
      return false;
    }
    if (t.state === get().sim) return true;
    const entry = t.event.loggable
      ? [{ id: ++logId, time: nowTime(), message: t.event.message, kind: t.event.kind }]
      : [];
    if (t.flows.some((f) => f.from === 'earth' || f.to === 'earth')) play('ground');
    else if (t.flows.some((f) => f.from === 'rod' || f.to === 'rod')) play('transfer');
    else if (t.event.loggable) play('click');
    set((s) => ({
      sim: t.state,
      flows: t.flows,
      simRev: s.simRev + 1,
      snap: false,
      lastRejection: null,
      log: [...entry, ...s.log].slice(0, 60),
    }));
    return true;
  },

  setSim: (sim) => set((s) => ({ sim, flows: [], simRev: s.simRev + 1, snap: true })),

  mode: 'intro',
  chapter: 0,
  labTab: 'free',
  vision: 'realistic',
  visionRev: 0,
  exploded: false,
  selectedPart: null,
  hoveredPart: null,
  showLabels: false,
  showNotes: false,
  cameraRev: 0,
  draggingRod: false,
  rodLabel: null,
  hideRodIdentity: false,
  snapshot: null,
  webgl: true,
  overlay: false,
  settings: (() => {
    const s = loadSettings(defaultSettings);
    return { ...s, reducedMotion: s.reducedMotion || prefersReducedMotion(), lite: s.lite || suggestLite() };
  })(),

  setMode: (mode) => {
    const prev = get().mode;
    if (prev === mode) return;
    play('whoosh');
    if (mode !== 'lab') get().endChallenge();
    set({ mode, exploded: false, selectedPart: null, cameraRev: get().cameraRev + 1 });
  },
  goChapter: (i) => {
    const n = Math.max(0, Math.min(9, i));
    clearTimers();
    play('whoosh');
    set({ chapter: n, guided: null, exploded: false, selectedPart: null, rodLabel: null, showLabels: false, cameraRev: get().cameraRev + 1 });
  },
  setLabTab: (labTab) => {
    clearTimers();
    if (labTab !== 'challenge') get().endChallenge();
    if (labTab !== 'guided') set({ guided: null, rodLabel: null });
    set({ labTab });
  },
  setVision: (vision) => {
    if (get().vision === vision) return;
    if (vision === 'charge' && get().hideRodIdentity && get().challenge && !get().challenge!.answer) return;
    play('reveal');
    set((s) => ({ vision, visionRev: s.visionRev + 1 }));
  },
  setExploded: (exploded) => set({ exploded }),
  selectPart: (selectedPart) => set({ selectedPart }),
  hoverPart: (hoveredPart) => set({ hoveredPart }),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleNotes: () => set((s) => ({ showNotes: !s.showNotes })),
  resetCamera: () => set((s) => ({ cameraRev: s.cameraRev + 1, selectedPart: null })),
  setDragging: (draggingRod) => set({ draggingRod }),
  setSnapshot: (snapshot) => set({ snapshot }),
  updateSettings: (p) => {
    const settings = { ...get().settings, ...p };
    saveSettings(settings);
    set({ settings });
  },
  setWebgl: (webgl) => set({ webgl }),
  setOverlay: (overlay) => set({ overlay }),

  guided: null,
  startGuided: (id, polarity, alt = false) => {
    clearTimers();
    const prev = get().guided;
    const g: GuidedState = { id, polarity: polarity ?? (prev?.id === id ? prev.polarity : 'negative'), alt, index: 0 };
    set({ guided: g, rodLabel: null, hideRodIdentity: false });
    get().setSim(stateAtStep(g, 0));
  },
  guidedGo: (index, animate = true) => {
    const g = get().guided;
    if (!g) return;
    clearTimers();
    const steps = guidedSteps(g);
    const i = Math.max(0, Math.min(steps.length - 1, index));
    const target = { ...g, index: i };
    set({ guided: target, rodLabel: steps[i].rodLabel ?? null });
    if (animate && i === g.index + 1) {
      // Play the step's actions one by one from the previous step's exact state.
      get().setSim(stateAtStep(g, g.index));
      steps[i].actions.forEach((a, k) => {
        timers.push(window.setTimeout(() => get().dispatch(a), k === 0 ? 60 : 60 + k * 900));
      });
    } else {
      get().setSim(stateAtStep(target, i));
    }
  },
  guidedReplay: () => {
    const g = get().guided;
    if (!g) return;
    if (g.index === 0) {
      get().guidedGo(0, false);
      return;
    }
    clearTimers();
    const prevState = stateAtStep(g, g.index - 1);
    get().setSim(prevState);
    set({ guided: { ...g, index: g.index - 1 } });
    timers.push(window.setTimeout(() => get().guidedGo(g.index, true), 450));
  },
  stopGuided: () => {
    clearTimers();
    set({ guided: null, rodLabel: null });
  },

  challenge: null,
  newChallenge: () => {
    clearTimers();
    const prev = get().challenge;
    const stored: Polarity = Math.random() < 0.5 ? 'positive' : 'negative';
    const unknown: Polarity = Math.random() < 0.5 ? 'positive' : 'negative';
    const preset = run([{ type: 'preset', netCharge: (stored === 'positive' ? 1 : -1) * 8 }, { type: 'selectRod', polarity: unknown }]);
    get().setSim(preset);
    set({
      challenge: {
        round: (prev?.round ?? 0) + 1,
        stored,
        unknown,
        answer: null,
        score: prev?.score ?? 0,
        played: prev?.played ?? 0,
        restAngle: leafAngle(preset),
        observedMin: leafAngle(preset),
        observedMax: leafAngle(preset),
      },
      hideRodIdentity: true,
      rodLabel: 'Unknown',
      vision: 'realistic',
      guided: null,
    });
  },
  submitChallenge: (p) => {
    const c = get().challenge;
    if (!c || c.answer) return;
    const correct = p === c.unknown;
    play(correct ? 'success' : 'error');
    set({ challenge: { ...c, answer: p, score: c.score + (correct ? 1 : 0), played: c.played + 1 } });
  },
  observeChallenge: () => {
    const c = get().challenge;
    if (!c || c.answer) return;
    // Only observations made with the unknown rod near the reference electroscope count.
    const s = get().sim;
    if (s.rod !== c.unknown || s.netCharge === 0) return;
    const angle = leafAngle(s);
    if (angle < c.observedMin || angle > c.observedMax)
      set({ challenge: { ...c, observedMin: Math.min(c.observedMin, angle), observedMax: Math.max(c.observedMax, angle) } });
  },
  endChallenge: () => {
    if (!get().challenge && !get().hideRodIdentity) return;
    set({ challenge: null, hideRodIdentity: false, rodLabel: null });
  },
}));

/** Initialise environment-dependent flags once at startup. */
export function initEnvironment() {
  useStore.getState().setWebgl(detectWebGL());
}

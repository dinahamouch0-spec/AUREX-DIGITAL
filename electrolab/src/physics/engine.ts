import type {
  ChargeSign,
  Distribution,
  Divergence,
  ElectronFlow,
  Polarity,
  SimAction,
  SimEvent,
  SimState,
  Transition,
} from './types';

/* ------------------------------------------------------------------ */
/* Model constants (illustrative units — never shown as measurements) */
/* ------------------------------------------------------------------ */

/** Net charge the electroscope settles at after contact with a charged rod. */
export const CONTACT_CHARGE = 8;
/** Electron shift caused by a rod at closest approach (proximity = 1). */
export const MAX_INDUCED_SHIFT = 4;
/**
 * Moderate approach range. When the rod's sign is OPPOSITE to the
 * electroscope's existing charge, the model limits the effect so the leaf
 * charge can fall to at most (1 - 0.8) = 20 % of its resting value.
 * A very strong or very close opposite charge can, in reality, make the
 * leaves collapse and then re-open with the opposite charge; this model
 * deliberately does not simulate that strong-field reversal.
 */
export const MODERATE_RANGE_LIMIT = 0.8;
/** Below this magnitude a charge is treated as zero. */
export const EPSILON = 0.05;
/** Electron + fixed positive-ion "pairs" drawn in each region when neutral. */
export const BASE_PAIRS = 8;
/** Maximum leaf half-angle in degrees (qualitative, not measured). */
export const MAX_LEAF_ANGLE = 44;

export const INITIAL_STATE: SimState = Object.freeze({
  rod: null,
  proximity: 0,
  touching: false,
  grounded: false,
  netCharge: 0,
}) as SimState;

/* ------------------------------ helpers ----------------------------- */

export const polaritySign = (p: Polarity): 1 | -1 => (p === 'positive' ? 1 : -1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : Math.round(v * 1e6) / 1e6);

export function chargeSign(q: number): ChargeSign {
  if (q > EPSILON) return 'positive';
  if (q < -EPSILON) return 'negative';
  return 'neutral';
}

/** Raw (uncapped) induced electron shift magnitude from the rod's proximity. */
function rawShift(s: SimState): number {
  if (!s.rod || s.touching || s.proximity <= 0) return 0;
  return MAX_INDUCED_SHIFT * s.proximity;
}

/**
 * While grounded and not touching, the electroscope + Earth form one large
 * conductor. Earth acts as the "far end", so the leaves are neutral and the
 * knob carries the induced charge: Q = −sign(rod) · shift.
 */
function groundedEquilibrium(s: SimState): number {
  if (!s.rod) return 0;
  return clean(-polaritySign(s.rod) * rawShift(s));
}

/* --------------------------- distribution --------------------------- */

export function distribution(s: SimState): Distribution {
  const Q = s.netCharge;
  if (s.grounded) {
    // Leaves are neutral; any induced charge sits on the knob.
    return { top: Q, bottom: 0, inducedShift: 0, rangeLimited: false };
  }
  const half = Q / 2;
  let shift = rawShift(s);
  let rangeLimited = false;
  if (shift > 0 && s.rod) {
    const rs = polaritySign(s.rod);
    const qs = chargeSign(Q);
    const opposite = (qs === 'positive' && rs < 0) || (qs === 'negative' && rs > 0);
    if (opposite) {
      const cap = MODERATE_RANGE_LIMIT * Math.abs(half);
      if (shift > cap) {
        shift = cap;
        rangeLimited = true;
      }
    }
    // Positive rod pulls electrons up to the knob → leaves become relatively positive.
    // Negative rod pushes electrons down to the leaves → leaves become relatively negative.
    const bottom = clean(half + rs * shift);
    return { top: clean(Q - bottom), bottom, inducedShift: rs * shift, rangeLimited };
  }
  const bottom = clean(half);
  return { top: clean(Q - bottom), bottom, inducedShift: 0, rangeLimited: false };
}

/** Qualitative half-angle of each leaf in degrees (educational approximation). */
export function leafAngle(s: SimState): number {
  const b = Math.abs(distribution(s).bottom);
  if (b < EPSILON) return 0;
  return MAX_LEAF_ANGLE * (1 - Math.exp(-b / 3.2));
}

export function divergence(s: SimState): Divergence {
  const a = leafAngle(s);
  if (a < 2) return 'closed';
  if (a < 14) return 'slight';
  if (a < 26) return 'moderate';
  return 'wide';
}

/** Integer electron counts for drawing. Positive ions are fixed at BASE_PAIRS per region. */
export function electronCounts(s: SimState): { top: number; bottom: number } {
  const d = distribution(s);
  const total = 2 * BASE_PAIRS - Math.round(s.netCharge);
  const bottom = clamp(BASE_PAIRS - Math.round(d.bottom), 0, total);
  return { top: total - bottom, bottom };
}

/* ----------------------------- invariants ---------------------------- */

/** Returns a list of violated invariants (empty = consistent state). */
export function checkInvariants(s: SimState): string[] {
  const errors: string[] = [];
  if (s.proximity < 0 || s.proximity > 1 || Number.isNaN(s.proximity)) errors.push('proximity out of range');
  if (s.rod === null && s.proximity !== 0) errors.push('proximity without a rod');
  if (s.rod === null && s.touching) errors.push('touching without a rod');
  if (s.touching && s.proximity !== 1) errors.push('touching but not at contact distance');
  if (s.touching && s.grounded) errors.push('touching while grounded');
  if (Math.abs(s.netCharge) > CONTACT_CHARGE + 1e-9) errors.push('net charge out of model range');
  if (s.grounded && Math.abs(s.netCharge - groundedEquilibrium(s)) > 1e-6) errors.push('grounded but not at equilibrium');
  const d = distribution(s);
  if (Math.abs(d.top + d.bottom - s.netCharge) > 1e-6) errors.push('distribution does not sum to net charge');
  const e = electronCounts(s);
  if (e.top < 0 || e.bottom < 0) errors.push('negative electron count');
  return errors;
}

/* ------------------------------- flows ------------------------------- */

/** Derive electron movements between two states. External flows enter/leave at the knob (top). */
export function computeFlows(prev: SimState, next: SimState, external: 'earth' | 'rod' | null): ElectronFlow[] {
  const flows: ElectronFlow[] = [];
  const dQ = next.netCharge - prev.netCharge;
  const electronsIn = -dQ;
  if (external && Math.abs(electronsIn) > EPSILON) {
    flows.push(
      electronsIn > 0
        ? { from: external, to: 'top', amount: clean(electronsIn) }
        : { from: 'top', to: external, amount: clean(-electronsIn) },
    );
  }
  const dBottomElectrons = -(distribution(next).bottom - distribution(prev).bottom);
  if (Math.abs(dBottomElectrons) > EPSILON) {
    flows.push(
      dBottomElectrons > 0
        ? { from: 'top', to: 'bottom', amount: clean(dBottomElectrons) }
        : { from: 'bottom', to: 'top', amount: clean(-dBottomElectrons) },
    );
  }
  return flows;
}

/* ------------------------------ reducer ------------------------------ */

const ev = (kind: SimEvent['kind'], message: string, loggable = true): SimEvent => ({ kind, message, loggable });
const reject = (s: SimState, message: string): Transition => ({ state: s, event: ev('rejected', message), flows: [] });
const rodName = (p: Polarity) => (p === 'positive' ? 'positively charged rod' : 'negatively charged rod');

function settle(s: SimState): SimState {
  const next = { ...s, proximity: clean(s.proximity), netCharge: clean(s.netCharge) };
  if (next.grounded) next.netCharge = groundedEquilibrium(next);
  return next;
}

function describeEarthFlow(flows: ElectronFlow[]): string {
  const f = flows.find((x) => x.from === 'earth' || x.to === 'earth');
  if (!f) return '';
  return f.from === 'earth' ? 'Electrons flow from Earth into the electroscope.' : 'Electrons flow from the electroscope to Earth.';
}

/**
 * The single source of truth for every simulation change.
 * Pure: (state, action) → (new state, event, electron flows).
 */
export function step(prev: SimState, action: SimAction): Transition {
  switch (action.type) {
    case 'reset': {
      const state = { ...INITIAL_STATE };
      return { state, event: ev('reset', 'Experiment reset: neutral electroscope, no rod, not grounded.'), flows: [] };
    }

    case 'preset': {
      if (prev.grounded) return reject(prev, 'Disconnect the ground before loading a stored charge.');
      const q = clean(clamp(action.netCharge, -CONTACT_CHARGE, CONTACT_CHARGE));
      const state: SimState = { rod: null, proximity: 0, touching: false, grounded: false, netCharge: q };
      const sign = chargeSign(q);
      const msg = sign === 'neutral' ? 'Electroscope prepared: neutral.' : `Electroscope prepared with a known ${sign} charge.`;
      return { state, event: ev('preset', msg), flows: [] };
    }

    case 'selectRod': {
      if (prev.proximity > 0 || prev.touching)
        return reject(prev, 'Move the current rod away before choosing another one.');
      if (prev.rod === action.polarity) return { state: prev, event: ev('none', '', false), flows: [] };
      const state = { ...prev, rod: action.polarity };
      const msg = action.polarity ? `Picked up a ${rodName(action.polarity)}.` : 'Put the rod down.';
      return { state, event: ev('rod-selected', msg), flows: [] };
    }

    case 'setProximity': {
      if (!prev.rod) return reject(prev, 'Choose a positive or negative rod first.');
      const value = clamp(Number.isFinite(action.value) ? action.value : 0, 0, 1);
      if (prev.grounded && prev.touching) return reject(prev, 'Invalid state.'); // unreachable by construction
      const wasTouching = prev.touching;
      const draft: SimState = { ...prev, proximity: value, touching: wasTouching && value >= 1 };
      if (wasTouching && value < 1) draft.touching = false;
      const state = settle(draft);
      const flows = computeFlows(prev, state, state.grounded ? 'earth' : null);
      if (prev.proximity === 0 && value > 0) {
        const msg = state.grounded
          ? `Brought the ${rodName(prev.rod)} near the grounded electroscope. ${describeEarthFlow(flows)}`
          : `Brought the ${rodName(prev.rod)} near the knob (no contact). Electrons redistribute by induction.`;
        return { state, event: ev('approached', msg.trim()), flows };
      }
      if (prev.proximity > 0 && value === 0) {
        if (prev.grounded && Math.abs(prev.netCharge) > EPSILON) {
          return {
            state,
            event: ev(
              'induction-failed',
              `Rod removed while still grounded. ${describeEarthFlow(flows)} The electroscope returns to neutral: disconnect the ground BEFORE removing the rod.`,
            ),
            flows,
          };
        }
        return { state, event: ev('withdrawn', `Moved the ${rodName(prev.rod)} away.`), flows };
      }
      if (wasTouching && !state.touching)
        return { state, event: ev('separated', 'Lifted the rod off the knob. The transferred charge stays on the electroscope.'), flows };
      return { state, event: ev('moved', '', false), flows };
    }

    case 'touch': {
      if (!prev.rod) return reject(prev, 'Choose a positive or negative rod first.');
      if (prev.grounded)
        return reject(prev, 'Disconnect the ground first — touching a grounded electroscope would simply drain the charge to Earth.');
      if (prev.touching) return { state: prev, event: ev('none', '', false), flows: [] };
      const target = polaritySign(prev.rod) * CONTACT_CHARGE;
      const state = settle({ ...prev, proximity: 1, touching: true, netCharge: target });
      const flows = computeFlows(prev, state, 'rod');
      const ext = flows.find((f) => f.from === 'rod' || f.to === 'rod');
      let msg: string;
      if (!ext) msg = 'The rod touches the knob. The electroscope already carries this charge, so there is no further net transfer.';
      else if (ext.from === 'rod') msg = 'Contact! Electrons transfer from the negative rod onto the electroscope.';
      else msg = 'Contact! Electrons transfer from the electroscope onto the positive rod.';
      return { state, event: ev('contact', msg), flows };
    }

    case 'separate': {
      if (!prev.touching) return reject(prev, 'The rod is not touching the knob.');
      const t = step(prev, { type: 'setProximity', value: 0.85 });
      return t;
    }

    case 'removeRod': {
      if (!prev.rod || (prev.proximity === 0 && !prev.touching))
        return reject(prev, 'There is no rod near the electroscope.');
      return step(prev, { type: 'setProximity', value: 0 });
    }

    case 'connectGround': {
      if (prev.grounded) return { state: prev, event: ev('none', '', false), flows: [] };
      if (prev.touching) return reject(prev, 'Lift the rod off the knob before connecting the ground.');
      const state = settle({ ...prev, grounded: true });
      const flows = computeFlows(prev, state, 'earth');
      const nearRod = prev.rod && prev.proximity > 0;
      let msg = 'Connected to Earth. ';
      if (!flows.some((f) => f.from === 'earth' || f.to === 'earth')) msg += 'The electroscope is already neutral, so no charge flows.';
      else if (nearRod) msg += `${describeEarthFlow(flows)} The leaves collapse while the knob keeps an induced charge.`;
      else msg += `${describeEarthFlow(flows)} The electroscope is discharged.`;
      return { state, event: ev('grounded', msg), flows };
    }

    case 'disconnectGround': {
      if (!prev.grounded) return { state: prev, event: ev('none', '', false), flows: [] };
      const state = settle({ ...prev, grounded: false });
      const flows = computeFlows(prev, state, null);
      const s = chargeSign(state.netCharge);
      const msg =
        s === 'neutral'
          ? 'Disconnected from Earth. The electroscope is neutral.'
          : `Disconnected from Earth. The electroscope is now isolated and keeps a net ${s} charge.`;
      return { state, event: ev('ungrounded', msg), flows };
    }
  }
}

/** Apply a sequence of actions from a starting state. */
export function run(actions: SimAction[], from: SimState = INITIAL_STATE): SimState {
  return actions.reduce((s, a) => step(s, a).state, from);
}

/* ------------------------- human descriptions ------------------------ */

export function describeDistribution(s: SimState): string {
  const d = distribution(s);
  const t = chargeSign(d.top);
  const b = chargeSign(d.bottom);
  if (t === 'neutral' && b === 'neutral') return 'Balanced: equal positive and negative charge everywhere';
  if (s.grounded) return `Knob ${t}, leaves neutral`;
  if (d.inducedShift !== 0 && chargeSign(s.netCharge) === 'neutral') return `Knob ${t}, leaves ${b} (separated by induction)`;
  if (t === b) return `Spread over knob, rod and leaves (${t})`;
  return `Knob ${t}, leaves ${b}`;
}

export function describeProcess(s: SimState): string {
  const q = chargeSign(s.netCharge);
  const d = distribution(s);
  const rodNear = s.rod !== null && s.proximity > 0;
  if (s.touching) return 'Charging by contact: the rod and electroscope share charge';
  if (s.grounded && rodNear) return 'Grounded induction: Earth supplies or accepts electrons';
  if (s.grounded) return 'Grounded: the electroscope is held neutral by Earth';
  if (rodNear && q === 'neutral') return 'Electrostatic induction: charge separates, net charge stays zero';
  if (rodNear && s.rod) {
    const same = (q === 'positive') === (s.rod === 'positive');
    return same
      ? 'Same-sign rod near a charged electroscope: leaf divergence increases'
      : d.rangeLimited
        ? 'Opposite-sign rod: divergence decreases (moderate range limit reached)'
        : 'Opposite-sign rod near a charged electroscope: divergence decreases';
  }
  if (q !== 'neutral') return `Isolated and charged (${q}): like charges on the leaves repel`;
  return 'At rest: neutral electroscope, leaves hang together';
}

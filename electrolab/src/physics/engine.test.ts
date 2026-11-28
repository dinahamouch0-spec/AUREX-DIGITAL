import { describe, expect, it } from 'vitest';
import {
  CONTACT_CHARGE,
  INITIAL_STATE,
  checkInvariants,
  chargeSign,
  distribution,
  divergence,
  electronCounts,
  leafAngle,
  run,
  step,
} from './engine';
import type { Polarity, SimAction, SimState } from './types';

const sign = (s: SimState) => chargeSign(s.netCharge);
const leavesSign = (s: SimState) => chargeSign(distribution(s).bottom);
const knobSign = (s: SimState) => chargeSign(distribution(s).top);

describe('neutral electroscope', () => {
  it('starts neutral with closed leaves', () => {
    expect(sign(INITIAL_STATE)).toBe('neutral');
    expect(divergence(INITIAL_STATE)).toBe('closed');
    expect(checkInvariants(INITIAL_STATE)).toEqual([]);
  });
});

describe('charging by contact', () => {
  it('negative contact produces a negative net charge that remains after removal', () => {
    const touching = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: 0.6 }, { type: 'touch' }]);
    expect(sign(touching)).toBe('negative');
    const after = run([{ type: 'removeRod' }], touching);
    expect(sign(after)).toBe('negative');
    expect(leavesSign(after)).toBe('negative');
    expect(divergence(after)).not.toBe('closed');
  });

  it('positive contact produces a positive net charge that remains after removal', () => {
    const after = run([{ type: 'selectRod', polarity: 'positive' }, { type: 'touch' }, { type: 'removeRod' }]);
    expect(sign(after)).toBe('positive');
    expect(leavesSign(after)).toBe('positive');
    expect(divergence(after)).not.toBe('closed');
  });

  it('negative contact moves electrons from the rod; positive contact moves electrons to the rod', () => {
    const neg = step(run([{ type: 'selectRod', polarity: 'negative' }]), { type: 'touch' });
    expect(neg.flows).toContainEqual({ from: 'rod', to: 'top', amount: CONTACT_CHARGE });
    const pos = step(run([{ type: 'selectRod', polarity: 'positive' }]), { type: 'touch' });
    expect(pos.flows).toContainEqual({ from: 'top', to: 'rod', amount: CONTACT_CHARGE });
  });

  it('touching while grounded is rejected', () => {
    const s = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'connectGround' }]);
    const t = step(s, { type: 'touch' });
    expect(t.event.kind).toBe('rejected');
    expect(t.state).toEqual(s);
  });
});

describe('induction without grounding', () => {
  for (const polarity of ['negative', 'positive'] as Polarity[]) {
    it(`a ${polarity} rod separates charge but preserves neutrality`, () => {
      for (const p of [0.1, 0.4, 0.75, 1]) {
        const s = run([{ type: 'selectRod', polarity }, { type: 'setProximity', value: p }]);
        expect(s.netCharge).toBe(0);
        expect(divergence(s)).not.toBe('closed');
      }
      const s = run([{ type: 'selectRod', polarity }, { type: 'setProximity', value: 1 }]);
      if (polarity === 'negative') {
        expect(knobSign(s)).toBe('positive');
        expect(leavesSign(s)).toBe('negative');
      } else {
        expect(knobSign(s)).toBe('negative');
        expect(leavesSign(s)).toBe('positive');
      }
    });

    it(`removing the ${polarity} rod restores the original distribution`, () => {
      const s = run([{ type: 'selectRod', polarity }, { type: 'setProximity', value: 0.9 }, { type: 'removeRod' }]);
      expect(distribution(s)).toEqual(distribution(INITIAL_STATE));
      expect(divergence(s)).toBe('closed');
    });
  }

  it('divergence grows as the rod comes closer', () => {
    const near = (p: number) => leafAngle(run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: p }]));
    expect(near(0.3)).toBeLessThan(near(0.6));
    expect(near(0.6)).toBeLessThan(near(1));
  });

  it('a negative rod pushes electrons toward the leaves', () => {
    const t = step(run([{ type: 'selectRod', polarity: 'negative' }]), { type: 'setProximity', value: 1 });
    expect(t.flows).toEqual([{ from: 'top', to: 'bottom', amount: 4 }]);
  });
});

describe('charging by induction with grounding', () => {
  const sequence = (polarity: Polarity): SimAction[] => [
    { type: 'selectRod', polarity },
    { type: 'setProximity', value: 1 },
    { type: 'connectGround' },
    { type: 'disconnectGround' },
    { type: 'removeRod' },
  ];

  it('negative inducing rod with correct grounding produces a positive charge', () => {
    const s = run(sequence('negative'));
    expect(sign(s)).toBe('positive');
    expect(leavesSign(s)).toBe('positive');
    expect(divergence(s)).not.toBe('closed');
  });

  it('positive inducing rod with correct grounding produces a negative charge', () => {
    const s = run(sequence('positive'));
    expect(sign(s)).toBe('negative');
    expect(leavesSign(s)).toBe('negative');
  });

  it('electrons flow to Earth for a negative rod and from Earth for a positive rod', () => {
    const neg = step(run(sequence('negative').slice(0, 2)), { type: 'connectGround' });
    expect(neg.flows.some((f) => f.from === 'top' && f.to === 'earth')).toBe(true);
    const pos = step(run(sequence('positive').slice(0, 2)), { type: 'connectGround' });
    expect(pos.flows.some((f) => f.from === 'earth' && f.to === 'top')).toBe(true);
  });

  it('leaves collapse while grounded with the rod nearby', () => {
    const s = run(sequence('negative').slice(0, 3));
    expect(divergence(s)).toBe('closed');
    expect(knobSign(s)).toBe('positive');
  });

  it('removing the rod before disconnecting ground fails to charge the electroscope', () => {
    for (const polarity of ['negative', 'positive'] as Polarity[]) {
      const grounded = run(sequence(polarity).slice(0, 3));
      const t = step(grounded, { type: 'removeRod' });
      expect(t.event.kind).toBe('induction-failed');
      expect(sign(t.state)).toBe('neutral');
      const final = run([{ type: 'disconnectGround' }], t.state);
      expect(sign(final)).toBe('neutral');
      expect(divergence(final)).toBe('closed');
    }
  });
});

describe('discharging', () => {
  it('grounding an isolated negative electroscope neutralises it (electrons to Earth)', () => {
    const charged = run([{ type: 'preset', netCharge: -CONTACT_CHARGE }]);
    const t = step(charged, { type: 'connectGround' });
    expect(sign(t.state)).toBe('neutral');
    expect(divergence(t.state)).toBe('closed');
    expect(t.flows).toContainEqual({ from: 'top', to: 'earth', amount: CONTACT_CHARGE });
  });

  it('grounding an isolated positive electroscope neutralises it (electrons from Earth)', () => {
    const charged = run([{ type: 'preset', netCharge: CONTACT_CHARGE }]);
    const t = step(charged, { type: 'connectGround' });
    expect(sign(t.state)).toBe('neutral');
    expect(t.flows).toContainEqual({ from: 'earth', to: 'top', amount: CONTACT_CHARGE });
  });
});

describe('charge identification', () => {
  const approach = (stored: number, rod: Polarity, p: number) =>
    run([{ type: 'preset', netCharge: stored }, { type: 'selectRod', polarity: rod }, { type: 'setProximity', value: p }]);
  const restAngle = (stored: number) => leafAngle(run([{ type: 'preset', netCharge: stored }]));

  it('same-sign charge increases divergence', () => {
    for (const stored of [CONTACT_CHARGE, -CONTACT_CHARGE]) {
      const rod: Polarity = stored > 0 ? 'positive' : 'negative';
      for (const p of [0.2, 0.5, 1]) expect(leafAngle(approach(stored, rod, p))).toBeGreaterThan(restAngle(stored));
    }
  });

  it('opposite-sign charge initially decreases divergence without reversing (moderate range)', () => {
    for (const stored of [CONTACT_CHARGE, -CONTACT_CHARGE, 3, -1.5]) {
      const rod: Polarity = stored > 0 ? 'negative' : 'positive';
      let previous = restAngle(stored);
      for (const p of [0.1, 0.3, 0.6, 1]) {
        const s = approach(stored, rod, p);
        const a = leafAngle(s);
        expect(a).toBeLessThanOrEqual(previous + 1e-9);
        expect(a).toBeGreaterThan(0); // never shown as fully closed / reversed
        expect(leavesSign(s)).toBe(chargeSign(stored)); // no strong-field reversal in this model
        previous = a;
      }
      expect(previous).toBeLessThan(restAngle(stored));
    }
  });

  it('flags when the moderate range limit is active', () => {
    expect(distribution(approach(CONTACT_CHARGE, 'negative', 1)).rangeLimited).toBe(true);
    expect(distribution(approach(CONTACT_CHARGE, 'negative', 0.3)).rangeLimited).toBe(false);
  });

  it('a neutral electroscope diverges identically for either polarity (cannot identify sign)', () => {
    const neg = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: 0.7 }]);
    const pos = run([{ type: 'selectRod', polarity: 'positive' }, { type: 'setProximity', value: 0.7 }]);
    expect(leafAngle(neg)).toBeCloseTo(leafAngle(pos));
  });
});

describe('reset and guards', () => {
  it('reset restores the initial state from any state', () => {
    const messy = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: 0.5 }, { type: 'connectGround' }]);
    expect(step(messy, { type: 'reset' }).state).toEqual(INITIAL_STATE);
  });

  it('cannot move a rod that has not been selected', () => {
    expect(step(INITIAL_STATE, { type: 'setProximity', value: 0.5 }).event.kind).toBe('rejected');
  });

  it('cannot switch rods while one is near', () => {
    const s = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: 0.5 }]);
    expect(step(s, { type: 'selectRod', polarity: 'positive' }).event.kind).toBe('rejected');
  });

  it('proximity is clamped and NaN-safe', () => {
    const s = run([{ type: 'selectRod', polarity: 'negative' }, { type: 'setProximity', value: 7 }]);
    expect(s.proximity).toBe(1);
    const n = run([{ type: 'setProximity', value: Number.NaN }], s);
    expect(n.proximity).toBe(0);
  });
});

describe('no contradictory states (randomised)', () => {
  // Deterministic pseudo-random generator so failures are reproducible.
  function rng(seed: number) {
    return () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }
  const actionFrom = (r: () => number): SimAction => {
    const k = Math.floor(r() * 10);
    switch (k) {
      case 0: return { type: 'selectRod', polarity: r() < 0.5 ? 'positive' : 'negative' };
      case 1: return { type: 'selectRod', polarity: null };
      case 2: return { type: 'setProximity', value: r() * 1.4 - 0.2 };
      case 3: return { type: 'touch' };
      case 4: return { type: 'separate' };
      case 5: return { type: 'removeRod' };
      case 6: return { type: 'connectGround' };
      case 7: return { type: 'disconnectGround' };
      case 8: return { type: 'preset', netCharge: (r() * 2 - 1) * CONTACT_CHARGE };
      default: return r() < 0.1 ? { type: 'reset' } : { type: 'setProximity', value: r() };
    }
  };

  it('every reachable state satisfies all invariants and charge conservation', () => {
    const r = rng(42);
    for (let trial = 0; trial < 300; trial++) {
      let s = INITIAL_STATE;
      for (let i = 0; i < 40; i++) {
        const a = actionFrom(r);
        const t = step(s, a);
        expect(checkInvariants(t.state), JSON.stringify({ s, a, next: t.state })).toEqual([]);
        // Without an external path (earth or rod), net charge cannot change.
        const external = t.state.grounded || s.grounded || t.state.touching || s.touching || a.type === 'preset' || a.type === 'reset';
        if (!external) expect(t.state.netCharge).toBeCloseTo(s.netCharge, 9);
        // Electron bookkeeping: fixed positive ions never move, only electron counts change.
        const e = electronCounts(t.state);
        expect(e.top + e.bottom).toBe(16 - Math.round(t.state.netCharge));
        s = t.state;
      }
    }
  });
});

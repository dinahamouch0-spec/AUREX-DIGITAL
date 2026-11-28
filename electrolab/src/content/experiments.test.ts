import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from './experiments';
import { INITIAL_STATE, chargeSign, checkInvariants, leafAngle, step } from '../physics/engine';
import type { Polarity, SimState } from '../physics/types';

/** Replays every guided step through the engine and checks every action is accepted. */
function replay(steps: { actions: import('../physics/types').SimAction[] }[]): SimState[] {
  const states: SimState[] = [];
  let s = INITIAL_STATE;
  for (const st of steps) {
    for (const a of st.actions) {
      const t = step(s, a);
      expect(t.event.kind, `${a.type} rejected: ${t.event.message}`).not.toBe('rejected');
      expect(checkInvariants(t.state)).toEqual([]);
      s = t.state;
    }
    states.push(s);
  }
  return states;
}

const opp = (p: Polarity): Polarity => (p === 'positive' ? 'negative' : 'positive');

describe('guided experiments produce the scientifically correct results', () => {
  for (const p of ['negative', 'positive'] as Polarity[]) {
    it(`contact (${p}) ends with the same sign as the rod`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'contact')!.steps(p));
      expect(chargeSign(s.at(-1)!.netCharge)).toBe(p);
    });
    it(`induction without grounding (${p}) stays neutral and ends closed`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'induction')!.steps(p));
      s.forEach((x) => expect(chargeSign(x.netCharge)).toBe('neutral'));
      expect(leafAngle(s.at(-1)!)).toBe(0);
    });
    it(`grounded induction (${p}) ends with the opposite sign`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'grounding')!.steps(p));
      expect(chargeSign(s.at(-1)!.netCharge)).toBe(opp(p));
    });
    it(`grounded induction in the wrong order (${p}) ends neutral`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'grounding')!.altSteps!(p));
      expect(chargeSign(s.at(-1)!.netCharge)).toBe('neutral');
    });
    it(`identification (${p} reference): same sign widens, opposite narrows`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'identify')!.steps(p));
      const rest = leafAngle(s[0]);
      expect(leafAngle(s[1])).toBeGreaterThan(rest);
      expect(leafAngle(s[3])).toBeLessThan(rest);
      expect(leafAngle(s[3])).toBeGreaterThan(0);
    });
    it(`discharging (${p}) ends neutral`, () => {
      const s = replay(EXPERIMENTS.find((e) => e.id === 'discharge')!.steps(p));
      expect(chargeSign(s[0].netCharge)).toBe(p);
      expect(chargeSign(s.at(-1)!.netCharge)).toBe('neutral');
    });
  }
});

/**
 * ElectroLab physics model — types.
 *
 * All charge values are ILLUSTRATIVE UNITS used to drive the visual model.
 * They are not coulombs and are never shown to the user as measurements.
 * Positive charge on the metal always means an ELECTRON DEFICIT: only
 * electrons (negative charge carriers) ever move through the conductor.
 */

export type Polarity = 'positive' | 'negative';

/** Where electrons can come from or go to. `top` = knob + upper rod, `bottom` = leaves. */
export type FlowNode = 'earth' | 'rod' | 'top' | 'bottom';

export interface ElectronFlow {
  from: FlowNode;
  to: FlowNode;
  /** Number of illustrative electron units moved (always > 0). */
  amount: number;
}

export interface SimState {
  /** The charged rod currently in the experimenter's hand, or null when none is selected. */
  rod: Polarity | null;
  /** 0 = rod far away (no influence). (0, 1] = rod near; 1 = closest approach (touch distance). */
  proximity: number;
  /** True while the rod touches the metal knob. */
  touching: boolean;
  /** True while the electroscope is connected to Earth. */
  grounded: boolean;
  /** Net charge of the electroscope (illustrative units). Positive = electron deficit. */
  netCharge: number;
}

export type SimAction =
  | { type: 'selectRod'; polarity: Polarity | null }
  | { type: 'setProximity'; value: number }
  | { type: 'touch' }
  | { type: 'separate' }
  | { type: 'removeRod' }
  | { type: 'connectGround' }
  | { type: 'disconnectGround' }
  | { type: 'reset' }
  /** Load a known charge (used by guided experiments and the mystery challenge). */
  | { type: 'preset'; netCharge: number };

export type SimEventKind =
  | 'reset'
  | 'rod-selected'
  | 'approached'
  | 'moved'
  | 'withdrawn'
  | 'contact'
  | 'separated'
  | 'grounded'
  | 'ungrounded'
  | 'induction-failed'
  | 'preset'
  | 'rejected'
  | 'none';

export interface SimEvent {
  kind: SimEventKind;
  /** Short human-readable description, suitable for the experiment log. */
  message: string;
  /** Whether this event is worth recording in the event log. */
  loggable: boolean;
}

export interface Transition {
  state: SimState;
  event: SimEvent;
  flows: ElectronFlow[];
}

/** Charge share in each region. top + bottom === netCharge, always. */
export interface Distribution {
  top: number;
  bottom: number;
  /** Signed electron shift caused by the nearby rod (units). */
  inducedShift: number;
  /** True when the moderate-approach-range limit is restricting the opposite-sign effect. */
  rangeLimited: boolean;
}

export type ChargeSign = 'positive' | 'negative' | 'neutral';
export type Divergence = 'closed' | 'slight' | 'moderate' | 'wide';
